"use client"

import { useState, useEffect } from "react"
import { useToast } from "@/hooks/use-toast"

interface UserCredits {
  credits: number
  isPro: boolean
  subscriptionEndsAt: Date | null
  activeSubscription: {
    id: string
    status: "ACTIVE" | "CANCELLED" | "EXPIRED"
    planName: string
    price: number
    currency: string
    currentPeriodStart: Date
    currentPeriodEnd: Date
    cancelAtPeriodEnd: boolean
  } | null
}

export function useCredits() {
  const [credits, setCredits] = useState<UserCredits | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()

  const fetchCredits = async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch("/api/user/credits", {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      })

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error("Please sign in to view your credits")
        }
        if (response.status === 404) {
          throw new Error("User account not found")
        }
        throw new Error("Failed to fetch credits information")
      }

      const result = await response.json()

      if (!result.success) {
        throw new Error(result.error || "Failed to fetch credits")
      }

      setCredits(result.data)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "An unexpected error occurred"
      setError(errorMessage)

      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const consumeCredits = async (creditsNeeded: number, chatId?: string, messageId?: string) => {
    try {
      const response = await fetch("/api/credits/consume", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          creditsNeeded,
          chatId,
          messageId,
        }),
      })

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error("Please sign in to use credits")
        }
        if (response.status === 402) {
          const errorData = await response.json()
          throw new Error(
            `Insufficient credits. You have ${errorData.creditsAvailable} credits but need ${errorData.creditsNeeded}.`,
          )
        }
        throw new Error("Failed to consume credits")
      }

      const result = await response.json()

      if (!result.success) {
        throw new Error("Failed to consume credits")
      }

      // Update local credits state
      if (credits) {
        setCredits({
          ...credits,
          credits: result.creditsRemaining,
        })
      }

      return {
        success: true,
        creditsRemaining: result.creditsRemaining,
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to consume credits"

      toast({
        title: "Credit Error",
        description: errorMessage,
        variant: "destructive",
      })

      throw err
    }
  }

  useEffect(() => {
    fetchCredits()
  }, [])

  return {
    credits,
    loading,
    error,
    fetchCredits,
    consumeCredits,
  }
}
