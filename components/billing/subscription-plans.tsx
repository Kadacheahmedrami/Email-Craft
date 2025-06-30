"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useToast } from "@/hooks/use-toast"
import { useUserCredits } from "@/contexts/user-credits-context"
import { Check, ExternalLink, AlertTriangle, Loader2 } from "lucide-react"

interface SubscriptionPlan {
  variantId: string // UI identifier
  apiVariantId?: string // API identifier for payment processing
  name: string
  price: number
  interval: "month" | "year"
  features: string[]
  dailyCredits: number
  popular?: boolean
  current?: boolean
}

const plans: SubscriptionPlan[] = [
  {
    variantId: "free",
    name: "Free",
    price: 0,
    interval: "month",
    features: [
      "3 daily credits",
      "Basic email templates",
      "Standard support",
      "Email generation",
      "Basic customization",
    ],
    dailyCredits: 3,
  },
  {
    variantId: "pro", // Simplified UI identifier
    apiVariantId: "873729", // Actual API variant ID for payment processing
    name: "Pro",
    price: 9.99,
    interval: "month",
    features: [
      "10 daily credits",
      "Premium email templates",
      "Priority support",
      "Advanced AI features",
      "Custom branding",
      "Analytics dashboard",
      "Export capabilities",
      "Team collaboration",
    ],
    dailyCredits: 10,
    popular: true,
  },
  {
    variantId: "enterprise", // Simplified UI identifier
    apiVariantId: "874699", // Actual API variant ID for payment processing
    name: "Enterprise",
    price: 49.99,
    interval: "month",
    features: [
      "Unlimited credits",
      "All premium features",
      "24/7 dedicated support",
      "Custom integrations",
      "White-label solution",
      "Advanced analytics",
      "API access",
      "Custom training",
    ],
    dailyCredits: -1, // Unlimited
  },
]

export function SubscriptionPlans() {
  const [loading, setLoading] = useState<string | null>(null)
  const { userCredits, loading: creditsLoading, error, refetch } = useUserCredits()
  const { toast } = useToast()

  // Determine current plan based on user credits data
  const getCurrentPlanVariantId = () => {
    if (!userCredits) return "free"
    
    if (userCredits.activeSubscription) {
      // Map subscription plan name to variant ID
      const planName = userCredits.activeSubscription.planName.toLowerCase()
      if (planName.includes("pro")) {
        return "pro"
      }
      if (planName.includes("enterprise")) {
        return "enterprise"
      }
    }
    
    // Default to free if no active subscription
    return "free"
  }

  // Update plans with current plan information
  const updatedPlans = plans.map(plan => ({
    ...plan,
    current: plan.variantId === getCurrentPlanVariantId()
  }))

  const handleSubscribe = async (plan: SubscriptionPlan) => {
    if (plan.variantId === "free" || plan.current) return

    // For paid plans, use the API variant ID; for free plan, use the variant ID
    const planIdToSend = plan.apiVariantId || plan.variantId

    try {
      setLoading(plan.variantId)
      
      // Call our checkout API endpoint
      const response = await fetch('/api/checkout/subscription', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          planId: planIdToSend, // Use the correct API variant ID
          returnUrl: `${window.location.origin}/dashboard?checkout=success&plan=${plan.name.toLowerCase()}`
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create checkout session')
      }

      if (data.success && data.checkoutUrl) {
        // Show success toast
        toast({
          title: "Redirecting to Checkout",
          description: `Opening ${plan.name} plan checkout. You'll be redirected to complete your purchase.`,
        })

        // Redirect to checkout
        window.location.href = data.checkoutUrl
      } else {
        throw new Error('Invalid checkout response')
      }
    } catch (error) {
      console.error('Checkout error:', error)
      
      // Handle specific error cases
      if (error instanceof Error) {
        if (error.message.includes('already have an active')) {
          toast({
            title: "Already Subscribed",
            description: error.message,
            variant: "destructive",
          })
        } else if (error.message.includes('Unauthorized')) {
          toast({
            title: "Authentication Required",
            description: "Please log in to upgrade your plan.",
            variant: "destructive",
          })
        } else if (error.message.includes('Network error')) {
          toast({
            title: "Connection Error",
            description: "Please check your internet connection and try again.",
            variant: "destructive",
          })
        } else {
          toast({
            title: "Checkout Error",
            description: error.message || "Failed to create checkout session. Please try again.",
            variant: "destructive",
          })
        }
      } else {
        toast({
          title: "Unexpected Error",
          description: "Something went wrong. Please try again later.",
          variant: "destructive",
        })
      }
    } finally {
      setLoading(null)
    }
  }

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2,
      },
    },
  }

  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        type: "spring",
        stiffness: 100,
        damping: 15,
      },
    },
  }

  // Show loading state while fetching user credits
  if (creditsLoading) {
    return (
      <div className="space-y-12">
        <div className="text-center space-y-4">
          <h2 className="text-3xl font-semibold tracking-tight">Choose your plan</h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Start for free, upgrade when you need more power.
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="animate-pulse h-96">
              <CardHeader>
                <div className="h-6 bg-muted rounded w-1/2"></div>
                <div className="h-4 bg-muted rounded w-3/4"></div>
                <div className="h-8 bg-muted rounded w-1/3 mt-4"></div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {[...Array(5)].map((_, j) => (
                    <div key={j} className="h-4 bg-muted rounded"></div>
                  ))}
                  <div className="h-10 bg-muted rounded mt-6"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  // Show error state if there's an error fetching user credits
  if (error && !userCredits) {
    return (
      <div className="space-y-12">
        <div className="text-center space-y-4">
          <h2 className="text-3xl font-semibold tracking-tight">Choose your plan</h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Start for free, upgrade when you need more power.
          </p>
        </div>
        
        <Alert variant="destructive" className="max-w-2xl mx-auto">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>Failed to load your current plan information: {error}</span>
            <Button variant="outline" size="sm" onClick={refetch}>
              <Loader2 className="h-4 w-4 mr-2" />
              Try Again
            </Button>
          </AlertDescription>
        </Alert>
        
        {/* Still show plans even if there's an error, but without current plan highlighting */}
        <motion.div
          className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {plans.map((plan) => (
            <motion.div key={plan.variantId} variants={cardVariants} whileHover={{ y: -4 }}>
              <Card className={`relative h-full transition-all duration-200 flex flex-col ${
                  plan.popular
                    ? "border-2 border-foreground shadow-lg"
                    : "border hover:border-muted-foreground/50"
                }`}>
                {plan.popular && (
                  <Badge className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-foreground text-background px-3 py-1 text-xs font-medium">
                    Most Popular
                  </Badge>
                )}

                <CardHeader className="pb-4">
                  <div className="space-y-1">
                    <CardTitle className="text-xl font-semibold">{plan.name}</CardTitle>
                    <CardDescription>
                      {plan.dailyCredits === -1
                        ? "Unlimited daily credits"
                        : `${plan.dailyCredits} credits per day`}
                    </CardDescription>
                  </div>

                  <div className="pt-4">
                    <div className="flex items-baseline">
                      <span className="text-4xl font-bold tracking-tight">${plan.price}</span>
                      {plan.price > 0 && <span className="text-muted-foreground ml-1">/month</span>}
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="flex-1 flex flex-col justify-between space-y-6">
                  <ul className="space-y-3">
                    {plan.features.map((feature, idx) => (
                      <li key={idx} className="flex items-start gap-3">
                        <Check className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                        <span className="text-sm text-muted-foreground">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <Button
                    className={`w-full mt-4 ${
                      plan.popular
                        ? "bg-foreground text-background hover:bg-foreground/90"
                        : ""
                    }`}
                    variant={plan.popular ? "default" : "outline"}
                    onClick={() => handleSubscribe(plan)}
                    disabled={loading === plan.variantId}
                  >
                    {loading === plan.variantId ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Creating checkout...
                      </>
                    ) : plan.price === 0 ? (
                      "Get Started"
                    ) : (
                      <>
                        Upgrade to {plan.name}
                        <ExternalLink className="h-4 w-4 ml-2" />
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      </div>
    )
  }

  return (
    <motion.div
      className="space-y-12"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      {/* Header */}
      <div className="text-center space-y-4">
        <h2 className="text-3xl font-semibold tracking-tight">Choose your plan</h2>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
          Start for free, upgrade when you need more power.
        </p>
        
        {/* Current Plan Info */}
        {userCredits && (
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <span>Currently on:</span>
            <Badge variant="secondary" className="bg-blue-500/10 text-blue-600 border-blue-500/20">
              {userCredits.activeSubscription 
                ? userCredits.activeSubscription.planName 
                : "Free Plan"}
            </Badge>
            <span>•</span>
            <span>{userCredits.credits} credits remaining</span>
          </div>
        )}
      </div>

      {/* Plans Grid */}
      <motion.div
        className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {updatedPlans.map((plan) => (
          <motion.div key={plan.variantId} variants={cardVariants} whileHover={{ y: -4 }}>
            <Card className={`relative h-full transition-all duration-200 flex flex-col ${
                plan.popular
                  ? "border-2 border-foreground shadow-lg"
                  : plan.current
                    ? "border-2 border-green-500"
                    : "border hover:border-muted-foreground/50"
              }`}>
              {/* Badges */}
              {plan.popular && !plan.current && (
                <Badge className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-foreground text-background px-3 py-1 text-xs font-medium">
                  Most Popular
                </Badge>
              )}
              {plan.current && (
                <Badge className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-green-500 text-white px-3 py-1 text-xs font-medium">
                  Current Plan
                </Badge>
              )}

              {/* Card Header */}
              <CardHeader className="pb-4">
                <div className="space-y-1">
                  <CardTitle className="text-xl font-semibold">{plan.name}</CardTitle>
                  <CardDescription>
                    {plan.dailyCredits === -1
                      ? "Unlimited daily credits"
                      : `${plan.dailyCredits} credits per day`}
                  </CardDescription>
                </div>

                <div className="pt-4">
                  <div className="flex items-baseline">
                    <span className="text-4xl font-bold tracking-tight">${plan.price}</span>
                    {plan.price > 0 && <span className="text-muted-foreground ml-1">/month</span>}
                  </div>
                </div>
              </CardHeader>

              {/* Card Content */}
              <CardContent className="flex-1 flex flex-col justify-between space-y-6">
                {/* Features List */}
                <ul className="space-y-3">
                  {plan.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <Check className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <span className="text-sm text-muted-foreground">{feature}</span>
                    </li>
                  ))}
                </ul>

                {/* Action Button */}
                <Button
                  className={`w-full mt-4 ${
                    plan.popular && !plan.current
                      ? "bg-foreground text-background hover:bg-foreground/90"
                      : plan.current
                        ? "bg-green-500 text-white hover:bg-green-600"
                        : ""
                  }`}
                  variant={plan.popular && !plan.current ? "default" : plan.current ? "default" : "outline"}
                  onClick={() => handleSubscribe(plan)}
                  disabled={loading === plan.variantId || plan.current}
                >
                  {loading === plan.variantId ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Creating checkout...
                    </>
                  ) : plan.current ? (
                    "Current Plan"
                  ) : plan.price === 0 ? (
                    "Get Started"
                  ) : (
                    <>
                      Upgrade to {plan.name}
                      <ExternalLink className="h-4 w-4 ml-2" />
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* Current Subscription Details */}
      {userCredits?.activeSubscription && (
        <motion.div
          className="max-w-2xl mx-auto"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="text-center">Your Current Subscription</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="text-center">
                  <p className="text-sm text-muted-foreground">Plan</p>
                  <p className="font-semibold">{userCredits.activeSubscription.planName}</p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-muted-foreground">Status</p>
                  <Badge
                    variant={userCredits.activeSubscription.status === "ACTIVE" ? "default" : "secondary"}
                    className={
                      userCredits.activeSubscription.status === "ACTIVE"
                        ? "bg-green-500/10 text-green-600 border-green-500/20"
                        : ""
                    }
                  >
                    {userCredits.activeSubscription.status}
                  </Badge>
                </div>
                <div className="text-center">
                  <p className="text-sm text-muted-foreground">Next Billing</p>
                  <p className="text-sm">
                    {userCredits.activeSubscription.cancelAtPeriodEnd
                      ? "Cancelled"
                      : new Date(userCredits.activeSubscription.currentPeriodEnd).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-muted-foreground">Available Credits</p>
                  <p className="font-semibold">{userCredits.credits}</p>
                </div>
              </div>
              
              {userCredits.activeSubscription.cancelAtPeriodEnd && (
                <Alert className="mt-4 border-yellow-500/50 bg-yellow-500/10">
                  <AlertTriangle className="h-4 w-4 text-yellow-500" />
                  <AlertDescription>
                    Your subscription will end on{" "}
                    {new Date(userCredits.activeSubscription.currentPeriodEnd).toLocaleDateString()}.
                    You can reactivate anytime before then.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Secure Checkout Notice */}
      <motion.div
        className="text-center p-6 bg-card/50 backdrop-blur border border-border/50 rounded-xl"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
      >
        <div className="flex items-center justify-center gap-2 mb-2">
          <ExternalLink className="h-4 w-4 text-primary" />
          <span className="font-medium">Secure Checkout</span>
        </div>
        <p className="text-sm text-muted-foreground">
          Clicking upgrade will create a secure checkout session and redirect you to complete your purchase safely.
        </p>
      </motion.div>

      {/* FAQ Section */}
      <motion.div
        className="mt-16 text-center space-y-8"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.5 }}
      >
        <h3 className="text-xl font-semibold">Frequently asked questions</h3>
        <div className="grid gap-6 md:grid-cols-2 max-w-4xl mx-auto text-left">
          <div className="space-y-3">
            <h4 className="font-medium">What happens to unused credits?</h4>
            <p className="text-sm text-muted-foreground">
              Credits reset daily at midnight. Unused credits don't roll over, ensuring you always have fresh credits
              each day.
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="font-medium">Can I cancel anytime?</h4>
            <p className="text-sm text-muted-foreground">
              Yes! You can cancel your subscription at any time. You'll continue to have access until the end of your
              billing period.
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="font-medium">Do you offer refunds?</h4>
            <p className="text-sm text-muted-foreground">
              We offer a 14-day money-back guarantee for all paid plans. Contact support if you're not satisfied.
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="font-medium">Can I change plans later?</h4>
            <p className="text-sm text-muted-foreground">
              You can upgrade or downgrade your plan at any time. Changes take effect immediately.
            </p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}