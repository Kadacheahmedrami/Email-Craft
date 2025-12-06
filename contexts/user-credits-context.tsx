"use client"

import type React from "react"
import { createContext, useContext, useState, useEffect } from "react"
import { useToast } from "@/hooks/use-toast"

interface UserCredits {
  credits: number
  creditsUsed: number
  isPro: boolean
  isEnterprise: boolean
  planType: "FREE" | "PRO" | "ENTERPRISE"
  subscriptionEndsAt: Date | null
  lastCreditReset: Date
  activeSubscription: {
    id: string
    status: "ACTIVE" | "CANCELLED" | "EXPIRED" | "PAST_DUE" | "PAUSED"
    planName: string
    planType: "FREE" | "PRO" | "ENTERPRISE"
    price: number
    currency: string
    currentPeriodStart: Date
    currentPeriodEnd: Date
    cancelAtPeriodEnd: boolean
  } | null
}

interface UserCreditsContextType {
  userCredits: UserCredits | null
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
  deductCredits: (amount?: number, action?: string) => Promise<boolean>
}

const UserCreditsContext = createContext<UserCreditsContextType | undefined>(undefined)

export function UserCreditsProvider({ children }: { children: React.ReactNode }) {
  const [userCredits, setUserCredits] = useState<UserCredits | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()

  const fetchUserCredits = async (showToast = false) => {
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
        throw new Error("Failed to fetch user data")
      }

      const result = await response.json()

      if (!result.success) {
        throw new Error(result.error || "Failed to fetch user data")
      }

      setUserCredits(result.data)

      if (showToast) {
        toast({
          title: "Data refreshed",
          description: "Your account information has been updated.",
        })
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "An unexpected error occurred"
      setError(errorMessage)

      if (showToast) {
        toast({
          title: "Error",
          description: errorMessage,
          variant: "destructive",
        })
      }
    } finally {
      setLoading(false)
    }
  }

  const deductCredits = async (amount = 1, action = "message"): Promise<boolean> => {
    try {
      const response = await fetch("/api/user/credits", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ amount, action }),
      })

      const result = await response.json()

      if (!response.ok) {
        if (response.status === 400 && result.error === "Insufficient credits") {
          toast({
            title: "Insufficient Credits",
            description: `You need ${result.data.required} credits but only have ${result.data.credits}. ${
              result.data.planType === "FREE"
                ? "Upgrade to Pro or Enterprise for more daily credits."
                : "Your daily credits will refresh in 24 hours."
            }`,
            variant: "destructive",
          })
          return false
        }

        throw new Error(result.error || "Failed to deduct credits")
      }

      if (!result.success) {
        throw new Error(result.error || "Failed to deduct credits")
      }

      // Update local state with new credit information
      setUserCredits(result.data)
      return true

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "An unexpected error occurred"
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
      return false
    }
  }

  const refetch = async () => {
    await fetchUserCredits(true)
  }

  useEffect(() => {
    fetchUserCredits()
  }, [])

  return (
    <UserCreditsContext.Provider
      value={{
        userCredits,
        loading,
        error,
        refetch,
        deductCredits,
      }}
    >
      {children}
    </UserCreditsContext.Provider>
  )
}

export function useUserCredits() {
  const context = useContext(UserCreditsContext)
  if (context === undefined) {
    throw new Error("useUserCredits must be used within a UserCreditsProvider")
  }
  return context
}

// Helper function to get plan display name
export function getPlanDisplayName(planType: "FREE" | "PRO" | "ENTERPRISE"): string {
  switch (planType) {
    case "FREE":
      return "Free Plan"
    case "PRO":
      return "Pro Plan"
    case "ENTERPRISE":
      return "Enterprise Plan"
    default:
      return "Unknown Plan"
  }
}

// Helper function to get daily credit limit
export function getDailyCreditLimit(planType: "FREE" | "PRO" | "ENTERPRISE"): number {
  switch (planType) {
    case "FREE":
      return 10
    case "PRO":
      return 100
    case "ENTERPRISE":
      return 600
    default:
      return 10
  }
}