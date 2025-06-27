export interface UserCredits {
  credits: number
  isPro: boolean
  subscriptionEndsAt: Date | null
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

export interface Purchase {
  id: string
  type: "CREDIT_PACK"
  productName: string
  creditsGranted: number
  price: number
  currency: string
  status: string
  completedAt: Date | null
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
