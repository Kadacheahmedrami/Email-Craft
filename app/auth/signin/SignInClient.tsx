"use client"

import { useState, useEffect } from "react"
import { signIn } from "next-auth/react"
import { useRouter, useSearchParams } from "next/navigation"
import { Mail, Loader2, AlertCircle, Shield, Sparkles, Github, Check } from "lucide-react"
import { ThemeProvider } from "@/components/theme-provider"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import Link from "next/link"
import { motion } from "framer-motion"

export default function SignInClient() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)
  const [agreedToTerms, setAgreedToTerms] = useState(false)
  const callbackUrl = searchParams.get("callbackUrl") || "/chat"

  useEffect(() => {
    setMounted(true)
    // Check for error in URL params
    const errorParam = searchParams.get("error")
    if (errorParam) {
      setError(getErrorMessage(errorParam))
    }
  }, [searchParams])

  const getErrorMessage = (error: string): string => {
    switch (error) {
      case "OAuthSignin":
        return "Error occurred during OAuth sign-in process"
      case "OAuthCallback":
        return "Error occurred during OAuth callback"
      case "OAuthCreateAccount":
        return "Could not create OAuth account"
      case "EmailCreateAccount":
        return "Could not create email account"
      case "Callback":
        return "Error occurred during callback"
      case "OAuthAccountNotLinked":
        return "OAuth account is not linked to any user"
      case "EmailSignin":
        return "Check your email for a sign-in link"
      case "CredentialsSignin":
        return "Invalid credentials"
      case "SessionRequired":
        return "Please sign in to access this page"
      case "AccessDenied":
        return "Access denied. Please contact support."
      default:
        return "An error occurred during sign-in"
    }
  }

  const handleGoogleSignIn = async () => {
    if (!agreedToTerms) {
      setError("Please agree to our Terms of Service and Privacy Policy to continue.")
      return
    }

    try {
      setIsLoading(true)
      setError(null)

      const result = await signIn("google", {
        callbackUrl,
        redirect: false,
      })

      if (result?.error) {
        setError(getErrorMessage(result.error))
      } else if (result?.url) {
        window.location.href = result.url
      } else if (result?.ok) {
        router.push(callbackUrl)
      }
    } catch (err) {
      console.error("Sign-in error:", err)
      setError("An unexpected error occurred. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const pulseVariants = {
    animate: {
      scale: [1, 1.05, 1],
      transition: {
        duration: 3,
        repeat: Number.POSITIVE_INFINITY,
        ease: "easeInOut",
      },
    },
  }

  if (!mounted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <ThemeProvider>
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 relative overflow-hidden">
        {/* Animated Background Elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {/* Dynamic Gradient Orbs */}
          <motion.div
            className="absolute w-96 h-96 bg-gradient-to-r from-primary/30 to-purple-500/30 rounded-full blur-3xl"
            animate={{
              x: [0, 100, 0],
              y: [0, -50, 0],
              scale: [1, 1.2, 1],
            }}
            transition={{
              duration: 20,
              repeat: Number.POSITIVE_INFINITY,
              ease: "easeInOut",
            }}
          />
          <motion.div
            className="absolute w-80 h-80 bg-gradient-to-r from-blue-500/30 to-cyan-500/30 rounded-full blur-3xl"
            animate={{
              x: [0, -80, 0],
              y: [0, 60, 0],
              scale: [1, 0.8, 1],
            }}
            transition={{
              duration: 15,
              repeat: Number.POSITIVE_INFINITY,
              ease: "easeInOut",
              delay: 2,
            }}
            style={{
              right: "10%",
              bottom: "10%",
            }}
          />

          {/* Enhanced Grid Pattern */}
          <div className="absolute inset-0 bg-[linear-gradient(rgba(59,130,246,0.1)_1px,transparent_1px),linear-gradient(90deg,rgba(59,130,246,0.1)_1px,transparent_1px)] bg-[size:100px_100px] [mask-image:radial-gradient(ellipse_80%_50%_at_50%_0%,#000_70%,transparent_110%)]" />
        </div>

        {/* Navigation - Exact match with landing page */}
        <motion.nav
          className="relative z-10 flex items-center justify-between p-6 lg:px-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="flex items-center gap-3">
            <motion.div
              className="w-10 h-10 bg-gradient-to-br from-primary to-primary/80 rounded-xl flex items-center justify-center shadow-lg"
              variants={pulseVariants}
              animate="animate"
            >
              <Mail className="h-5 w-5 text-primary-foreground" />
            </motion.div>
            <div>
              <h1 className="font-bold text-xl tracking-tight">EmailCraft</h1>
              <p className="text-xs text-muted-foreground">AI Email Automation</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" asChild>
              <Link href="https://github.com/kadacheahmedrami" target="_blank">
                <Github className="h-4 w-4 mr-2" />
                GitHub
              </Link>
            </Button>
            <ThemeToggle />
            <Button variant="outline" size="sm" asChild>
              <Link href="/">Back to Home</Link>
            </Button>
          </div>
        </motion.nav>

        {/* Main Content */}
        <div className="relative z-10 flex-1 flex items-center justify-center p-6">
          <motion.div
            className="w-full max-w-md space-y-6"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <div className="bg-card/50 backdrop-blur border border-black/10 dark:border-white/10 shadow-lg rounded-2xl p-8">
              <div className="text-center space-y-4 mb-6">
                <motion.div
                  className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto"
                  variants={pulseVariants}
                  animate="animate"
                >
                  <Sparkles className="h-8 w-8 text-primary" />
                </motion.div>
                <div>
                  <h2 className="text-2xl font-bold">Welcome to EmailCraft</h2>
                  <p className="text-muted-foreground mt-2">Sign in to create amazing email templates with AI assistance</p>
                </div>
              </div>

              {error && (
                <motion.div
                  className="mb-6 bg-destructive/10 border border-black/10 dark:border-red-500/20 text-destructive p-4 rounded-lg flex items-center"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3 }}
                >
                  <AlertCircle className="h-4 w-4 mr-2 flex-shrink-0" />
                  <p className="text-sm">{error}</p>
                </motion.div>
              )}

              {/* Terms Agreement Checkbox */}
              <div className="mb-6">
                <div className="flex items-start space-x-3 p-4 rounded-lg border border-black/10 dark:border-white/10 bg-muted/30">
                  <Checkbox
                    id="terms-agreement"
                    checked={agreedToTerms}
                    onCheckedChange={(checked) => setAgreedToTerms(checked === true)}
                    className="mt-0.5"
                  />
                  <div className="flex-1">
                    <label
                      htmlFor="terms-agreement"
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                    >
                      I agree to the terms and conditions
                    </label>
                    <p className="text-xs text-muted-foreground mt-2">
                      By checking this box, you acknowledge that you have read and agree to our{' '}
                      <Link href="/terms" className="text-primary hover:underline font-medium" target="_blank">
                        Terms of Service
                      </Link>{' '}
                      and{' '}
                      <Link href="/privacy" className="text-primary hover:underline font-medium" target="_blank">
                        Privacy Policy
                      </Link>
                      . This includes consent to data processing, Gmail integration, and AI-powered email generation.
                    </p>
                  </div>
                </div>
              </div>

              <motion.button
                onClick={handleGoogleSignIn}
                disabled={isLoading || !agreedToTerms}
                className={`w-full h-12 border border-black/10 dark:border-white/10 rounded-lg transition-all flex items-center justify-center gap-3 font-medium shadow-sm ${
                  agreedToTerms && !isLoading
                    ? 'bg-card hover:bg-accent text-foreground hover:scale-[1.02] active:scale-[0.98]'
                    : 'bg-muted text-muted-foreground cursor-not-allowed opacity-60'
                }`}
                whileHover={agreedToTerms ? { scale: 1.02 } : {}}
                whileTap={agreedToTerms ? { scale: 0.98 } : {}}
              >
                {isLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <svg className="h-5 w-5" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.20-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.70 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                  </svg>
                )}
                {isLoading ? "Signing in..." : "Continue with Google"}
              </motion.button>

              <div className="pt-6 border-t border-black/10 dark:border-white/10 mt-6">
                <p className="text-sm font-medium text-center mb-3">What you'll get:</p>
                <div className="space-y-2 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-green-500 flex-shrink-0" />
                    <span>Secure Gmail integration for drafting emails</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-blue-500 flex-shrink-0" />
                    <span>AI-powered email template generation</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-purple-500 flex-shrink-0" />
                    <span>Save and manage your drafts</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </ThemeProvider>
  )
}