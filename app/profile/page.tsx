"use client"

import { motion } from "framer-motion"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useUserCredits, getDailyCreditLimit, getPlanDisplayName } from "@/contexts/user-credits-context"
import Link from "next/link"
import {
  Zap,
  Crown,
  TrendingUp,
  Calendar,
  CreditCard,
  ArrowRight,
  Sparkles,
  Clock,
  DollarSign,
  AlertTriangle,
  RefreshCw,
  Building,
} from "lucide-react"

export default function ProfilePage() {
  const { userCredits, loading, error, refetch } = useUserCredits()

  const getDailyCredits = () => {
    if (!userCredits) return 3
    return getDailyCreditLimit(userCredits.planType)
  }

  const getCreditsProgress = () => {
    if (!userCredits) return 0
    const dailyLimit = getDailyCredits()
    return Math.min((userCredits.credits / dailyLimit) * 100, 100)
  }

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    })
  }

  const formatCurrency = (amount: number, currency = "USD") => {
    const dollarAmount = amount > 100 ? amount / 100 : amount
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
    }).format(dollarAmount)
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

  const getPlanIcon = () => {
    if (!userCredits) return Crown
    switch (userCredits.planType) {
      case "ENTERPRISE":
        return Building
      case "PRO":
        return Crown
      default:
        return Crown
    }
  }

  const getPlanColor = () => {
    if (!userCredits) return "bg-gray-500/10 text-gray-600 border-gray-500/20"
    switch (userCredits.planType) {
      case "ENTERPRISE":
        return "bg-purple-500/10 text-purple-600 border-purple-500/20"
      case "PRO":
        return "bg-blue-500/10 text-blue-600 border-blue-500/20"
      default:
        return "bg-gray-500/10 text-gray-600 border-gray-500/20"
    }
  }

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.1,
      },
    },
  }

  const itemVariants = {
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

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div className="mb-8">
            <div className="h-12 bg-muted rounded w-1/2 mb-4 animate-pulse"></div>
            <div className="h-6 bg-muted rounded w-3/4 animate-pulse"></div>
          </div>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-4 bg-muted rounded w-3/4"></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-muted rounded w-1/2"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  if (error && !userCredits) {
    return (
      <Alert variant="destructive">
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription className="flex items-center justify-between">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={refetch}>
            Try Again
          </Button>
        </AlertDescription>
      </Alert>
    )
  }

  if (!userCredits) return null

  const PlanIcon = getPlanIcon()

  return (
    <motion.div className="space-y-8" variants={containerVariants} initial="hidden" animate="visible">
      {/* Welcome Section */}
      <motion.div variants={itemVariants}>
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">
              <span className="bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
                Welcome back!
              </span>
            </h1>
            <p className="text-lg text-muted-foreground">Here's an overview of your account and recent activity.</p>
          </div>
          <Button variant="outline" size="sm" onClick={refetch} className="flex items-center gap-2 bg-transparent">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </div>
      </motion.div>

      {/* Quick Stats Grid */}
      <motion.div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4" variants={itemVariants}>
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
            <p className="text-xs text-muted-foreground">+{getDailyCredits()} daily refill</p>
            <Progress value={getCreditsProgress()} className="mt-3" />
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300 hover:shadow-lg">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Current Plan</CardTitle>
            <div className="w-8 h-8 bg-gradient-to-br from-primary to-primary/80 rounded-lg flex items-center justify-center">
              <PlanIcon className="h-4 w-4 text-primary-foreground" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{getPlanDisplayName(userCredits.planType)}</div>
            <p className="text-xs text-muted-foreground">
              {userCredits.activeSubscription
                ? formatCurrency(userCredits.activeSubscription.price, userCredits.activeSubscription.currency) +
                  "/month"
                : "Free plan"}
            </p>
            <Badge
              variant="secondary"
              className={`mt-2 ${getPlanColor()}`}
            >
              {userCredits.activeSubscription?.status || "Active"}
            </Badge>
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300 hover:shadow-lg">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Next Refill</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold bg-gradient-to-r from-blue-500 to-purple-500 bg-clip-text text-transparent">
              {getTimeUntilRefill()}
            </div>
            <p className="text-xs text-muted-foreground">Credits refill daily</p>
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300 hover:shadow-lg">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Next Billing</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {userCredits.activeSubscription && !userCredits.activeSubscription.cancelAtPeriodEnd
                ? formatDate(userCredits.activeSubscription.currentPeriodEnd)
                : userCredits.activeSubscription?.cancelAtPeriodEnd
                  ? "Cancelled"
                  : "-"}
            </div>
            <p className="text-xs text-muted-foreground">
              {userCredits.activeSubscription && !userCredits.activeSubscription.cancelAtPeriodEnd
                ? new Date(userCredits.activeSubscription.currentPeriodEnd).getFullYear()
                : userCredits.activeSubscription?.cancelAtPeriodEnd
                  ? "Subscription ending"
                  : "No subscription"}
            </p>
          </CardContent>
        </Card>
      </motion.div>

      {/* Low Credits Warning */}
      {userCredits.credits <= 1 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
          variants={itemVariants}
        >
          <Alert className="border-yellow-500/30 bg-yellow-500/10 backdrop-blur">
            <AlertTriangle className="h-4 w-4 text-yellow-500" />
            <AlertDescription className="flex items-center justify-between">
              <span>
                You're running low on credits! 
                {userCredits.planType === "FREE" 
                  ? " Consider upgrading to Pro or Enterprise for more daily credits."
                  : " Your daily credits will refresh soon."
                }
              </span>
              {userCredits.planType === "FREE" && (
                <Button
                  size="sm"
                  className="ml-4 bg-gradient-to-r from-primary to-blue-600 hover:from-primary/90 hover:to-blue-600/90"
                  asChild
                >
                  <Link href="/profile/plans">Upgrade Now</Link>
                </Button>
              )}
            </AlertDescription>
          </Alert>
        </motion.div>
      )}

      {/* Quick Actions */}
      <motion.div variants={itemVariants}>
        <Card className="bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300 hover:shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" />
              Quick Actions
            </CardTitle>
            <CardDescription>Common tasks and shortcuts</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <Link href="/profile/store">
                <motion.div
                  className="p-4 border border-border/50 rounded-lg hover:border-blue-500/30 transition-all duration-200 cursor-pointer group"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-500/10 rounded-lg flex items-center justify-center group-hover:bg-blue-500/20 transition-colors">
                      <CreditCard className="h-5 w-5 text-blue-500" />
                    </div>
                    <div>
                      <p className="font-medium">Buy Credits</p>
                      <p className="text-sm text-muted-foreground">Get more credits</p>
                    </div>
                  </div>
                </motion.div>
              </Link>

              <Link href="/profile/plans">
                <motion.div
                  className="p-4 border border-border/50 rounded-lg hover:border-blue-500/30 transition-all duration-200 cursor-pointer group"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-500/10 rounded-lg flex items-center justify-center group-hover:bg-blue-500/20 transition-colors">
                      <PlanIcon className="h-5 w-5 text-blue-500" />
                    </div>
                    <div>
                      <p className="font-medium">
                        {userCredits.planType !== "FREE" ? "Manage Plan" : "Upgrade Plan"}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {userCredits.planType !== "FREE" ? "View subscription" : "View all plans"}
                      </p>
                    </div>
                  </div>
                </motion.div>
              </Link>

              <Link href="/profile/history">
                <motion.div
                  className="p-4 border border-border/50 rounded-lg hover:border-blue-500/30 transition-all duration-200 cursor-pointer group"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-500/10 rounded-lg flex items-center justify-center group-hover:bg-blue-500/20 transition-colors">
                      <DollarSign className="h-5 w-5 text-blue-500" />
                    </div>
                    <div>
                      <p className="font-medium">View History</p>
                      <p className="text-sm text-muted-foreground">Billing history</p>
                    </div>
                  </div>
                </motion.div>
              </Link>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Recent Activity */}
      <motion.div variants={itemVariants}>
        <Card className="bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300 hover:shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Recent Activity
            </CardTitle>
            <CardDescription>Your latest account activity</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                <div className="w-8 h-8 bg-green-500/10 rounded-full flex items-center justify-center">
                  <Zap className="h-4 w-4 text-green-500" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">Credits available</p>
                  <p className="text-xs text-muted-foreground">{userCredits.credits} credits ready to use</p>
                </div>
              </div>

              {userCredits.activeSubscription && (
                <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                  <div className="w-8 h-8 bg-purple-500/10 rounded-full flex items-center justify-center">
                    <PlanIcon className="h-4 w-4 text-purple-500" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">
                      {userCredits.activeSubscription.cancelAtPeriodEnd ? "Subscription ending" : "Subscription active"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {userCredits.activeSubscription.planName} •
                      {userCredits.activeSubscription.cancelAtPeriodEnd
                        ? ` Ends ${formatDate(userCredits.activeSubscription.currentPeriodEnd)}`
                        : ` Next billing ${formatDate(userCredits.activeSubscription.currentPeriodEnd)}`}
                    </p>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
                <div className="w-8 h-8 bg-blue-500/10 rounded-full flex items-center justify-center">
                  <CreditCard className="h-4 w-4 text-blue-500" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">Account active</p>
                  <p className="text-xs text-muted-foreground">
                    {getPlanDisplayName(userCredits.planType)} • {getDailyCredits()} daily credits
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 text-center">
              <Link href="/profile/history">
                <Button variant="outline" className="bg-transparent">
                  View All Activity
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Usage Analytics */}
      <motion.div variants={itemVariants}>
        <Card className="bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300 hover:shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Daily Usage
            </CardTitle>
            <CardDescription>Your credit usage for today</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="text-center p-4 rounded-lg bg-muted/50">
                <div className="text-2xl font-bold text-blue-500">{userCredits.credits}</div>
                <p className="text-sm text-muted-foreground">Credits Available</p>
              </div>
              <div className="text-center p-4 rounded-lg bg-muted/50">
                <div className="text-2xl font-bold text-green-600">{getDailyCredits() - userCredits.credits}</div>
                <p className="text-sm text-muted-foreground">Credits Used Today</p>
              </div>
              <div className="text-center p-4 rounded-lg bg-muted/50">
                <div className="text-2xl font-bold text-blue-600">{getDailyCredits()}</div>
                <p className="text-sm text-muted-foreground">Daily Limit</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  )
}