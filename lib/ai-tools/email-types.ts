// Enhanced email template structure
export interface EmailTemplate {
    id: string
    name: string
    category: string
    description: string
    useCase: string
    style: string
    colorScheme: string
    layout: string
    complexity: "simple" | "moderate" | "complex"
    responsive: boolean
    tags: string[]
  }
  
  // Conversation message structure
  export interface EmailConversationMessage {
    role: "user" | "ai"
    content: string
    generatedTemplate?: string
    timestamp?: string
    sessionId?: string
    metadata?: {
      templateType?: string
      userIntent?: string
      satisfaction?: number
    }
  }
  
  // Enhanced request payload
  export interface EmailStylerRequest {
    message: string
    conversation: EmailConversationMessage[]
    sessionId?: string
    chatId: string // Keep this as it's sent from frontend
    templatePreferences?: {
      style?: string
      colorScheme?: string
      purpose?: string
      complexity?: "simple" | "moderate" | "complex"
      responsive?: boolean
    }
    maintainMemory?: boolean
    contextWindow?: number
    // userId is now obtained from server session, not from request
  }
  
  // Gemini chat message format
  export interface GeminiChatMessage {
    role: "user" | "model"
    parts: Array<{ text: string }>
  }
  
  // Session metadata interface
  export interface SessionMetadata {
    createdAt: number
    lastActivity: number
    messageCount: number
    userPreferences: any
  }
  
  // User intent analysis result
  export interface UserIntent {
    intent: string
    templateType?: string
    complexity?: "simple" | "moderate" | "complex"
    isIteration: boolean
  }
  
  // Template similarity result
  export interface TemplateSimilarity {
    template: EmailTemplate
    similarity: number
  }
  