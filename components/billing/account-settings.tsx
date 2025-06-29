"use client"

import type { Session } from "next-auth"
import { useState } from "react"
import { motion } from "framer-motion"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useToast } from "@/hooks/use-toast"
import { useUserCredits, getPlanDisplayName, getDailyCreditLimit } from "@/contexts/user-credits-context"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Settings, Crown, AlertTriangle, Calendar, Shield, User, Loader2, Mail } from "lucide-react"

interface AccountSettingsClientProps {
  session: Session
}

export function AccountSettingsClient({ session }: AccountSettingsClientProps) {
  const { userCredits, loading, error, refetch } = useUserCredits()
  const [cancelling, setCancelling] = useState(false)
  const [showCancelDialog, setShowCancelDialog] = useState(false)
  const { toast } = useToast()

  const handleCancelSubscription = async () => {
    try {
      setCancelling(true)

      const response = await fetch("/api/subscription/cancel", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      })

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error("Please sign in to cancel your subscription")
        }
        if (response.status === 404) {
          throw new Error("No active subscription found to cancel")
        }
        throw new Error("Failed to cancel subscription")
      }

      const result = await response.json()

      if (!result.success) {
        throw new Error(result.error || "Failed to cancel subscription")
      }

      toast({
        title: "Subscription Cancelled",
        description:
          "Your subscription has been cancelled successfully. You'll continue to have access until the end of your billing period.",
      })

      // Refresh user data
      await refetch()
      setShowCancelDialog(false)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to cancel subscription"

      toast({
        title: "Cancellation Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setCancelling(false)
    }
  }

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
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

  const getPlanBadgeVariant = (planType: "FREE" | "PRO" | "ENTERPRISE") => {
    switch (planType) {
      case "FREE":
        return "secondary"
      case "PRO":
        return "default"
      case "ENTERPRISE":
        return "destructive"
      default:
        return "secondary"
    }
  }

  const getPlanBadgeClass = (planType: "FREE" | "PRO" | "ENTERPRISE") => {
    switch (planType) {
      case "FREE":
        return "bg-gray-500/10 text-gray-600 border-gray-500/20"
      case "PRO":
        return "bg-blue-500/10 text-blue-600 border-blue-500/20"
      case "ENTERPRISE":
        return "bg-purple-500/10 text-purple-600 border-purple-500/20"
      default:
        return "bg-gray-500/10 text-gray-600 border-gray-500/20"
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        {[...Array(3)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader>
              <div className="h-6 bg-muted rounded w-1/4"></div>
              <div className="h-4 bg-muted rounded w-1/2"></div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="h-4 bg-muted rounded w-3/4"></div>
                <div className="h-4 bg-muted rounded w-1/2"></div>
              </div>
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
          <Button variant="outline" size="sm" onClick={refetch}>
            Try Again
          </Button>
        </AlertDescription>
      </Alert>
    )
  }

  if (!userCredits) return null

  const dailyCreditLimit = getDailyCreditLimit(userCredits.planType)
  const planDisplayName = getPlanDisplayName(userCredits.planType)

  return (
    <motion.div
      className="space-y-8"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      {/* Account Overview */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Account Overview
            </CardTitle>
            <CardDescription>Your account information and current plan details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Account Status</p>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="secondary" className="bg-green-500/10 text-green-600 border-green-500/20">
                    <Shield className="h-3 w-3 mr-1" />
                    Active
                  </Badge>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Email</p>
                <div className="flex items-center gap-2 mt-1">
                  <Mail className="h-3 w-3 text-muted-foreground" />
                  <p className="text-sm font-medium truncate">{session.user?.email}</p>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Display Name</p>
                <p className="text-sm mt-1 font-medium">{session.user?.name || "Not set"}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Current Plan</p>
                <div className="flex items-center gap-2 mt-1">
                  <Badge className={getPlanBadgeClass(userCredits.planType)}>
                    {userCredits.planType === "ENTERPRISE" && <Crown className="h-3 w-3 mr-1" />}
                    {userCredits.planType === "PRO" && <Crown className="h-3 w-3 mr-1" />}
                    {planDisplayName}
                  </Badge>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Daily Credits</p>
                <p className="text-sm mt-1">{dailyCreditLimit} credits</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Available Credits</p>
                <p className="text-sm mt-1 font-medium">{userCredits.credits}</p>
              </div>
            </div>

            {/* Subscription End Date for non-free plans */}
            {userCredits.planType !== "FREE" && userCredits.subscriptionEndsAt && (
              <div className="p-4 bg-muted/50 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Plan Access</p>
                    <p className="text-sm text-muted-foreground">
                      Your {planDisplayName} access ends on {formatDate(userCredits.subscriptionEndsAt)}
                    </p>
                  </div>
                  <Calendar className="h-5 w-5 text-muted-foreground" />
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Current Subscription */}
      {userCredits.activeSubscription && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Crown className="h-5 w-5 text-yellow-500" />
                Active Subscription
              </CardTitle>
              <CardDescription>Manage your active subscription and billing preferences</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Plan</p>
                  <p className="text-lg font-semibold mt-1">{userCredits.activeSubscription.planName}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Price</p>
                  <p className="text-lg font-semibold mt-1">
                    {formatCurrency(userCredits.activeSubscription.price, userCredits.activeSubscription.currency)}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Status</p>
                  <Badge
                    variant={userCredits.activeSubscription.status === "ACTIVE" ? "default" : "secondary"}
                    className={
                      userCredits.activeSubscription.status === "ACTIVE"
                        ? "bg-green-500/10 text-green-600 border-green-500/20 mt-1"
                        : "mt-1"
                    }
                  >
                    {userCredits.activeSubscription.status}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Next Billing</p>
                  <p className="text-sm mt-1">
                    {userCredits.activeSubscription.cancelAtPeriodEnd
                      ? "Cancelled"
                      : formatDate(userCredits.activeSubscription.currentPeriodEnd)}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                <div>
                  <p className="font-medium">Billing Period</p>
                  <p className="text-sm text-muted-foreground">
                    {formatDate(userCredits.activeSubscription.currentPeriodStart)} -{" "}
                    {formatDate(userCredits.activeSubscription.currentPeriodEnd)}
                  </p>
                </div>
                <Calendar className="h-5 w-5 text-muted-foreground" />
              </div>

              {userCredits.activeSubscription.cancelAtPeriodEnd && (
                <Alert className="border-yellow-500/50 bg-yellow-500/10">
                  <AlertTriangle className="h-4 w-4 text-yellow-500" />
                  <AlertDescription>
                    Your subscription is set to cancel on {formatDate(userCredits.activeSubscription.currentPeriodEnd)}.
                    You'll continue to have access until then.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* No Subscription Message */}
      {!userCredits.activeSubscription && userCredits.planType === "FREE" && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Crown className="h-5 w-5 text-muted-foreground" />
                No Active Subscription
              </CardTitle>
              <CardDescription>You're currently on the free plan</CardDescription>
            </CardHeader>
            <CardContent className="text-center py-8">
              <Crown className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <p className="text-muted-foreground mb-4">
                You don't have an active subscription. Upgrade to Pro or Enterprise for more features and daily credits.
              </p>
              <Button asChild>
                <a href="/profile/plans">View Plans</a>
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Subscription Management */}
      {userCredits.activeSubscription &&
        userCredits.activeSubscription.status === "ACTIVE" &&
        !userCredits.activeSubscription.cancelAtPeriodEnd && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Subscription Management
                </CardTitle>
                <CardDescription>Cancel your subscription</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="p-4 border border-yellow-500/20 rounded-lg bg-yellow-500/5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Cancel Subscription</p>
                      <p className="text-sm text-muted-foreground">
                        Cancel your subscription and return to the free plan
                      </p>
                    </div>
                    <Dialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
                      <DialogTrigger asChild>
                        <Button variant="destructive">
                          <AlertTriangle className="h-4 w-4 mr-2" />
                          Cancel
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Cancel Subscription</DialogTitle>
                          <DialogDescription>
                            Are you sure you want to cancel your subscription? You'll continue to have access until the
                            end of your current billing period (
                            {formatDate(userCredits.activeSubscription.currentPeriodEnd)}).
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          <Alert>
                            <AlertTriangle className="h-4 w-4" />
                            <AlertDescription>
                              <strong>What happens when you cancel:</strong>
                              <ul className="mt-2 space-y-1 text-sm">
                                <li>
                                  • Your subscription will end on{" "}
                                  {formatDate(userCredits.activeSubscription.currentPeriodEnd)}
                                </li>
                                <li>• You'll keep {planDisplayName} features until then</li>
                                <li>• After that, you'll return to the Free plan (3 daily credits)</li>
                                <li>• You can resubscribe anytime</li>
                              </ul>
                            </AlertDescription>
                          </Alert>
                        </div>
                        <DialogFooter>
                          <Button variant="outline" onClick={() => setShowCancelDialog(false)}>
                            Keep Subscription
                          </Button>
                          <Button variant="destructive" onClick={handleCancelSubscription} disabled={cancelling}>
                            {cancelling ? (
                              <>
                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                Cancelling...
                              </>
                            ) : (
                              "Cancel Subscription"
                            )}
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

      {/* Danger Zone */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
      >
        <Card className="border-red-500/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="h-5 w-5" />
              Danger Zone
            </CardTitle>
            <CardDescription>Irreversible actions that will permanently affect your account</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="p-4 border border-red-500/20 rounded-lg bg-red-500/5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-red-600">Delete Account</p>
                    <p className="text-sm text-muted-foreground">
                      Permanently delete your account and all associated data
                    </p>
                  </div>
                  <Button variant="destructive" size="sm">
                    Delete Account
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  )
}