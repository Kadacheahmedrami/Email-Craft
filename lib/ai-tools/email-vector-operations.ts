import type { GoogleGenerativeAI } from "@google/generative-ai"

/**
 * Enhanced Vector Operations for Email Template Matching
 */
export class EmailVectorOperations {
  private static embeddingCache = new Map<string, number[]>()
  private static readonly CACHE_SIZE_LIMIT = 100

  static async getEmbedding(text: string, genAI: GoogleGenerativeAI): Promise<number[]> {
    const cacheKey = this.createCacheKey(text)

    if (this.embeddingCache.has(cacheKey)) {
      return this.embeddingCache.get(cacheKey)!
    }

    try {
      const embeddingModel = genAI.getGenerativeModel({ model: "embedding-001" })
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
