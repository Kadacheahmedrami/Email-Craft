export interface UserCredits {
  credits: number
  creditsUsed: number
  isPro: boolean
  isEnterprise: boolean
  planType: "FREE" | "PRO" | "ENTERPRISE"
  subscriptionEndsAt: Date | null
  lastCreditReset: Date
  activeSubscription: Subscription | null
}

export interface Subscription {
  id: string
  status: "ACTIVE" | "CANCELLED" | "EXPIRED"
  planName: string
  price: number
  currency: string
  currentPeriodStart: Date
  currentPeriodEnd: Date
  cancelAtPeriodEnd: boolean
}

export interface CreditHistory {
  id: string
  action: "DAILY_RESET" | "USAGE" | "REFUND" | "BONUS" | "ADMIN_ADJUSTMENT"
  amount: number
  balance: number
  description: string | null
  metadata: any
  createdAt: Date
}

export interface CreditPack {
  variantId: string
  credits: number
  price: number
  popular?: boolean
}

export interface SubscriptionPlan {
  variantId: string
  name: string
  price: number
  interval: "month" | "year"
  features: string[]
  dailyCredits: number
}
