"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { Check, ExternalLink } from "lucide-react"

interface SubscriptionPlan {
  variantId: string
  name: string
  price: number
  interval: "month" | "year"
  features: string[]
  dailyCredits: number
  popular?: boolean
  current?: boolean
  checkoutUrl?: string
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
    current: true,
  },
  {
    variantId: "4a0c5fc3-5818-43b2-8cd7-baf8195cd9ff",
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
    checkoutUrl:
      "https://email-craft-hawiyat.lemonsqueezy.com/checkout/buy/4a0c5fc3-5818-43b2-8cd7-baf8195cd9ff",
  },
  {
    variantId: "9caf7213-1e8c-4ef0-913f-8a01004ffdfa",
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
    checkoutUrl:
      "https://email-craft-hawiyat.lemonsqueezy.com/checkout/buy/9caf7213-1e8c-4ef0-913f-8a01004ffdfa",
  },
]

export function SubscriptionPlans() {
  const [loading, setLoading] = useState<string | null>(null)
  const { toast } = useToast()

  const handleSubscribe = async (plan: SubscriptionPlan) => {
    if (plan.variantId === "free") return

    if (!plan.checkoutUrl) {
      toast({
        title: "Error",
        description: "Checkout URL not available for this plan",
        variant: "destructive",
      })
      return
    }

    try {
      setLoading(plan.variantId)
      await new Promise((resolve) => setTimeout(resolve, 500))
      window.open(plan.checkoutUrl, "_blank")
      toast({
        title: "Redirecting to Checkout",
        description: `Opening ${plan.name} plan checkout in a new tab...`,
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to open checkout page",
        variant: "destructive",
      })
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
      </div>

      {/* Plans Grid */}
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
                  : plan.current
                    ? "border-2 border-green-500"
                    : "border hover:border-muted-foreground/50"
              }`}>
              {/* Badges */}
              {plan.popular && (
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
                    plan.popular
                      ? "bg-foreground text-background hover:bg-foreground/90"
                      : plan.current
                        ? "bg-green-500 text-white hover:bg-green-600"
                        : ""
                  }`}
                  variant={plan.popular ? "default" : plan.current ? "default" : "outline"}
                  onClick={() => handleSubscribe(plan)}
                  disabled={loading === plan.variantId || plan.current}
                >
                  {loading === plan.variantId ? (
                    <>
                      <ExternalLink className="h-4 w-4 mr-2 animate-pulse" />
                      Opening checkout...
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

      {/* Secure Checkout Notice */}
      <motion.div
        className="text-center p-6 bg-card/50 backdrop-blur border border-border/50 rounded-xl"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
      >
        <div className="flex items-center justify-center gap-2 mb-2">
          <ExternalLink className="h-4 w-4 text-primary" />
          <span className="font-medium">Secure Checkout</span>
        </div>
        <p className="text-sm text-muted-foreground">
          Clicking upgrade will open a secure LemonSqueezy checkout page in a new tab where you can complete your
          purchase.
        </p>
      </motion.div>

      {/* FAQ Section */}
      <motion.div
        className="mt-16 text-center space-y-8"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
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