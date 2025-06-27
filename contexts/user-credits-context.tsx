"use client"

import type React from "react"
import { createContext, useContext, useState, useEffect } from "react"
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

interface UserCreditsContextType {
  userCredits: UserCredits | null
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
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
