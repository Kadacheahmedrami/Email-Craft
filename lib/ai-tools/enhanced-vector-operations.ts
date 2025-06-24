import type { GoogleGenerativeAI } from "@google/generative-ai"
import type { EnhancedEmailTemplate } from "./enhanced-email-templates"

export class EnhancedEmailVectorOperations {
  private static embeddingCache = new Map<string, number[]>()
  private static readonly CACHE_SIZE_LIMIT = 200

  // Generate rich embedding text from template
  static generateEmbeddingText(template: EnhancedEmailTemplate): string {
    return [
      // Basic info
      template.name,
      template.category,
      template.subcategory,

      // Design attributes
      template.style,
      template.layout,
      template.primaryColor,
      template.colorScheme.join(" "),

      // Content structure
      template.sections.join(" "),
      template.ctaStyle,
      template.imageUsage,

      // Rich descriptions
      template.description,
      template.designNotes,
      template.bestUsedFor.join(" "),

      // Use cases and audience
      template.useCase.join(" "),
      template.targetAudience.join(" "),
      template.businessType.join(" "),
      template.industry.join(" "),

      // Tags
      template.tags.join(" "),

      // Complexity and setup
      template.complexity,
      template.estimatedSetupTime,
    ]
      .filter(Boolean)
      .join(" ")
  }

  // Generate multiple embeddings for different aspects
  static async generateMultiAspectEmbeddings(template: EnhancedEmailTemplate, genAI: GoogleGenerativeAI) {
    // Content-focused embedding
    const contentText = [
      template.name,
      template.description,
      template.useCase.join(" "),
      template.bestUsedFor.join(" "),
    ].join(" ")

    // Style-focused embedding
    const styleText = [
      template.style,
      template.layout,
      template.colorScheme.join(" "),
      template.ctaStyle,
      template.designNotes,
    ].join(" ")

    // Industry-focused embedding
    const industryText = [
      template.industry.join(" "),
      template.businessType.join(" "),
      template.targetAudience.join(" "),
      template.category,
      template.subcategory,
    ].join(" ")

    const [contentEmbedding, styleEmbedding, industryEmbedding] = await Promise.all([
      this.getEmbedding(contentText, genAI),
      this.getEmbedding(styleText, genAI),
      this.getEmbedding(industryText, genAI),
    ])

    return {
      content: contentEmbedding,
      style: styleEmbedding,
      industry: industryEmbedding,
      combined: this.combineEmbeddings([contentEmbedding, styleEmbedding, industryEmbedding]),
    }
  }

  // Combine multiple embeddings with weights
  static combineEmbeddings(embeddings: number[][], weights: number[] = [0.4, 0.3, 0.3]): number[] {
    if (embeddings.length === 0) return []

    const dimension = embeddings[0].length
    const combined = new Array(dimension).fill(0)

    for (let i = 0; i < dimension; i++) {
      for (let j = 0; j < embeddings.length; j++) {
        combined[i] += embeddings[j][i] * (weights[j] || 1 / embeddings.length)
      }
    }

    return combined
  }

  // Enhanced similarity scoring with multiple factors
  static calculateEnhancedSimilarity(
    template: EnhancedEmailTemplate,
    templateEmbedding: number[],
    queryEmbedding: number[],
    userContext?: {
      preferredStyle?: string
      industry?: string
      complexity?: string
      previousTemplates?: string[]
    },
  ): number {
    let baseScore = this.cosineSimilarity(queryEmbedding, templateEmbedding)

    // Apply contextual boosts
    if (userContext) {
      // Style preference boost
      if (userContext.preferredStyle && template.style === userContext.preferredStyle) {
        baseScore *= 1.2
      }

      // Industry match boost
      if (userContext.industry && template.industry.includes(userContext.industry)) {
        baseScore *= 1.15
      }

      // Complexity preference boost
      if (userContext.complexity && template.complexity === userContext.complexity) {
        baseScore *= 1.1
      }

      // Diversity penalty (avoid too similar to previous templates)
      if (userContext.previousTemplates?.includes(template.id)) {
        baseScore *= 0.7
      }

      // Performance boost (higher-performing templates get slight boost)
      if (template.performance?.popularity && template.performance.popularity > 80) {
        baseScore *= 1.05
      }
    }

    return Math.min(baseScore, 1) // Cap at 1
  }

  // Enhanced embedding with caching
  static async getEmbedding(text: string, genAI: GoogleGenerativeAI): Promise<number[]> {
    const cacheKey = this.createCacheKey(text)

    if (this.embeddingCache.has(cacheKey)) {
      return this.embeddingCache.get(cacheKey)!
    }

    try {
      const embeddingModel = genAI.getGenerativeModel({ model: "text-embedding-004" })
      const result = await embeddingModel.embedContent(text)
      const embedding = result.embedding.values

      // Manage cache size
      if (this.embeddingCache.size >= this.CACHE_SIZE_LIMIT) {
        const firstKey = this.embeddingCache.keys().next().value
        this.embeddingCache.delete(firstKey!)
      }

      this.embeddingCache.set(cacheKey, embedding)
      return embedding
    } catch (error) {
      console.error("Error generating embedding:", error)
      return []
    }
  }

  private static createCacheKey(text: string): string {
    return text.toLowerCase().replace(/\s+/g, " ").trim().slice(0, 100)
  }

  static cosineSimilarity(vecA: number[], vecB: number[]): number {
    if (!vecA.length || !vecB.length || vecA.length !== vecB.length) return 0

    let dotProduct = 0
    let normA = 0
    let normB = 0

    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i]
      normA += vecA[i] * vecA[i]
      normB += vecB[i] * vecB[i]
    }

    const normProduct = Math.sqrt(normA) * Math.sqrt(normB)
    if (normProduct === 0) return 0

    return Math.max(-1, Math.min(1, dotProduct / normProduct))
  }

  static getCacheStats() {
    return {
      size: this.embeddingCache.size,
      limit: this.CACHE_SIZE_LIMIT,
      usage: (this.embeddingCache.size / this.CACHE_SIZE_LIMIT) * 100,
    }
  }

  static clearCache() {
    this.embeddingCache.clear()
  }
}
