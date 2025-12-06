"use client"

import type React from "react"
import type { Session } from "next-auth"

import { useState } from "react"
import { motion } from "framer-motion"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { UserCreditsProvider, useUserCredits, getPlanDisplayName } from "@/contexts/user-credits-context"
import { ThemeProvider } from "@/components/theme-provider"
import { ThemeToggle } from "@/components/theme-toggle"
import {
  CreditCard,
  Crown,
  Zap,
  History,
  Settings,
  Sparkles,
  User,
  Menu,
  X,
  AlertTriangle,
  MessageSquare,
  Home,
  Shield,
} from "lucide-react"

const navigation = [
  {
    name: "Overview",
    href: "/profile",
    icon: User,
    description: "Account overview and credits",
  },
  {
    name: "Credits",
    href: "/profile/credits",
    icon: Zap,
    description: "Credit balance and usage",
  },
  {
    name: "Plans",
    href: "/profile/plans",
    icon: Crown,
    description: "Subscription plans",
  },
  // {
  //   name: "Store",
  //   href: "/profile/store",
  //   icon: CreditCard,
  //   description: "Buy credit packs",
  // },
  {
    name: "History",
    href: "/profile/history",
    icon: History,
    description: "Billing history",
  },
  {
    name: "Settings",
    href: "/profile/settings",
    icon: Settings,
    description: "Account settings",
  },
]

interface ProfileLayoutClientProps {
  children: React.ReactNode
  session: Session
}

function ProfileLayoutContent({ children, session }: ProfileLayoutClientProps) {
  const pathname = usePathname()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { userCredits, loading, error } = useUserCredits()

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    })
  }

  const getPlanBadge = () => {
    if (loading || !userCredits) return null

    if (userCredits.isEnterprise) {
      return (
        <Badge
          variant="secondary"
          className="hidden md:flex px-4 py-2 bg-gradient-to-r from-purple-500/10 to-pink-500/10 text-purple-600 border-purple-500/20 backdrop-blur-sm"
        >
          <Shield className="h-4 w-4 mr-2" />
          Enterprise
        </Badge>
      )
    }

    if (userCredits.isPro) {
      return (
        <Badge
          variant="secondary"
          className="hidden md:flex px-4 py-2 bg-primary/10 text-primary border-primary/20 backdrop-blur-sm"
        >
          <Sparkles className="h-4 w-4 mr-2" />
          Pro Account
        </Badge>
      )
    }

    return (
      <Badge
        variant="secondary"
        className="hidden md:flex px-4 py-2 bg-gray-500/10 text-gray-600 border-gray-500/20 backdrop-blur-sm"
      >
        <User className="h-4 w-4 mr-2" />
        Free Account
      </Badge>
    )
  }

  const getNextBillingInfo = () => {
    if (!userCredits?.activeSubscription) return "-"
    
    const { activeSubscription } = userCredits
    
    if (activeSubscription.status === "CANCELLED" || activeSubscription.cancelAtPeriodEnd) {
      return "Cancelled"
    }
    
    if (activeSubscription.status === "EXPIRED") {
      return "Expired"
    }
    
    if (activeSubscription.status === "PAST_DUE") {
      return "Past Due"
    }
    
    if (activeSubscription.status === "PAUSED") {
      return "Paused"
    }
    
    return formatDate(activeSubscription.currentPeriodEnd)
  }

  const getPlanColor = (planType: string) => {
    switch (planType) {
      case "ENTERPRISE":
        return "text-purple-600"
      case "PRO":
        return "text-blue-500"
      default:
        return "text-gray-500"
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 relative overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
       
        <div className="absolute inset-0 bg-[linear-gradient(rgba(59,130,246,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(59,130,246,0.05)_1px,transparent_1px)] bg-[size:100px_100px]" />
      </div>

      <div className="relative z-10">
        {/* Header */}
        <motion.header
          className="border-b border-border/50 bg-card/30 backdrop-blur"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="container mx-auto px-6 py-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-primary to-primary/80 rounded-xl flex items-center justify-center shadow-lg">
                  <User className="h-6 w-6 text-primary-foreground" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold tracking-tight">Profile</h1>
                  <p className="text-muted-foreground">
                    Welcome back, {session.user?.name || session.user?.email || "User"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {/* Theme Toggle */}
                <ThemeToggle />

                {/* Navigation Buttons */}
                <Button variant="outline" size="sm" asChild className="hidden sm:flex bg-transparent">
                  <Link href="/" className="flex items-center gap-2">
                    <Home className="h-4 w-4" />
                    Home
                  </Link>
                </Button>

                <Button variant="outline" size="sm" asChild className="hidden sm:flex bg-transparent">
                  <Link href="/chat" className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4" />
                    Chat
                  </Link>
                </Button>

                {/* Account Status Badges */}
                {getPlanBadge()}

                <Button
                  variant="ghost"
                  size="sm"
                  className="lg:hidden"
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                >
                  {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </Button>
              </div>
            </div>

            {/* Mobile Navigation Buttons */}
            <div className="flex sm:hidden gap-2 mt-4">
              <Button variant="outline" size="sm" asChild className="flex-1 bg-transparent">
                <Link href="/" className="flex items-center gap-2">
                  <Home className="h-4 w-4" />
                  Home
                </Link>
              </Button>

              <Button variant="outline" size="sm" asChild className="flex-1 bg-transparent">
                <Link href="/chat" className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4" />
                  Chat
                </Link>
              </Button>
            </div>
          </div>
        </motion.header>

        <div className="container mx-auto px-6 py-8">
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Sidebar Navigation */}
            <motion.aside
              className={`lg:w-64 ${mobileMenuOpen ? "block" : "hidden lg:block"}`}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="sticky top-8">
                <nav className="space-y-2">
                  {navigation.map((item) => {
                    const isActive = pathname === item.href
                    const Icon = item.icon

                    return (
                      <Link key={item.name} href={item.href}>
                        <motion.div
                          className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 ${
                            isActive
                              ? "bg-primary/10 text-primary border border-primary/20 shadow-sm backdrop-blur-sm"
                              : "hover:bg-card/50 text-muted-foreground hover:text-foreground backdrop-blur-sm"
                          }`}
                          whileHover={{ scale: 1.02, x: 4 }}
                          whileTap={{ scale: 0.98 }}
                        >
                          <Icon className="h-5 w-5 flex-shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm">{item.name}</p>
                            <p className="text-xs opacity-75 truncate">{item.description}</p>
                          </div>
                        </motion.div>
                      </Link>
                    )
                  })}
                </nav>

                {/* Quick Stats Card */}
                <motion.div
                  className="mt-8 p-6 bg-card/50 backdrop-blur border border-border/50 rounded-xl hover:border-primary/30 transition-all duration-300"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.2 }}
                >
                  <h3 className="font-semibold text-sm mb-3">Quick Stats</h3>
                  {loading ? (
                    <div className="space-y-2">
                      <div className="h-4 bg-muted rounded animate-pulse"></div>
                      <div className="h-4 bg-muted rounded animate-pulse"></div>
                      <div className="h-4 bg-muted rounded animate-pulse"></div>
                    </div>
                  ) : error ? (
                    <Alert variant="destructive" className="p-3">
                      <AlertTriangle className="h-3 w-3" />
                      <AlertDescription className="text-xs">Failed to load stats</AlertDescription>
                    </Alert>
                  ) : userCredits ? (
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Credits</span>
                        <span className="font-medium">{userCredits.credits}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Plan</span>
                        <span className={`font-medium ${getPlanColor(userCredits.planType)}`}>
                          {getPlanDisplayName(userCredits.planType)}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Status</span>
                        <span className="font-medium">
                          {userCredits.activeSubscription?.status || "No Subscription"}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Next Billing</span>
                        <span className="font-medium">
                          {getNextBillingInfo()}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">User</span>
                        <span className="font-medium truncate max-w-24" title={session.user?.email || ""}>
                          {session.user?.name || session.user?.email || "User"}
                        </span>
                      </div>
                    </div>
                  ) : null}
                </motion.div>

                {/* Return Home Button */}
                <motion.div
                  className="mt-4"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.3 }}
                >
                  <Button variant="outline" asChild className="w-full bg-transparent">
                    <Link href="/" className="flex items-center gap-2">
                      <Home className="h-4 w-4" />
                      Return Home
                    </Link>
                  </Button>
                </motion.div>
              </div>
            </motion.aside>

            {/* Main Content */}
            <motion.main
              className="flex-1 min-w-0"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              {children}
            </motion.main>
          </div>
        </div>
      </div>
    </div>
  )
}

export function ProfileLayoutClient({ children, session }: ProfileLayoutClientProps) {
  return (
    <ThemeProvider>
      <UserCreditsProvider>
        <ProfileLayoutContent session={session}>{children}</ProfileLayoutContent>
      </UserCreditsProvider>
    </ThemeProvider>
  )
}