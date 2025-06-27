"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useUserCredits } from "@/contexts/user-credits-context"
import { Zap, Crown, Clock, AlertTriangle, RefreshCw } from "lucide-react"

export function CreditsOverview() {
  const { userCredits, loading, error, refetch } = useUserCredits()
  const [refreshing, setRefreshing] = useState(false)

  const handleRefresh = async () => {
    setRefreshing(true)
    await refetch()
    setRefreshing(false)
  }

  const getDailyCredits = () => (userCredits?.isPro ? 10 : 3)

  const getCreditsProgress = () => {
    if (!userCredits) return 0
    const dailyLimit = getDailyCredits()
    return Math.min((userCredits.credits / dailyLimit) * 100, 100)
  }

  const getTimeUntilRefill = () => {
    const now = new Date()
    const tomorrow = new Date(now)
    tomorrow.setDate(tomorrow.getDate() + 1)
    tomorrow.setHours(0, 0, 0, 0)

    const diff = tomorrow.getTime() - now.getTime()
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))

    return `${hours}h ${minutes}m`
  }

  if (loading) {
    return (
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {[...Array(3)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader>
              <div className="h-4 bg-muted rounded w-3/4"></div>
              <div className="h-3 bg-muted rounded w-1/2"></div>
            </CardHeader>
            <CardContent>
              <div className="h-8 bg-muted rounded w-1/3"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  if (error && !userCredits) {
    return (
      <Alert variant="destructive">
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription className="flex items-center justify-between">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={handleRefresh}>
            Try Again
          </Button>
        </AlertDescription>
      </Alert>
    )
  }

  if (!userCredits) return null

  return (
    <motion.div
      className="space-y-8"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      {/* Header with Refresh Button */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Credits Overview</h2>
          <p className="text-muted-foreground">Monitor your credit usage and subscription status</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center gap-2 bg-transparent"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* Credits Status Cards */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Current Credits */}
        <motion.div whileHover={{ scale: 1.02, y: -5 }} transition={{ type: "spring", stiffness: 300 }}>
          <Card className="bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300 hover:shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Available Credits</CardTitle>
              <div className="w-8 h-8 bg-gradient-to-br from-primary to-primary/80 rounded-lg flex items-center justify-center">
                <Zap className="h-4 w-4 text-primary-foreground" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold bg-gradient-to-r from-primary to-blue-500 bg-clip-text text-transparent">
                {userCredits.credits}
              </div>
              <p className="text-xs text-muted-foreground">Daily limit: {getDailyCredits()} credits</p>
              <Progress value={getCreditsProgress()} className="mt-3" />
            </CardContent>
          </Card>
        </motion.div>

        {/* Subscription Status */}
        <motion.div whileHover={{ scale: 1.02, y: -5 }} transition={{ type: "spring", stiffness: 300 }}>
          <Card className="bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300 hover:shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Plan Status</CardTitle>
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                  userCredits.isPro
                    ? "bg-gradient-to-br from-yellow-500 to-yellow-600"
                    : "bg-gradient-to-br from-muted to-muted/80"
                }`}
              >
                <Crown className={`h-4 w-4 ${userCredits.isPro ? "text-white" : "text-muted-foreground"}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <div className="text-3xl font-bold">{userCredits.isPro ? "Pro" : "Free"}</div>
                {userCredits.isPro && (
                  <Badge variant="secondary" className="bg-yellow-500/10 text-yellow-600 border-yellow-500/20">
                    <Crown className="h-3 w-3 mr-1" />
                    Active
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">{getDailyCredits()} credits daily</p>
            </CardContent>
          </Card>
        </motion.div>

        {/* Next Refill */}
        <motion.div whileHover={{ scale: 1.02, y: -5 }} transition={{ type: "spring", stiffness: 300 }}>
          <Card className="bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300 hover:shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Next Refill</CardTitle>
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                <Clock className="h-4 w-4 text-white" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold bg-gradient-to-r from-blue-500 to-purple-500 bg-clip-text text-transparent">
                {getTimeUntilRefill()}
              </div>
              <p className="text-xs text-muted-foreground">Credits refill daily at midnight</p>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Low Credits Warning */}
      {userCredits.credits <= 1 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
        >
          <Alert className="border-yellow-500/30 bg-yellow-500/10 backdrop-blur">
            <AlertTriangle className="h-4 w-4 text-yellow-500" />
            <AlertDescription className="flex items-center justify-between">
              <span>You're running low on credits! Consider upgrading to Pro for more daily credits.</span>
              <Button
                size="sm"
                className="ml-4 bg-gradient-to-r from-primary to-blue-600 hover:from-primary/90 hover:to-blue-600/90"
                asChild
              >
                <a href="/profile/plans">Upgrade Now</a>
              </Button>
            </AlertDescription>
          </Alert>
        </motion.div>
      )}

      {/* Subscription Details */}
      {userCredits.activeSubscription && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <Card className="bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Crown className="h-5 w-5 text-yellow-500" />
                Active Subscription
              </CardTitle>
              <CardDescription>Your current subscription details and billing information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <p className="text-sm font-medium">Plan</p>
                  <p className="text-2xl font-bold">{userCredits.activeSubscription.planName}</p>
                </div>
                <div>
                  <p className="text-sm font-medium">Price</p>
                  <p className="text-2xl font-bold">
                    ${(userCredits.activeSubscription.price / 100).toFixed(2)}/{userCredits.activeSubscription.currency}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium">Status</p>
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
                <div>
                  <p className="text-sm font-medium">Next Billing</p>
                  <p className="text-sm text-muted-foreground">
                    {userCredits.activeSubscription.cancelAtPeriodEnd
                      ? "Cancelled"
                      : new Date(userCredits.activeSubscription.currentPeriodEnd).toLocaleDateString()}
                  </p>
                </div>
              </div>

              {userCredits.activeSubscription.cancelAtPeriodEnd && (
                <Alert className="border-yellow-500/50 bg-yellow-500/10">
                  <AlertTriangle className="h-4 w-4 text-yellow-500" />
                  <AlertDescription>
                    Your subscription will end on{" "}
                    {new Date(userCredits.activeSubscription.currentPeriodEnd).toLocaleDateString()}. You'll continue to
                    have access until then.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Usage Tips */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
      >
        <Card className="bg-card/50 backdrop-blur border border-border/50">
          <CardHeader>
            <CardTitle>Credit Usage Tips</CardTitle>
            <CardDescription>Make the most of your credits</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <h4 className="font-medium">Daily Refill</h4>
                <p className="text-sm text-muted-foreground">
                  Your credits refill every day at midnight.{" "}
                  {userCredits.isPro ? "Pro users get 10" : "Free users get 3"} credits daily.
                </p>
              </div>
              <div className="space-y-2">
                <h4 className="font-medium">Credit Packs</h4>
                <p className="text-sm text-muted-foreground">
                  Need more credits? Purchase credit packs that never expire for heavy usage periods.
                </p>
              </div>
              <div className="space-y-2">
                <h4 className="font-medium">Upgrade Benefits</h4>
                <p className="text-sm text-muted-foreground">
                  Pro users get {userCredits.isPro ? "10" : "7 more"} daily credits plus priority support and advanced
                  features.
                </p>
              </div>
              <div className="space-y-2">
                <h4 className="font-medium">Usage Tracking</h4>
                <p className="text-sm text-muted-foreground">
                  Monitor your credit usage in your billing history to optimize your plan choice.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  )
}
