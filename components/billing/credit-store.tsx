"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { Zap, Star, Gift, ArrowRight, Check, Loader2 } from "lucide-react"

interface CreditPack {
  variantId: string
  credits: number
  price: number
  popular?: boolean
  bonus?: number
  originalPrice?: number
  savings?: string
}

const creditPacks: CreditPack[] = [
  {
    variantId: process.env.NEXT_PUBLIC_LEMONSQUEEZY_CREDITS_50_VARIANT_ID || "credits-50",
    credits: 50,
    price: 9.99,
  },
  {
    variantId: process.env.NEXT_PUBLIC_LEMONSQUEEZY_CREDITS_100_VARIANT_ID || "credits-100",
    credits: 100,
    price: 18.99,
    originalPrice: 19.98,
    popular: true,
    savings: "Save 5%",
  },
  {
    variantId: process.env.NEXT_PUBLIC_LEMONSQUEEZY_CREDITS_250_VARIANT_ID || "credits-250",
    credits: 250,
    price: 44.99,
    originalPrice: 49.98,
    bonus: 25,
    savings: "Save 10%",
  },
]

export function CreditStore() {
  const [loading, setLoading] = useState<string | null>(null)
  const { toast } = useToast()

  const handlePurchase = async (pack: CreditPack) => {
    try {
      setLoading(pack.variantId)

      const response = await fetch("/api/checkout/credits", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          variantId: pack.variantId,
          credits: pack.credits + (pack.bonus || 0),
        }),
      })

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error("Please sign in to purchase credits")
        }
        if (response.status === 400) {
          const errorData = await response.json()
          throw new Error(errorData.error || "Invalid purchase request")
        }
        throw new Error("Failed to create credit pack checkout")
      }

      const result = await response.json()

      if (!result.success) {
        throw new Error(result.error || "Failed to create checkout session")
      }

      // Redirect to LemonSqueezy checkout
      window.location.href = result.checkoutUrl
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred"

      toast({
        title: "Purchase Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setLoading(null)
    }
  }

  const getPricePerCredit = (pack: CreditPack) => {
    const totalCredits = pack.credits + (pack.bonus || 0)
    return (pack.price / totalCredits).toFixed(3)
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
        <h2 className="text-3xl font-semibold tracking-tight">Buy additional credits</h2>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
          Need more credits? Purchase credit packs that never expire. Perfect for heavy usage periods.
        </p>
      </div>

      {/* Credit Packs Grid */}
      <motion.div
        className="grid gap-8 md:grid-cols-3 max-w-4xl mx-auto"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {creditPacks.map((pack, index) => (
          <motion.div key={pack.variantId} variants={cardVariants} whileHover={{ y: -4 }}>
            <Card
              className={`relative h-full flex flex-col transition-all duration-200 ${
                pack.popular ? "border-2 border-foreground shadow-lg" : "border hover:border-muted-foreground/50"
              }`}
            >
              {pack.popular && (
                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                  <Badge className="bg-foreground text-background px-3 py-1 text-xs font-medium">Best Value</Badge>
                </div>
              )}

              {pack.bonus && (
                <div className="absolute -top-3 right-4">
                  <Badge variant="secondary" className="bg-green-50 text-green-700 border-green-200 px-2 py-1 text-xs">
                    +{pack.bonus} Bonus
                  </Badge>
                </div>
              )}

              <CardHeader className="pb-6">
                <div className="space-y-1">
                  <CardTitle className="text-xl font-semibold">
                    {pack.credits} Credits
                    {pack.bonus && <span className="text-green-600"> +{pack.bonus}</span>}
                  </CardTitle>
                  <CardDescription>${getPricePerCredit(pack)} per credit</CardDescription>
                </div>

                <div className="pt-4">
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-bold tracking-tight">${pack.price}</span>
                    {pack.originalPrice && (
                      <span className="text-lg text-muted-foreground line-through">${pack.originalPrice}</span>
                    )}
                  </div>
                  {pack.savings && <p className="text-sm text-green-600 font-medium mt-1">{pack.savings}</p>}
                </div>
              </CardHeader>

              <CardContent className="flex flex-col flex-grow">
                <div className="space-y-3 flex-grow">
                  <div className="flex items-center gap-2 text-sm">
                    <Check className="h-4 w-4 text-green-500" />
                    <span className="text-muted-foreground">{pack.credits + (pack.bonus || 0)} total credits</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Check className="h-4 w-4 text-green-500" />
                    <span className="text-muted-foreground">Credits never expire</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Check className="h-4 w-4 text-green-500" />
                    <span className="text-muted-foreground">Instant activation</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Check className="h-4 w-4 text-green-500" />
                    <span className="text-muted-foreground">Use anytime</span>
                  </div>
                </div>

                <div className="mt-6">
                  <Button
                    className={`w-full ${pack.popular ? "bg-foreground text-background hover:bg-foreground/90" : ""}`}
                    variant={pack.popular ? "default" : "outline"}
                    onClick={() => handlePurchase(pack)}
                    disabled={loading === pack.variantId}
                  >
                    {loading === pack.variantId ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Creating checkout...
                      </>
                    ) : (
                      <>
                        Purchase Credits
                        <ArrowRight className="h-4 w-4 ml-2" />
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* Benefits Section */}
      <motion.div
        className="grid gap-8 md:grid-cols-3 max-w-4xl mx-auto"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
      >
        <div className="text-center space-y-3">
          <div className="w-12 h-12 bg-blue-50 rounded-full flex items-center justify-center mx-auto">
            <Zap className="h-6 w-6 text-blue-600" />
          </div>
          <h3 className="font-medium">Instant Activation</h3>
          <p className="text-sm text-muted-foreground">
            Credits are added to your account immediately after purchase. Start using them right away.
          </p>
        </div>

        <div className="text-center space-y-3">
          <div className="w-12 h-12 bg-green-50 rounded-full flex items-center justify-center mx-auto">
            <Gift className="h-6 w-6 text-green-600" />
          </div>
          <h3 className="font-medium">Never Expire</h3>
          <p className="text-sm text-muted-foreground">
            Unlike daily credits, purchased credits never expire. Use them whenever you need them.
          </p>
        </div>

        <div className="text-center space-y-3">
          <div className="w-12 h-12 bg-yellow-50 rounded-full flex items-center justify-center mx-auto">
            <Star className="h-6 w-6 text-yellow-600" />
          </div>
          <h3 className="font-medium">Best Value</h3>
          <p className="text-sm text-muted-foreground">
            Larger packs offer better value per credit and include bonus credits for even more savings.
          </p>
        </div>
      </motion.div>
    </motion.div>
  )
}