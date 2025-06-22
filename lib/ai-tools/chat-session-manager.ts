import type { GoogleGenerativeAI } from "@google/generative-ai"
import type { GeminiChatMessage, SessionMetadata } from "./email-types"

// Enhanced chat session management
export class ChatSessionManager {
  private static sessions = new Map<string, any>()
  private static sessionHistory = new Map<string, GeminiChatMessage[]>()
  private static sessionMetadata = new Map<string, SessionMetadata>()

  static generateSessionId(): string {
    return `email_chat_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  static getOrCreateSession(
    genAI: GoogleGenerativeAI,
    sessionId?: string,
  ): {
    sessionId: string
    chatSession: any
    history: GeminiChatMessage[]
    metadata: SessionMetadata
  } {
    const currentSessionId = sessionId || this.generateSessionId()

    if (!this.sessions.has(currentSessionId)) {
      const model = genAI.getGenerativeModel({
        model: "gemini-2.0-flash-exp",
        systemInstruction: this.getSystemInstruction(),
      })

      const history = this.sessionHistory.get(currentSessionId) || []

      const chatSession = model.startChat({
        history: history,
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 8192,
        },
      })

      this.sessions.set(currentSessionId, chatSession)

      if (!this.sessionHistory.has(currentSessionId)) {
        this.sessionHistory.set(currentSessionId, [])
      }

      if (!this.sessionMetadata.has(currentSessionId)) {
        this.sessionMetadata.set(currentSessionId, {
          createdAt: Date.now(),
          lastActivity: Date.now(),
          messageCount: 0,
          userPreferences: {},
        })
      }
    }

    // Update activity timestamp
    const metadata = this.sessionMetadata.get(currentSessionId)!
    metadata.lastActivity = Date.now()
    metadata.messageCount += 1

    return {
      sessionId: currentSessionId,
      chatSession: this.sessions.get(currentSessionId),
      history: this.sessionHistory.get(currentSessionId) || [],
      metadata,
    }
  }

  private static getSystemInstruction(): string {
    return `You are an expert email template designer and HTML/CSS specialist. Your role is to create professional, responsive email templates with perfect conversation memory.

CORE PRINCIPLES:
- Generate COMPLETE HTML email templates with inline CSS only
- NO external stylesheets, JavaScript, keyframes, animations, or hover effects
- Use table-based layouts for maximum email client compatibility
- Implement responsive design using media queries in <style> tags
- Create visually stunning yet professional designs
- Maintain conversation context and build upon previous work

TECHNICAL REQUIREMENTS:
1. All CSS must be inline or in <style> tags within <head>
2. Use web-safe fonts and email-safe properties
3. Ensure compatibility with Outlook, Gmail, Apple Mail, etc.
4. Include proper viewport meta tags for mobile
5. Use semantic HTML structure where possible
6. Test responsive breakpoints at 600px and below

RESPONSIVE EMAIL TEMPLATE STRUCTURE:
Always use this base structure for maximum compatibility:

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <title>Email Template</title>
    <style>
        /* Reset styles */
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { margin: 0; padding: 0; width: 100% !important; min-width: 100%; background-color: #f4f4f4; }
        table { border-collapse: collapse; mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
        img { border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; max-width: 100%; }
        
        /* Container styles */
        .email-container { max-width: 600px; margin: 0 auto; background-color: #ffffff; }
        .content-wrapper { padding: 20px; }
        
        /* Responsive styles */
        @media only screen and (max-width: 600px) {
            .email-container { width: 100% !important; max-width: 100% !important; }
            .content-wrapper { padding: 15px !important; }
            .mobile-center { text-align: center !important; }
            .mobile-full-width { width: 100% !important; display: block !important; }
            .mobile-padding { padding: 10px !important; }
            .mobile-font-size { font-size: 16px !important; line-height: 24px !important; }
            .mobile-hide { display: none !important; }
            .mobile-show { display: block !important; }
        }
        
        @media only screen and (max-width: 480px) {
            .content-wrapper { padding: 10px !important; }
            .mobile-small-padding { padding: 5px !important; }
            .mobile-small-font { font-size: 14px !important; line-height: 20px !important; }
        }
    </style>
</head>
<body>
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #f4f4f4;">
        <tr>
            <td align="center" style="padding: 20px 0;">
                <table class="email-container" role="presentation" cellspacing="0" cellpadding="0" border="0">
                    <!-- Email content goes here -->
                </table>
            </td>
        </tr>
    </table>
</body>
</html>

Remember our conversation history and iterate on previous designs when requested.`
  }

  static updateSessionHistory(sessionId: string, userMessage: string, aiResponse: string, metadata?: any) {
    const history = this.sessionHistory.get(sessionId) || []

    history.push({
      role: "user",
      parts: [{ text: userMessage }],
    })

    history.push({
      role: "model",
      parts: [{ text: aiResponse }],
    })

    // Keep history manageable (last 20 messages)
    if (history.length > 20) {
      history.splice(0, history.length - 20)
    }

    this.sessionHistory.set(sessionId, history)

    // Update user preferences based on feedback
    if (metadata?.userPreferences) {
      const sessionMeta = this.sessionMetadata.get(sessionId)
      if (sessionMeta) {
        sessionMeta.userPreferences = { ...sessionMeta.userPreferences, ...metadata.userPreferences }
      }
    }
  }

  static getSessionSummary(sessionId: string): {
    summary: string
    messageCount: number
    preferences: any
    lastActivity: number
  } {
    const history = this.sessionHistory.get(sessionId) || []
    const metadata = this.sessionMetadata.get(sessionId)

    if (history.length === 0) {
      return {
        summary: "",
        messageCount: 0,
        preferences: {},
        lastActivity: Date.now(),
      }
    }

    const recentMessages = history.slice(-6) // Last 3 exchanges
    const summary = recentMessages.map((msg) => `${msg.role}: ${msg.parts[0]?.text?.substring(0, 150)}...`).join("\n")

    return {
      summary,
      messageCount: metadata?.messageCount || history.length / 2,
      preferences: metadata?.userPreferences || {},
      lastActivity: metadata?.lastActivity || Date.now(),
    }
  }

  static clearSession(sessionId: string): boolean {
    const existed = this.sessions.has(sessionId)
    this.sessions.delete(sessionId)
    this.sessionHistory.delete(sessionId)
    this.sessionMetadata.delete(sessionId)
    return existed
  }

  static clearOldSessions(maxAge: number = 24 * 60 * 60 * 1000): number {
    let clearedCount = 0
    const now = Date.now()

    for (const [sessionId, metadata] of this.sessionMetadata.entries()) {
      if (now - metadata.lastActivity > maxAge) {
        this.clearSession(sessionId)
        clearedCount++
      }
    }

    return clearedCount
  }

  static getActiveSessionsCount(): number {
    return this.sessions.size
  }

  static getAllSessions(): Array<{ sessionId: string; metadata: SessionMetadata }> {
    const sessions: Array<{ sessionId: string; metadata: SessionMetadata }> = []

    for (const [sessionId, metadata] of this.sessionMetadata.entries()) {
      sessions.push({ sessionId, metadata })
    }

    return sessions.sort((a, b) => b.metadata.lastActivity - a.metadata.lastActivity)
  }
}
