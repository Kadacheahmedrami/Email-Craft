import { PrismaClient } from "@prisma/client"
import type { EmailConversationMessage } from "./email-types"

const prisma = new PrismaClient()

export class DatabaseAIIntegration {
  // Load conversation context from database
  static async loadChatContext(chatId: string): Promise<{
    messages: EmailConversationMessage[]
    currentTemplate: string | null
    availableImages: Array<{ filename: string; originalName: string; cidName: string | null }>
  }> {
    const chat = await prisma.chat.findUnique({
      where: { id: chatId },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
          take: 10, // Last 10 messages for context
        },
        images: {
          orderBy: { createdAt: "desc" },
        },
      },
    })

    if (!chat) throw new Error("Chat not found")

    const messages: EmailConversationMessage[] = chat.messages.map((msg) => ({
      role: msg.role.toLowerCase() as "user" | "ai",
      content: msg.content,
      generatedTemplate: msg.generatedTemplate || undefined,
      timestamp: msg.createdAt.toISOString(),
      sessionId: chatId,
      metadata: msg.metadata as any,
    }))

    return {
      messages,
      currentTemplate: chat.currentTemplate,
      availableImages: chat.images.map((img) => ({
        filename: img.filename,
        originalName: img.originalName,
        cidName: img.cidName,
      })),
    }
  }

  // Save AI response to database
  static async saveAIResponse(
    chatId: string,
    userMessage: string,
    aiResponse: string,
    generatedTemplate: string,
    metadata: any,
  ) {
    // Save user message
    await prisma.message.create({
      data: {
        chatId,
        role: "USER",
        content: userMessage,
        metadata: metadata.userIntent || {},
      },
    })

    // Save AI response
    await prisma.message.create({
      data: {
        chatId,
        role: "AI",
        content: aiResponse,
        generatedTemplate,
        metadata,
      },
    })

    // Update chat's current template
    await prisma.chat.update({
      where: { id: chatId },
      data: {
        currentTemplate: generatedTemplate,
        updatedAt: new Date(),
      },
    })
  }

  // Process template with database images
  static async processTemplateWithImages(template: string, chatId: string): Promise<string> {
    const images = await prisma.image.findMany({
      where: { chatId },
    })

    let processedTemplate = template

    // Replace {{IMAGE:filename}} with actual URLs or CID references
    for (const image of images) {
      const placeholder = `{{IMAGE:${image.filename}}}`
      const replacement = image.cidName
        ? `cid:${image.cidName}` // For email sending
        : image.url // For preview

      processedTemplate = processedTemplate.replace(new RegExp(placeholder, "g"), replacement)
    }

    return processedTemplate
  }

  // Get user's email history for personalization
  static async getUserEmailHistory(userId: string, limit = 5) {
    return await prisma.emailSend.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: limit,
      include: {
        chat: {
          select: { title: true },
        },
      },
    })
  }

  // Analytics for AI improvement
  static async getTemplateAnalytics(userId: string) {
    const stats = await prisma.message.groupBy({
      by: ["metadata"],
      where: {
        chat: { userId },
        role: "AI",
        generatedTemplate: { not: null },
      },
      _count: true,
    })

    // Process metadata to extract template types, complexity, etc.
    const analytics = {
      totalTemplates: stats.length,
      templateTypes: {},
      complexityDistribution: {},
      averageProcessingTime: 0,
    }

    return analytics
  }
}
