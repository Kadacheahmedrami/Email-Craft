import type { EmailConversationMessage, UserIntent } from "./email-types"

// Helper functions
export function buildConversationContext(conversation: EmailConversationMessage[], contextWindow = 6): string {
  if (conversation.length === 0) return ""

  let context = "\n\nCONVERSATION CONTEXT:\n"

  const recentMessages = conversation.slice(-contextWindow)
  recentMessages.forEach((msg, index) => {
    context += `${msg.role.toUpperCase()}: ${msg.content}\n`

    if (msg.generatedTemplate && index === recentMessages.length - 1) {
      context += `LATEST GENERATED TEMPLATE PREVIEW:\n${msg.generatedTemplate.substring(0, 300)}...\n`
    }

    if (msg.metadata?.templateType) {
      context += `Template Type: ${msg.metadata.templateType}\n`
    }
  })

  return context
}

export function analyzeUserIntent(message: string): UserIntent {
  const lowerMessage = message.toLowerCase()

  // Check if it's an iteration request
  const isIteration = /\b(change|modify|update|edit|improve|adjust|tweak|revise)\b/.test(lowerMessage)

  // Determine template type
  let templateType = "general"
  if (/\b(newsletter|marketing|campaign)\b/.test(lowerMessage)) templateType = "newsletter"
  else if (/\b(welcome|onboard|greeting)\b/.test(lowerMessage)) templateType = "welcome"
  else if (/\b(invoice|receipt|transaction|order|confirmation)\b/.test(lowerMessage)) templateType = "transactional"
  else if (/\b(event|invitation|rsvp|announcement)\b/.test(lowerMessage)) templateType = "event"
  else if (/\b(business|corporate|professional|formal)\b/.test(lowerMessage)) templateType = "corporate"
  else if (/\b(product|shop|buy|sale|ecommerce)\b/.test(lowerMessage)) templateType = "ecommerce"

  // Determine complexity
  let complexity: "simple" | "moderate" | "complex" = "moderate"
  if (/\b(simple|basic|minimal|clean)\b/.test(lowerMessage)) complexity = "simple"
  else if (/\b(complex|advanced|detailed|rich|interactive)\b/.test(lowerMessage)) complexity = "complex"

  return {
    intent: isIteration ? "iterate" : "create",
    templateType,
    complexity,
    isIteration,
  }
}

export function extractEmailTemplate(aiResponse: string): string {
  // Extract HTML template from response
  const templateMatch =
    aiResponse.match(/<!DOCTYPE html>[\s\S]*?<\/html>/i) || aiResponse.match(/<html[\s\S]*?<\/html>/i)

  return templateMatch ? templateMatch[0] : aiResponse
}

export function validateEmailStylerRequest(data: any): { isValid: boolean; errors: string[] } {
  const errors: string[] = []

  if (!data.message || typeof data.message !== "string" || !data.message.trim()) {
    errors.push("Message is required and must be a non-empty string")
  }

  if (!data.chatId || typeof data.chatId !== "string") {
    errors.push("Chat ID is required and must be a string")
  }

  if (!data.userId || typeof data.userId !== "string") {
    errors.push("User ID is required and must be a string")
  }

  if (data.conversation && !Array.isArray(data.conversation)) {
    errors.push("Conversation must be an array")
  }

  if (data.sessionId && typeof data.sessionId !== "string") {
    errors.push("Session ID must be a string")
  }

  if (data.templatePreferences && typeof data.templatePreferences !== "object") {
    errors.push("Template preferences must be an object")
  }

  if (data.contextWindow && (typeof data.contextWindow !== "number" || data.contextWindow < 1)) {
    errors.push("Context window must be a positive number")
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}
