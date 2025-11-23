import { GoogleGenerativeAI } from "@google/generative-ai"
import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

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

// Credit allocation by plan type
const CREDITS_BY_PLAN = {
  FREE: 10,
  PRO: 100,
  ENTERPRISE: 600,
} as const

// Template embeddings cache (replace the existing one)
const enhancedTemplateEmbeddingsCache: Array<{
  template: any
  embedding: number[]
  lastUsed: Date
}> = []

// Template embeddings cache
const templateEmbeddingsCache: Array<{ template: EmailTemplate; embedding: number[] }> = []
const SIMILARITY_THRESHOLD = 0.5

// Credit cost per template generation
const CREDIT_COST_PER_GENERATION = 1

/**
 * Check if user has enough credits and deduct if they do
 */
async function checkAndDeductCredits(userId: string): Promise<{
  success: boolean
  error?: string
  creditsRemaining?: number
  planType?: string
}> {
  console.log("🔍 [CREDITS] Starting credit check for userId:", userId)
  
  try {
    console.log("🔍 [CREDITS] Fetching user from database...")
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        credits: true,
        planType: true,
        lastCreditReset: true,
      },
    })

    console.log("🔍 [CREDITS] User data:", {
      found: !!user,
      credits: user?.credits,
      planType: user?.planType,
      lastReset: user?.lastCreditReset,
    })

    if (!user) {
      console.error("❌ [CREDITS] User not found in database")
      return { success: false, error: "User not found" }
    }

    // Check if user has enough credits
    if (user.credits < CREDIT_COST_PER_GENERATION) {
      console.warn("⚠️ [CREDITS] Insufficient credits:", {
        required: CREDIT_COST_PER_GENERATION,
        available: user.credits,
      })
      return {
        success: false,
        error: `Insufficient credits. You need ${CREDIT_COST_PER_GENERATION} credit(s) but only have ${user.credits}. Credits reset daily.`,
        creditsRemaining: user.credits,
        planType: user.planType,
      }
    }

    console.log("🔍 [CREDITS] Deducting credits...")
    // Deduct credits
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        credits: { decrement: CREDIT_COST_PER_GENERATION },
        creditsUsed: { increment: CREDIT_COST_PER_GENERATION },
      },
      select: {
        credits: true,
        planType: true,
      },
    })

    console.log("✅ [CREDITS] Credits deducted successfully:", {
      newBalance: updatedUser.credits,
      planType: updatedUser.planType,
    })

    // Log credit usage
    console.log("🔍 [CREDITS] Creating credit history entry...")
    await prisma.creditHistory.create({
      data: {
        userId,
        action: "USAGE",
        amount: -CREDIT_COST_PER_GENERATION,
        balance: updatedUser.credits,
        description: "Email template generation",
        metadata: {
          feature: "email_template_generation",
          timestamp: new Date().toISOString(),
        },
      },
    })

    console.log("✅ [CREDITS] Credit history saved")

    return {
      success: true,
      creditsRemaining: updatedUser.credits,
      planType: updatedUser.planType,
    }
  } catch (error) {
    console.error("❌ [CREDITS] Error checking/deducting credits:", error)
    console.error("❌ [CREDITS] Error stack:", error instanceof Error ? error.stack : "No stack trace")
    return { success: false, error: "Failed to process credits" }
  }
}

// Main API handlers
export async function POST(req: NextRequest) {
  console.log("\n🚀 [POST] ========== NEW REQUEST ==========")
  const startTime = Date.now()

  try {
    console.log("🔍 [POST] Getting user session...")
    // Get user session first
    const session = await getServerSession(authOptions)
    console.log("🔍 [POST] Session data:", {
      hasSession: !!session,
      hasUser: !!session?.user,
      userId: session?.user?.id,
      userEmail: session?.user?.email,
    })

    if (!session?.user?.id) {
      console.error("❌ [POST] Unauthorized - No valid session")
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
    console.log("✅ [POST] User authenticated:", userId)

    console.log("🔍 [POST] Parsing request body...")
    const requestData = await req.json()
    console.log("🔍 [POST] Request data:", {
      hasMessage: !!requestData.message,
      messageLength: requestData.message?.length,
      conversationLength: requestData.conversation?.length,
      sessionId: requestData.sessionId,
      chatId: requestData.chatId,
      templatePreferences: requestData.templatePreferences,
    })

    // Validate request
    console.log("🔍 [POST] Validating request...")
    const validation = validateEmailStylerRequest(requestData)
    console.log("🔍 [POST] Validation result:", validation)

    if (!validation.isValid) {
      console.error("❌ [POST] Validation failed:", validation.errors)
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

    // Check and deduct credits BEFORE processing
    console.log("🔍 [POST] Checking credits...")
    const creditCheck = await checkAndDeductCredits(userId)
    console.log("🔍 [POST] Credit check result:", creditCheck)

    if (!creditCheck.success) {
      console.error("❌ [POST] Credit check failed:", creditCheck.error)
      return NextResponse.json(
        {
          success: false,
          error: creditCheck.error,
          code: "INSUFFICIENT_CREDITS",
          creditsRemaining: creditCheck.creditsRemaining,
          planType: creditCheck.planType,
          dailyLimit: creditCheck.planType ? CREDITS_BY_PLAN[creditCheck.planType as keyof typeof CREDITS_BY_PLAN] : 10,
        },
        { status: 402 }, // Payment Required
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

    console.log("🔍 [POST] Extracted request parameters:", {
      message: message.substring(0, 50) + "...",
      conversationLength: conversation.length,
      sessionId,
      chatId,
      maintainMemory,
      contextWindow,
    })

    if (!process.env.GEMINI_API_KEY) {
      console.error("❌ [POST] Missing GEMINI_API_KEY")
      return NextResponse.json(
        {
          success: false,
          error: "API configuration error",
          code: "MISSING_API_KEY",
        },
        { status: 500 },
      )
    }

    console.log("🔍 [POST] Initializing Gemini AI...")
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY)

    // Clean old sessions periodically
    console.log("🔍 [POST] Cleaning old sessions...")
    const clearedSessions = ChatSessionManager.clearOldSessions()
    if (clearedSessions > 0) {
      console.log(`✅ [POST] Cleared ${clearedSessions} old sessions`)
    }

    // Analyze user intent
    console.log("🔍 [POST] Analyzing user intent...")
    const userIntent = analyzeUserIntent(message)
    console.log("🔍 [POST] User intent:", userIntent)

    // Get or create chat session with gemini-2.0-flash
    console.log("🔍 [POST] Getting or creating chat session...")
    const {
      sessionId: currentSessionId,
      chatSession,
      history,
      metadata,
    } = ChatSessionManager.getOrCreateSession(genAI, sessionId)
    console.log("🔍 [POST] Chat session:", {
      sessionId: currentSessionId,
      historyLength: history.length,
      metadata,
    })

    // Initialize enhanced template embeddings if empty
    if (enhancedTemplateEmbeddingsCache.length === 0) {
      console.log("🔍 [POST] Initializing enhanced template embeddings cache...")
      console.log("🔍 [POST] Total templates to process:", ENHANCED_EMAIL_TEMPLATES.length)
      
      for (let i = 0; i < ENHANCED_EMAIL_TEMPLATES.length; i++) {
        const template = ENHANCED_EMAIL_TEMPLATES[i]
        console.log(`🔍 [POST] Processing template ${i + 1}/${ENHANCED_EMAIL_TEMPLATES.length}:`, template.name)
        
        const embeddingText = EnhancedEmailVectorOperations.generateEmbeddingText(template)
        console.log(`🔍 [POST] Generated embedding text length: ${embeddingText.length}`)
        
        const embedding = await EnhancedEmailVectorOperations.getEmbedding(embeddingText, genAI)
        console.log(`🔍 [POST] Generated embedding dimensions: ${embedding.length}`)

        enhancedTemplateEmbeddingsCache.push({
          template,
          embedding,
          lastUsed: new Date(),
        })
      }
      console.log("✅ [POST] Enhanced template embeddings cache initialized:", enhancedTemplateEmbeddingsCache.length)
    } else {
      console.log("✅ [POST] Using existing template embeddings cache:", enhancedTemplateEmbeddingsCache.length)
    }

    // Enhanced template matching with user context
    console.log("🔍 [POST] Building user context...")
    const userContext = {
      preferredStyle: templatePreferences.style,
      industry: templatePreferences.industry,
      complexity: templatePreferences.complexity,
      previousTemplates: metadata.userPreferences?.previousTemplateIds || [],
    }
    console.log("🔍 [POST] User context:", userContext)

    console.log("🔍 [POST] Getting query embedding...")
    const queryEmbedding = await EnhancedEmailVectorOperations.getEmbedding(message, genAI)
    console.log("🔍 [POST] Query embedding dimensions:", queryEmbedding.length)

    console.log("🔍 [POST] Calculating template similarities...")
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
      .slice(0, 5)

    console.log("🔍 [POST] Relevant templates found:", {
      total: enhancedSimilarityScores.length,
      aboveThreshold: relevantTemplates.length,
      topScores: relevantTemplates.slice(0, 3).map(t => ({
        name: t.template.name,
        similarity: t.similarity,
      })),
    })

    // Load conversation context from database
    console.log("🔍 [POST] Loading chat context from database...")
    const { messages, currentTemplate, availableImages } = await DatabaseAIIntegration.loadChatContext(chatId)
    console.log("🔍 [POST] Chat context loaded:", {
      messagesCount: messages.length,
      hasCurrentTemplate: !!currentTemplate,
      availableImagesCount: availableImages.length,
    })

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
    console.log("🔍 [POST] Building conversation context...")
    const conversationContext = buildConversationContext(conversation, contextWindow)

    // Enhanced prompt with database context
    console.log("🔍 [POST] Building enhanced prompt...")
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

    console.log("🔍 [POST] Prompt prepared, length:", enhancedPrompt.length)

    // Generate response
    let result
    let aiResponse
    let processingTime = 0

    try {
      console.log("🔍 [POST] Starting template generation...")
      const genStart = Date.now()

      // Retry logic with exponential backoff
      const maxRetries = 3
      let retryCount = 0
      let lastError: any = null

      while (retryCount < maxRetries) {
        try {
          const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" })
          console.log(`🔍 [POST] Model initialized: gemini-2.0-flash (Attempt ${retryCount + 1}/${maxRetries})`)

          console.log("🔍 [POST] Calling generateContent...")
          result = await model.generateContent(enhancedPrompt)
          console.log("🔍 [POST] Generate content completed")

          aiResponse = result.response.text()
          console.log("🔍 [POST] AI response received, length:", aiResponse.length)

          processingTime = Date.now() - genStart
          console.log("✅ [POST] Template generated successfully in", processingTime, "ms")
          break // Success, exit retry loop
        } catch (retryError: any) {
          lastError = retryError
          retryCount++
          
          // Check if it's a rate limit error
          if (retryError?.status === 429 && retryCount < maxRetries) {
            // Extract retry delay from error or use exponential backoff
            const retryDelay = Math.min(Math.pow(2, retryCount) * 1000, 10000) // Max 10 seconds
            console.warn(`⚠️ [POST] Rate limit hit (Attempt ${retryCount}/${maxRetries}). Retrying in ${retryDelay}ms...`)
            await new Promise(resolve => setTimeout(resolve, retryDelay))
          } else {
            throw retryError // Non-rate-limit error or max retries reached
          }
        }
      }

      if (!result || !aiResponse) {
        throw lastError || new Error("Failed to generate content after retries")
      }
    } catch (genError) {
      console.error("❌ [POST] Template generation error:", genError)
      console.error("❌ [POST] Error type:", genError instanceof Error ? genError.constructor.name : typeof genError)
      console.error("❌ [POST] Error message:", genError instanceof Error ? genError.message : String(genError))
      console.error("❌ [POST] Error stack:", genError instanceof Error ? genError.stack : "No stack trace")
      
      // Check if it's a rate limit error
      const isRateLimitError = (genError as any)?.status === 429
      const errorMessage = isRateLimitError 
        ? "API rate limit exceeded. Please wait a moment and try again."
        : genError instanceof Error ? genError.message : String(genError)
      
      // Refund credits if generation failed
      console.log("🔍 [POST] Refunding credits due to generation failure...")
      try {
        await prisma.user.update({
          where: { id: userId },
          data: {
            credits: { increment: CREDIT_COST_PER_GENERATION },
            creditsUsed: { decrement: CREDIT_COST_PER_GENERATION },
          },
        })
        
        const refundedUser = await prisma.user.findUnique({ 
          where: { id: userId }, 
          select: { credits: true } 
        })
        
        await prisma.creditHistory.create({
          data: {
            userId,
            action: "REFUND",
            amount: CREDIT_COST_PER_GENERATION,
            balance: refundedUser?.credits || 0,
            description: "Refund due to generation failure",
            metadata: {
              error: String(genError),
              isRateLimitError,
              timestamp: new Date().toISOString(),
            },
          },
        })
        console.log("✅ [POST] Credits refunded successfully")
      } catch (refundError) {
        console.error("❌ [POST] Failed to refund credits:", refundError)
      }
      
      throw new Error(`Template generation failed: ${errorMessage}`)
    }

    // Extract HTML template from response
    console.log("🔍 [POST] Extracting HTML template...")
    const extractedTemplate = extractEmailTemplate(aiResponse)
    console.log("🔍 [POST] Template extracted, length:", extractedTemplate.length)

    // Process template with actual images
    console.log("🔍 [POST] Processing template with images...")
    const processedTemplate = await DatabaseAIIntegration.processTemplateWithImages(extractedTemplate, chatId)
    console.log("🔍 [POST] Template processed with images")

    // Save to database with the userId from session
    console.log("🔍 [POST] Saving AI response to database...")
    await DatabaseAIIntegration.saveAIResponse(chatId, message, aiResponse, processedTemplate, {
      templateType: userIntent.templateType,
      processingTime,
      imagesUsed: availableImages.length,
      userId,
      creditsUsed: CREDIT_COST_PER_GENERATION,
    })
    console.log("✅ [POST] AI response saved to database")

    // Build response
    console.log("🔍 [POST] Building response...")
    const sessionSummary = ChatSessionManager.getSessionSummary(currentSessionId)
    const totalTime = Date.now() - startTime

    const response = {
      success: true,
      template: processedTemplate,
      aiResponse: `I've created a ${userIntent.templateType} email template based on your requirements. The design incorporates ${relevantTemplates[0]?.template.style || "modern"} styling and is fully responsive for all email clients.`,
      sessionId: currentSessionId,
      chatId,
      userId,
      credits: {
        used: CREDIT_COST_PER_GENERATION,
        remaining: creditCheck.creditsRemaining,
        planType: creditCheck.planType,
        dailyLimit: creditCheck.planType ? CREDITS_BY_PLAN[creditCheck.planType as keyof typeof CREDITS_BY_PLAN] : 10,
      },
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
    }

    console.log("✅ [POST] Response built successfully")
    console.log("✅ [POST] Total processing time:", totalTime, "ms")
    console.log("✅ [POST] ========== REQUEST COMPLETED ==========\n")

    return NextResponse.json(response)
  } catch (error) {
    console.error("❌ [POST] Email styler API error:", error)
    console.error("❌ [POST] Error type:", error instanceof Error ? error.constructor.name : typeof error)
    console.error("❌ [POST] Error message:", error instanceof Error ? error.message : String(error))
    console.error("❌ [POST] Error stack:", error instanceof Error ? error.stack : "No stack trace")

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
  console.log("\n🚀 [GET] ========== NEW GET REQUEST ==========")
  
  try {
    console.log("🔍 [GET] Checking authentication...")
    // Check authentication for GET requests too
    const session = await getServerSession(authOptions)
    console.log("🔍 [GET] Session:", {
      hasSession: !!session,
      userId: session?.user?.id,
    })

    if (!session?.user?.id) {
      console.error("❌ [GET] Unauthorized")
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
    console.log("🔍 [GET] Session ID from params:", sessionId)

    if (!sessionId) {
      console.log("🔍 [GET] No sessionId, returning general stats...")
      // Return general stats including user credits
      const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: {
          credits: true,
          creditsUsed: true,
          planType: true,
          lastCreditReset: true,
        },
      })

      console.log("🔍 [GET] User data:", user)

      const response = {
        success: true,
        stats: {
          activeSessions: ChatSessionManager.getActiveSessionsCount(),
          templateCache: templateEmbeddingsCache.length,
          availableTemplates: EMAIL_TEMPLATES.length,
          vectorCacheStats: EmailVectorOperations.getCacheStats(),
        },
        credits: {
          available: user?.credits || 0,
          used: user?.creditsUsed || 0,
          planType: user?.planType || "FREE",
          dailyLimit: user?.planType ? CREDITS_BY_PLAN[user.planType as keyof typeof CREDITS_BY_PLAN] : 10,
          lastReset: user?.lastCreditReset,
        },
        userId: session.user.id,
      }

      console.log("✅ [GET] Returning stats:", response)
      console.log("✅ [GET] ========== GET REQUEST COMPLETED ==========\n")
      return NextResponse.json(response)
    }

    console.log("🔍 [GET] Getting session summary for:", sessionId)
    const sessionSummary = ChatSessionManager.getSessionSummary(sessionId)
    console.log("🔍 [GET] Session summary:", sessionSummary)

    const response = {
      success: true,
      sessionId,
      ...sessionSummary,
      exists: sessionSummary.messageCount > 0,
      userId: session.user.id,
    }

    console.log("✅ [GET] ========== GET REQUEST COMPLETED ==========\n")
    return NextResponse.json(response)
  } catch (error) {
    console.error("❌ [GET] Error retrieving session info:", error)
    console.error("❌ [GET] Error stack:", error instanceof Error ? error.stack : "No stack trace")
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
  console.log("\n🚀 [DELETE] ========== NEW DELETE REQUEST ==========")
  
  try {
    console.log("🔍 [DELETE] Checking authentication...")
    // Check authentication for DELETE requests
    const session = await getServerSession(authOptions)
    console.log("🔍 [DELETE] Session:", {
      hasSession: !!session,
      userId: session?.user?.id,
    })

    if (!session?.user?.id) {
      console.error("❌ [DELETE] Unauthorized")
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

    console.log("🔍 [DELETE] Request params:", {
      sessionId,
      clearAll,
      clearCache,
    })

    if (clearCache) {
      console.log("🔍 [DELETE] Clearing vector cache...")
      EmailVectorOperations.clearCache()
      console.log("✅ [DELETE] Vector cache cleared")
      console.log("✅ [DELETE] ========== DELETE REQUEST COMPLETED ==========\n")
      return NextResponse.json({
        success: true,
        message: "Vector cache cleared",
        userId: session.user.id,
      })
    }

    if (clearAll) {
      console.log("🔍 [DELETE] Clearing all sessions...")
      // Clear all sessions
      const count = ChatSessionManager.getActiveSessionsCount()
      console.log("🔍 [DELETE] Active sessions to clear:", count)
      
      ChatSessionManager["sessions"].clear()
      ChatSessionManager["sessionHistory"].clear()
      ChatSessionManager["sessionMetadata"].clear()

      console.log("✅ [DELETE] All sessions cleared")
      console.log("✅ [DELETE] ========== DELETE REQUEST COMPLETED ==========\n")
      return NextResponse.json({
        success: true,
        message: `Cleared ${count} sessions`,
        clearedCount: count,
        userId: session.user.id,
      })
    }

    if (sessionId) {
      console.log("🔍 [DELETE] Clearing specific session:", sessionId)
      const existed = ChatSessionManager.clearSession(sessionId)
      console.log("🔍 [DELETE] Session existed:", existed)

      console.log("✅ [DELETE] ========== DELETE REQUEST COMPLETED ==========\n")
      return NextResponse.json({
        success: true,
        message: existed ? `Session ${sessionId} cleared` : `Session ${sessionId} not found`,
        existed,
        userId: session.user.id,
      })
    }

    console.error("❌ [DELETE] Missing required parameters")
    return NextResponse.json(
      {
        success: false,
        error: "Session ID, clearAll, or clearCache parameter required",
      },
      { status: 400 },
    )
  } catch (error) {
    console.error("❌ [DELETE] Error clearing sessions:", error)
    console.error("❌ [DELETE] Error stack:", error instanceof Error ? error.stack : "No stack trace")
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