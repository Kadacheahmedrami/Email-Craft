import { GoogleGenerativeAI } from "@google/generative-ai"
import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"

// Import our modular components
import { EmailVectorOperations } from "@/lib/ai-tools/email-vector-operations"
import { ChatSessionManager } from "@/lib/ai-tools/chat-session-manager"
import { EMAIL_TEMPLATES } from "@/lib/ai-tools/email-templates"
import { DatabaseAIIntegration } from "@/lib/ai-tools/database-ai-integration"
import {
  buildConversationContext,
  analyzeUserIntent,
  extractEmailTemplate,
  validateEmailStylerRequest,
} from "@/lib/ai-tools/email-utils"
import type { EmailStylerRequest, EmailTemplate } from "@/lib/ai-tools/email-types"

// Import enhanced templates
import { ENHANCED_EMAIL_TEMPLATES } from "@/lib/ai-tools/enhanced-email-templates"
import { EnhancedEmailVectorOperations } from "@/lib/ai-tools/enhanced-vector-operations"

// Template embeddings cache (replace the existing one)
const enhancedTemplateEmbeddingsCache: Array<{
  template: any
  embedding: number[]
  lastUsed: Date
}> = []

// Template embeddings cache
const templateEmbeddingsCache: Array<{ template: EmailTemplate; embedding: number[] }> = []
const SIMILARITY_THRESHOLD = 0.5

// Main API handlers
export async function POST(req: NextRequest) {
  try {
    const startTime = Date.now()

    // Get user session first
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized - Please sign in to continue",
          code: "UNAUTHORIZED",
        },
        { status: 401 },
      )
    }

    const userId = session.user.id
    const requestData = await req.json()

    // Validate request
    const validation = validateEmailStylerRequest(requestData)
    if (!validation.isValid) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid request data",
          details: validation.errors,
          code: "VALIDATION_ERROR",
        },
        { status: 400 },
      )
    }

    const {
      message,
      conversation = [],
      sessionId,
      chatId,
      templatePreferences = {},
      maintainMemory = true,
      contextWindow = 6,
    }: EmailStylerRequest = requestData

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        {
          success: false,
          error: "API configuration error",
          code: "MISSING_API_KEY",
        },
        { status: 500 },
      )
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY)

    // Clean old sessions periodically
    const clearedSessions = ChatSessionManager.clearOldSessions()
    if (clearedSessions > 0) {
      console.log(`Cleared ${clearedSessions} old sessions`)
    }

    // Analyze user intent
    const userIntent = analyzeUserIntent(message)

    // Get or create chat session
    const {
      sessionId: currentSessionId,
      chatSession,
      history,
      metadata,
    } = ChatSessionManager.getOrCreateSession(genAI, sessionId)

    // Initialize enhanced template embeddings if empty
    if (enhancedTemplateEmbeddingsCache.length === 0) {
      console.log("Initializing enhanced template embeddings cache...")
      for (const template of ENHANCED_EMAIL_TEMPLATES) {
        const embeddingText = EnhancedEmailVectorOperations.generateEmbeddingText(template)
        const embedding = await EnhancedEmailVectorOperations.getEmbedding(embeddingText, genAI)

        enhancedTemplateEmbeddingsCache.push({
          template,
          embedding,
          lastUsed: new Date(),
        })
      }
    }

    // Enhanced template matching with user context
    const userContext = {
      preferredStyle: templatePreferences.style,
      industry: templatePreferences.industry, // This should now work
      complexity: templatePreferences.complexity,
      previousTemplates: metadata.userPreferences?.previousTemplateIds || [], // Use optional chaining
    }

    const queryEmbedding = await EnhancedEmailVectorOperations.getEmbedding(message, genAI) // Declare queryEmbedding here

    const enhancedSimilarityScores = enhancedTemplateEmbeddingsCache.map((item) => ({
      template: item.template,
      similarity: EnhancedEmailVectorOperations.calculateEnhancedSimilarity(
        item.template,
        item.embedding,
        queryEmbedding,
        userContext,
      ),
    }))

    enhancedSimilarityScores.sort((a, b) => b.similarity - a.similarity)
    const relevantTemplates = enhancedSimilarityScores
      .filter((item) => item.similarity >= SIMILARITY_THRESHOLD)
      .slice(0, 5) // Get top 5 instead of 3

    // Load conversation context from database
    const { messages, currentTemplate, availableImages } = await DatabaseAIIntegration.loadChatContext(chatId)

    // Build image context for AI
    const imageContext =
      availableImages.length > 0
        ? `
AVAILABLE IMAGES IN THIS CONVERSATION:
${availableImages
  .map((img) => `${img.filename} - ${img.originalName}${img.cidName ? ` (CID: ${img.cidName})` : ""}`)
  .join("\n")}

IMAGE USAGE RULES:
- Use {{IMAGE:filename}} format to include images
- Smart placement: logos in header, products in content, signatures in footer
- Always include proper alt text
`
        : ""

    // Build conversation context
    const conversationContext = buildConversationContext(conversation, contextWindow)

    // Enhanced prompt with database context
    const enhancedPrompt = `
${imageContext}

CURRENT TEMPLATE CONTEXT:
${currentTemplate ? `Previous template available for iteration` : "No previous template"}

CONVERSATION HISTORY:
${messages
  .slice(-6)
  .map((msg) => `${msg.role.toUpperCase()}: ${msg.content}`)
  .join("\n")}

USER REQUEST: "${message}"

ANALYSIS:
- Intent: ${userIntent.intent}
- Template Type: ${userIntent.templateType}
- Complexity: ${userIntent.complexity}
- Is Iteration: ${userIntent.isIteration}

RELEVANT TEMPLATE STYLES:
${relevantTemplates
  .map(
    (item, index) =>
      `${index + 1}. ${item.template.name} (${(item.similarity * 100).toFixed(1)}% match)
     Category: ${item.template.category}
     Style: ${item.template.style}
     Use Case: ${item.template.useCase}
     Layout: ${item.template.layout}`,
  )
  .join("\n")}

USER PREFERENCES:
${Object.entries(templatePreferences)
  .map(([key, value]) => `${key}: ${value}`)
  .join("\n")}

SESSION CONTEXT:
- Session: ${currentSessionId}
- Message Count: ${metadata.messageCount}
- User Preferences: ${JSON.stringify(metadata.userPreferences)}
${conversationContext}

CRITICAL INSTRUCTIONS:
1. Generate a COMPLETE, RESPONSIVE HTML email template
2. Use the responsive email structure provided in your system instructions
3. Ensure the template is centered and properly contained
4. Include proper mobile breakpoints and responsive styles
5. Use table-based layouts for maximum email client compatibility
6. Test the layout works at 320px, 480px, and 600px+ widths
7. Include proper viewport meta tags and CSS reset
8. Make sure all content is properly centered and contained
9. Use inline CSS and <style> tags only - NO external stylesheets
10. Ensure buttons have minimum 44px touch targets on mobile

TEMPLATE REQUIREMENTS:
- Maximum width: 600px on desktop
- Responsive design that works on all devices
- Proper email client compatibility (Outlook, Gmail, Apple Mail)
- Clean, professional design with good typography
- Accessible color contrast and alt text for images
- Proper spacing and visual hierarchy

Provide ONLY the complete HTML template with inline CSS.
`

    // Generate response
    let result
    let aiResponse
    let processingTime = 0

    try {
      const genStart = Date.now()

      if (maintainMemory && chatSession) {
        result = await chatSession.sendMessage(enhancedPrompt)
        aiResponse = result.response.text()

        // Update session history with metadata
        ChatSessionManager.updateSessionHistory(currentSessionId, message, aiResponse, {
          userPreferences: {
            ...templatePreferences,
            lastTemplateType: userIntent.templateType,
            lastComplexity: userIntent.complexity,
          },
        })
      } else {
        // Fallback to stateless generation
        const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-exp" })
        result = await model.generateContent(enhancedPrompt)
        aiResponse = result.response.text()
      }

      processingTime = Date.now() - genStart
    } catch (genError) {
      console.error("Template generation error:", genError)
      throw new Error(`Template generation failed: ${genError}`)
    }

    // Extract HTML template from response
    const extractedTemplate = extractEmailTemplate(aiResponse)

    // Process template with actual images
    const processedTemplate = await DatabaseAIIntegration.processTemplateWithImages(extractedTemplate, chatId)

    // Save to database with the userId from session
    await DatabaseAIIntegration.saveAIResponse(chatId, message, aiResponse, processedTemplate, {
      templateType: userIntent.templateType,
      processingTime,
      imagesUsed: availableImages.length,
      userId, // Now we have the userId from session
    })

    // Build response
    const sessionSummary = ChatSessionManager.getSessionSummary(currentSessionId)
    const totalTime = Date.now() - startTime

    return NextResponse.json({
      success: true,
      template: processedTemplate,
      aiResponse: `I've created a ${userIntent.templateType} email template based on your requirements. The design incorporates ${relevantTemplates[0]?.template.style || "modern"} styling and is fully responsive for all email clients.`,
      sessionId: currentSessionId,
      chatId,
      userId, // Include userId in response for frontend reference
      conversation: [
        ...conversation,
        {
          role: "user" as const,
          content: message,
          timestamp: new Date().toISOString(),
          sessionId: currentSessionId,
          metadata: {
            templateType: userIntent.templateType,
            userIntent: userIntent.intent,
          },
        },
        {
          role: "ai" as const,
          content: `I've created a ${userIntent.templateType} email template based on your requirements.`,
          generatedTemplate: processedTemplate,
          timestamp: new Date().toISOString(),
          sessionId: currentSessionId,
          metadata: {
            templateType: userIntent.templateType,
            userIntent: userIntent.intent,
          },
        },
      ],
      metadata: {
        sessionSummary,
        relevantTemplates: relevantTemplates.map((item) => ({
          name: item.template.name,
          similarity: item.similarity,
          category: item.template.category,
        })),
        userIntent,
        performance: {
          totalTime,
          processingTime,
          templateCacheSize: templateEmbeddingsCache.length,
          activeSessions: ChatSessionManager.getActiveSessionsCount(),
        },
        memoryEnabled: maintainMemory,
        historyLength: history.length,
        imagesProcessed: availableImages.length,
        templateUpdated: true,
      },
    })
  } catch (error) {
    console.error("Email styler API error:", error)

    return NextResponse.json(
      {
        success: false,
        error: "Failed to generate email template",
        details: error instanceof Error ? error.message : String(error),
        code: "GENERATION_ERROR",
        timestamp: new Date().toISOString(),
      },
      { status: 500 },
    )
  }
}

// GET - Retrieve session information
export async function GET(req: NextRequest) {
  try {
    // Check authentication for GET requests too
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized",
          code: "UNAUTHORIZED",
        },
        { status: 401 },
      )
    }

    const { searchParams } = new URL(req.url)
    const sessionId = searchParams.get("sessionId")

    if (!sessionId) {
      // Return general stats
      return NextResponse.json({
        success: true,
        stats: {
          activeSessions: ChatSessionManager.getActiveSessionsCount(),
          templateCache: templateEmbeddingsCache.length,
          availableTemplates: EMAIL_TEMPLATES.length,
          vectorCacheStats: EmailVectorOperations.getCacheStats(),
        },
        userId: session.user.id,
      })
    }

    const sessionSummary = ChatSessionManager.getSessionSummary(sessionId)

    return NextResponse.json({
      success: true,
      sessionId,
      ...sessionSummary,
      exists: sessionSummary.messageCount > 0,
      userId: session.user.id,
    })
  } catch (error) {
    console.error("Error retrieving session info:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Failed to retrieve session information",
        details: String(error),
      },
      { status: 500 },
    )
  }
}

// DELETE - Clear session or all sessions
export async function DELETE(req: NextRequest) {
  try {
    // Check authentication for DELETE requests
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized",
          code: "UNAUTHORIZED",
        },
        { status: 401 },
      )
    }

    const { searchParams } = new URL(req.url)
    const sessionId = searchParams.get("sessionId")
    const clearAll = searchParams.get("clearAll") === "true"
    const clearCache = searchParams.get("clearCache") === "true"

    if (clearCache) {
      EmailVectorOperations.clearCache()
      return NextResponse.json({
        success: true,
        message: "Vector cache cleared",
        userId: session.user.id,
      })
    }

    if (clearAll) {
      // Clear all sessions
      const count = ChatSessionManager.getActiveSessionsCount()
      ChatSessionManager["sessions"].clear()
      ChatSessionManager["sessionHistory"].clear()
      ChatSessionManager["sessionMetadata"].clear()

      return NextResponse.json({
        success: true,
        message: `Cleared ${count} sessions`,
        clearedCount: count,
        userId: session.user.id,
      })
    }

    if (sessionId) {
      const existed = ChatSessionManager.clearSession(sessionId)

      return NextResponse.json({
        success: true,
        message: existed ? `Session ${sessionId} cleared` : `Session ${sessionId} not found`,
        existed,
        userId: session.user.id,
      })
    }

    return NextResponse.json(
      {
        success: false,
        error: "Session ID, clearAll, or clearCache parameter required",
      },
      { status: 400 },
    )
  } catch (error) {
    console.error("Error clearing sessions:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Failed to clear sessions",
        details: String(error),
      },
      { status: 500 },
    )
  }
}
