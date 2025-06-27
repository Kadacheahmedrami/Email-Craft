"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useToast } from "@/hooks/use-toast"
import { Download, CreditCard, Crown, Package, AlertTriangle, DollarSign, RefreshCw } from "lucide-react"

interface Subscription {
  id: string
  status: "ACTIVE" | "CANCELLED" | "EXPIRED"
  planName: string
  price: number
  currency: string
  currentPeriodStart: Date
  currentPeriodEnd: Date
  cancelAtPeriodEnd: boolean
  createdAt: Date
}

interface Purchase {
  id: string
  type: "CREDIT_PACK"
  productName: string
  creditsGranted: number
  price: number
  currency: string
  status: string
  completedAt: Date | null
  createdAt: Date
}

interface BillingHistoryData {
  subscriptions: Subscription[]
  purchases: Purchase[]
}

export function BillingHistory() {
  const [billingData, setBillingData] = useState<BillingHistoryData>({
    subscriptions: [],
    purchases: [],
  })
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    fetchBillingHistory()
  }, [])

  const fetchBillingHistory = async (showRefreshToast = false) => {
    try {
      if (showRefreshToast) {
        setRefreshing(true)
      } else {
        setLoading(true)
      }
      setError(null)

      const response = await fetch("/api/billing/history", {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      })

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error("Please sign in to view your billing history")
        }
        throw new Error("Failed to fetch billing history")
      }

      const result = await response.json()

      if (!result.success) {
        throw new Error(result.error || "Failed to fetch billing history")
      }

      setBillingData({
        subscriptions: result.data.subscriptions || [],
        purchases: result.data.purchases || [],
      })

      if (showRefreshToast) {
        toast({
          title: "History refreshed",
          description: "Your billing history has been updated.",
        })
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "An unexpected error occurred"
      setError(errorMessage)

      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })

      // Set empty arrays on error to prevent undefined issues
      setBillingData({
        subscriptions: [],
        purchases: [],
      })
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  const handleRefresh = () => {
    fetchBillingHistory(true)
  }

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      ACTIVE: { variant: "default" as const, className: "bg-green-500/10 text-green-600 border-green-500/20" },
      CANCELLED: { variant: "secondary" as const, className: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20" },
      EXPIRED: { variant: "secondary" as const, className: "bg-red-500/10 text-red-600 border-red-500/20" },
      COMPLETED: { variant: "default" as const, className: "bg-green-500/10 text-green-600 border-green-500/20" },
      PENDING: { variant: "secondary" as const, className: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20" },
      FAILED: { variant: "secondary" as const, className: "bg-red-500/10 text-red-600 border-red-500/20" },
      PAID: { variant: "default" as const, className: "bg-green-500/10 text-green-600 border-green-500/20" },
    }

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig["PENDING"]

    return (
      <Badge variant={config.variant} className={config.className}>
        {status}
      </Badge>
    )
  }

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  const formatCurrency = (amount: number, currency = "USD") => {
    // Convert from cents to dollars if needed
    const dollarAmount = amount > 100 ? amount / 100 : amount
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
    }).format(dollarAmount)
  }

  const getTotalSpent = () => {
    const subscriptionTotal = billingData.subscriptions
      .filter((sub) => sub.status !== "CANCELLED")
      .reduce((sum, sub) => sum + (sub.price > 100 ? sub.price / 100 : sub.price), 0)

    const purchaseTotal = billingData.purchases
      .filter((purchase) => purchase.status === "COMPLETED" || purchase.status === "PAID")
      .reduce((sum, purchase) => sum + (purchase.price > 100 ? purchase.price / 100 : purchase.price), 0)

    return subscriptionTotal + purchaseTotal
  }

  const getActiveSubscriptions = () => {
    return billingData.subscriptions.filter((sub) => sub.status === "ACTIVE").length
  }

  const getCompletedPurchases = () => {
    return billingData.purchases.filter((p) => p.status === "COMPLETED" || p.status === "PAID").length
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-6 md:grid-cols-3">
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
        <Card className="animate-pulse">
          <CardHeader>
            <div className="h-6 bg-muted rounded w-1/4"></div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-4 bg-muted rounded"></div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (error && billingData.subscriptions.length === 0 && billingData.purchases.length === 0) {
    return (
      <Alert variant="destructive">
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription className="flex items-center justify-between">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={() => fetchBillingHistory()}>
            Try Again
          </Button>
        </AlertDescription>
      </Alert>
    )
  }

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
          <h2 className="text-2xl font-semibold tracking-tight">Billing History</h2>
          <p className="text-muted-foreground">View your subscription and purchase history</p>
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

      {/* Summary Cards */}
      <div className="grid gap-6 md:grid-cols-3">
        <motion.div whileHover={{ scale: 1.02 }} transition={{ type: "spring", stiffness: 300 }}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Spent</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${getTotalSpent().toFixed(2)}</div>
              <p className="text-xs text-muted-foreground">Lifetime spending</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div whileHover={{ scale: 1.02 }} transition={{ type: "spring", stiffness: 300 }}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Subscriptions</CardTitle>
              <Crown className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{getActiveSubscriptions()}</div>
              <p className="text-xs text-muted-foreground">Currently active</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div whileHover={{ scale: 1.02 }} transition={{ type: "spring", stiffness: 300 }}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Credit Purchases</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{getCompletedPurchases()}</div>
              <p className="text-xs text-muted-foreground">Completed purchases</p>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Subscriptions Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Crown className="h-5 w-5" />
              Subscription History
            </CardTitle>
            <CardDescription>Your subscription history and billing cycles</CardDescription>
          </CardHeader>
          <CardContent>
            {billingData.subscriptions.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Crown className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No subscriptions found</p>
                <p className="text-sm">Subscribe to a plan to see your subscription history here</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Plan</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Period</TableHead>
                      <TableHead>Next Billing</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {billingData.subscriptions.map((subscription) => (
                      <TableRow key={subscription.id}>
                        <TableCell className="font-medium">{subscription.planName}</TableCell>
                        <TableCell>{getStatusBadge(subscription.status)}</TableCell>
                        <TableCell>{formatCurrency(subscription.price, subscription.currency)}</TableCell>
                        <TableCell>
                          {formatDate(subscription.currentPeriodStart)} - {formatDate(subscription.currentPeriodEnd)}
                        </TableCell>
                        <TableCell>
                          {subscription.status === "ACTIVE" && !subscription.cancelAtPeriodEnd
                            ? formatDate(subscription.currentPeriodEnd)
                            : subscription.cancelAtPeriodEnd
                              ? "Cancelling"
                              : "-"}
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm">
                            <Download className="h-4 w-4 mr-2" />
                            Invoice
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Purchases Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Credit Purchase History
            </CardTitle>
            <CardDescription>Your credit pack purchases and transactions</CardDescription>
          </CardHeader>
          <CardContent>
            {billingData.purchases.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No credit purchases found</p>
                <p className="text-sm">Purchase credit packs to see your transaction history here</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>Credits</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {billingData.purchases.map((purchase) => (
                      <TableRow key={purchase.id}>
                        <TableCell className="font-medium">{purchase.productName}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Package className="h-4 w-4 text-primary" />
                            {purchase.creditsGranted}
                          </div>
                        </TableCell>
                        <TableCell>{formatCurrency(purchase.price, purchase.currency)}</TableCell>
                        <TableCell>{getStatusBadge(purchase.status)}</TableCell>
                        <TableCell>
                          {purchase.completedAt ? formatDate(purchase.completedAt) : formatDate(purchase.createdAt)}
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm">
                            <Download className="h-4 w-4 mr-2" />
                            Receipt
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Export Options */}
      <motion.div
        className="flex justify-center"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
      >
        <Button variant="outline" className="flex items-center gap-2 bg-transparent">
          <Download className="h-4 w-4" />
          Export Billing History
        </Button>
      </motion.div>
    </motion.div>
  )
}
