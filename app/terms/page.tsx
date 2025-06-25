"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Mail, Shield, Lock, Eye, Database, Users, FileText, AlertCircle, ChevronRight, Scale, Gavel, BookOpen, UserCheck, AlertTriangle, Clock, Globe, Zap } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ThemeProvider } from "@/components/theme-provider"
import { ThemeToggle } from "@/components/theme-toggle"
import { motion } from "framer-motion"

export default function TermsOfServicePage() {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })
  const [mounted, setMounted] = useState(false)
  const router = useRouter()

  useEffect(() => {
    setMounted(true)

    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({ x: e.clientX, y: e.clientY })
    }

    window.addEventListener("mousemove", handleMouseMove)
    return () => window.removeEventListener("mousemove", handleMouseMove)
  }, [])

  const goHome = () => {
    router.push("/")
  }

  // Animation variants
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

  const floatingVariants = {
    animate: {
      y: [-10, 10, -10],
      rotate: [-2, 2, -2],
      transition: {
        duration: 6,
        repeat: Number.POSITIVE_INFINITY,
        ease: "easeInOut",
      },
    },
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
        {/* Enhanced Animated Background Elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {/* Dynamic Gradient Orbs */}
          <motion.div
            className="absolute w-96 h-96 bg-gradient-to-r from-primary/20 to-purple-500/20 rounded-full blur-3xl"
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
            style={{
              left: mousePosition.x * 0.02 + "px",
              top: mousePosition.y * 0.02 + "px",
            }}
          />
          <motion.div
            className="absolute w-80 h-80 bg-gradient-to-r from-blue-500/20 to-cyan-500/20 rounded-full blur-3xl"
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
              right: typeof window !== "undefined" ? (window.innerWidth - mousePosition.x) * 0.015 + "px" : "0px",
              bottom: typeof window !== "undefined" ? (window.innerHeight - mousePosition.y) * 0.015 + "px" : "0px",
            }}
          />

          {/* Floating Elements */}
          <motion.div
            className="absolute top-20 left-20 w-4 h-4 bg-primary/30 rounded-full"
            variants={floatingVariants}
            animate="animate"
          />
          <motion.div
            className="absolute top-40 right-32 w-6 h-6 bg-purple-500/30 rounded-full"
            variants={floatingVariants}
            animate="animate"
            transition={{ delay: 1 }}
          />
          <motion.div
            className="absolute bottom-32 left-32 w-3 h-3 bg-blue-500/30 rounded-full"
            variants={floatingVariants}
            animate="animate"
            transition={{ delay: 2 }}
          />

          {/* Enhanced Grid Pattern */}
          <div className="absolute inset-0 bg-[linear-gradient(rgba(59,130,246,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(59,130,246,0.05)_1px,transparent_1px)] bg-[size:100px_100px] [mask-image:radial-gradient(ellipse_80%_50%_at_50%_0%,#000_70%,transparent_110%)]" />
        </div>

        {/* Navigation */}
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
            <Button variant="ghost" size="sm" onClick={goHome}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Home
            </Button>
            <ThemeToggle />
          </div>
        </motion.nav>

        {/* Main Content */}
        <main className="relative z-10 max-w-4xl mx-auto px-6 pb-20">
          <motion.div
            className="space-y-12"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {/* Header */}
            <motion.div className="text-center space-y-6" variants={itemVariants}>
              <Badge
                variant="secondary"
                className="px-6 py-3 text-sm font-medium bg-primary/10 text-primary border-primary/20 shadow-lg backdrop-blur-sm"
              >
                <Scale className="h-4 w-4 mr-2" />
                Legal Terms
              </Badge>
              
              <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
                <span className="bg-gradient-to-r from-foreground via-foreground to-foreground/70 bg-clip-text text-transparent">
                  Terms of Service
                </span>
              </h1>
              
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Please read these terms carefully before using EmailCraft. They govern your use of our service.
              </p>
              
              <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" />
                <span>Last updated: June 24, 2025</span>
              </div>
            </motion.div>

            {/* Content Sections */}
            <motion.div className="space-y-8" variants={containerVariants}>
              {/* Agreement */}
              <motion.div
                className="p-8 rounded-2xl bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300"
                variants={itemVariants}
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-primary/20 to-primary/30 rounded-xl flex items-center justify-center">
                    <Gavel className="h-5 w-5 text-primary" />
                  </div>
                  <h2 className="text-2xl font-bold">1. Agreement to Terms</h2>
                </div>
                <p className="text-muted-foreground leading-relaxed">
                  By accessing and using EmailCraft ("Service"), you accept and agree to be bound by these Terms of Service ("Terms"). If you disagree with any part of these terms, you may not access the Service. These Terms apply to all visitors, users, and others who access or use the Service.
                </p>
              </motion.div>

              {/* Service Description */}
              <motion.div
                className="p-8 rounded-2xl bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300"
                variants={itemVariants}
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500/20 to-blue-500/30 rounded-xl flex items-center justify-center">
                    <Zap className="h-5 w-5 text-blue-500" />
                  </div>
                  <h2 className="text-2xl font-bold">2. Description of Service</h2>
                </div>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  EmailCraft is an AI-powered email marketing platform that allows users to:
                </p>
                <div className="space-y-3">
                  {[
                    "Generate professional email templates using AI prompts",
                    "Customize and edit email content with drag-and-drop functionality",
                    "Send emails directly through Gmail integration",
                    "Access analytics and performance tracking",
                    "Manage email campaigns and recipient lists"
                  ].map((item, index) => (
                    <div key={index} className="flex gap-3">
                      <ChevronRight className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                      <p className="text-sm text-muted-foreground">{item}</p>
                    </div>
                  ))}
                </div>
              </motion.div>

              {/* User Accounts */}
              <motion.div
                className="p-8 rounded-2xl bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300"
                variants={itemVariants}
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-purple-500/20 to-purple-500/30 rounded-xl flex items-center justify-center">
                    <UserCheck className="h-5 w-5 text-purple-500" />
                  </div>
                  <h2 className="text-2xl font-bold">3. User Accounts</h2>
                </div>
                <div className="space-y-4">
                  <p className="text-muted-foreground">
                    To access certain features of the Service, you must register for an account. You agree to:
                  </p>
                  <div className="space-y-3">
                    {[
                      "Provide accurate, current, and complete information during registration",
                      "Maintain the security of your account password",
                      "Accept responsibility for all activities under your account",
                      "Notify us immediately of any unauthorized use of your account",
                      "Use your account only for lawful purposes and in accordance with these Terms"
                    ].map((item, index) => (
                      <div key={index} className="flex gap-3">
                        <div className="w-6 h-6 bg-primary/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                          <span className="text-xs font-medium text-primary">{index + 1}</span>
                        </div>
                        <p className="text-sm text-muted-foreground">{item}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>

              {/* Acceptable Use */}
              <motion.div
                className="p-8 rounded-2xl bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300"
                variants={itemVariants}
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-green-500/20 to-green-500/30 rounded-xl flex items-center justify-center">
                    <Shield className="h-5 w-5 text-green-500" />
                  </div>
                  <h2 className="text-2xl font-bold">4. Acceptable Use Policy</h2>
                </div>
                <p className="text-muted-foreground mb-4">You agree NOT to use the Service to:</p>
                <div className="space-y-3">
                  {[
                    "Send spam, unsolicited emails, or violate anti-spam laws",
                    "Transmit harmful, threatening, abusive, or defamatory content",
                    "Infringe on intellectual property rights of others",
                    "Distribute malware, viruses, or malicious code",
                    "Engage in illegal activities or violate applicable laws",
                    "Impersonate others or provide false information",
                    "Interfere with or disrupt the Service or servers"
                  ].map((item, index) => (
                    <div key={index} className="flex gap-3">
                      <AlertTriangle className="h-5 w-5 text-red-500 mt-0.5 flex-shrink-0" />
                      <p className="text-sm text-muted-foreground">{item}</p>
                    </div>
                  ))}
                </div>
              </motion.div>

              {/* Intellectual Property */}
              <motion.div
                className="p-8 rounded-2xl bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300"
                variants={itemVariants}
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-orange-500/20 to-orange-500/30 rounded-xl flex items-center justify-center">
                    <BookOpen className="h-5 w-5 text-orange-500" />
                  </div>
                  <h2 className="text-2xl font-bold">5. Intellectual Property</h2>
                </div>
                <div className="space-y-4">
                  <p className="text-muted-foreground">
                    The Service and its original content, features, and functionality are and will remain the exclusive property of EmailCraft and its licensors. The Service is protected by copyright, trademark, and other laws.
                  </p>
                  <div className="p-4 bg-primary/5 rounded-lg border border-primary/20">
                    <p className="text-sm text-muted-foreground">
                      <strong>Your Content:</strong> You retain ownership of content you create using the Service. However, you grant us a license to use, modify, and display your content solely for providing the Service to you.
                    </p>
                  </div>
                </div>
              </motion.div>

              {/* Privacy & Data */}
              <motion.div
                className="p-8 rounded-2xl bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300"
                variants={itemVariants}
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-cyan-500/20 to-cyan-500/30 rounded-xl flex items-center justify-center">
                    <Lock className="h-5 w-5 text-cyan-500" />
                  </div>
                  <h2 className="text-2xl font-bold">6. Privacy and Data Protection</h2>
                </div>
                <p className="text-muted-foreground mb-4">
                  Your privacy is important to us. Our collection and use of personal information is governed by our Privacy Policy, which is incorporated into these Terms by reference.
                </p>
                <Button variant="outline" asChild className="w-full sm:w-auto">
                  <Link href="/privacy">
                    <Eye className="h-4 w-4 mr-2" />
                    Read Privacy Policy
                  </Link>
                </Button>
              </motion.div>

              {/* Service Availability */}
              <motion.div
                className="grid md:grid-cols-2 gap-6"
                variants={containerVariants}
              >
                <motion.div
                  className="p-6 rounded-2xl bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300"
                  variants={itemVariants}
                >
                  <div className="flex items-center gap-3 mb-3">
                    <Globe className="h-5 w-5 text-primary" />
                    <h3 className="text-lg font-bold">7. Service Availability</h3>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    We strive to maintain high availability but cannot guarantee uninterrupted access. We may temporarily suspend the Service for maintenance, updates, or other operational reasons.
                  </p>
                </motion.div>

                <motion.div
                  className="p-6 rounded-2xl bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300"
                  variants={itemVariants}
                >
                  <div className="flex items-center gap-3 mb-3">
                    <AlertCircle className="h-5 w-5 text-orange-500" />
                    <h3 className="text-lg font-bold">8. Disclaimers</h3>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    The Service is provided "as is" without warranties of any kind. We disclaim all warranties, express or implied, including merchantability and fitness for a particular purpose.
                  </p>
                </motion.div>
              </motion.div>

              {/* Limitation of Liability */}
              <motion.div
                className="p-8 rounded-2xl bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300"
                variants={itemVariants}
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-red-500/20 to-red-500/30 rounded-xl flex items-center justify-center">
                    <AlertTriangle className="h-5 w-5 text-red-500" />
                  </div>
                  <h2 className="text-2xl font-bold">9. Limitation of Liability</h2>
                </div>
                <p className="text-muted-foreground leading-relaxed">
                  In no event shall EmailCraft, its directors, employees, or agents be liable for any indirect, incidental, special, consequential, or punitive damages, including without limitation, loss of profits, data, use, goodwill, or other intangible losses, resulting from your use of the Service.
                </p>
              </motion.div>

              {/* Termination */}
              <motion.div
                className="p-8 rounded-2xl bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300"
                variants={itemVariants}
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-purple-500/20 to-purple-500/30 rounded-xl flex items-center justify-center">
                    <Users className="h-5 w-5 text-purple-500" />
                  </div>
                  <h2 className="text-2xl font-bold">10. Termination</h2>
                </div>
                <div className="space-y-4">
                  <p className="text-muted-foreground">
                    We may terminate or suspend your account and access to the Service immediately, without prior notice, for any reason, including breach of these Terms.
                  </p>
                  <div className="p-4 bg-orange-500/5 rounded-lg border border-orange-500/20">
                    <p className="text-sm text-muted-foreground">
                      <strong>Effect of Termination:</strong> Upon termination, your right to use the Service will cease, and we may delete your account and data in accordance with our Privacy Policy.
                    </p>
                  </div>
                </div>
              </motion.div>

              {/* Governing Law */}
              <motion.div
                className="grid md:grid-cols-2 gap-6"
                variants={containerVariants}
              >
                <motion.div
                  className="p-6 rounded-2xl bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300"
                  variants={itemVariants}
                >
                  <h3 className="text-lg font-bold mb-3">11. Governing Law</h3>
                  <p className="text-sm text-muted-foreground">
                    These Terms shall be governed and construed in accordance with the laws of the jurisdiction where EmailCraft is registered, without regard to conflict of law provisions.
                  </p>
                </motion.div>

                <motion.div
                  className="p-6 rounded-2xl bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300"
                  variants={itemVariants}
                >
                  <h3 className="text-lg font-bold mb-3">12. Changes to Terms</h3>
                  <p className="text-sm text-muted-foreground">
                    We reserve the right to modify these Terms at any time. We will notify users of any material changes by posting the new Terms on this page with an updated "Last updated" date.
                  </p>
                </motion.div>
              </motion.div>

              {/* Contact */}
              <motion.div
                className="p-8 rounded-2xl bg-gradient-to-r from-primary/10 to-purple-500/10 backdrop-blur border border-primary/20 text-center"
                variants={itemVariants}
              >
                <h2 className="text-2xl font-bold mb-4">13. Contact Information</h2>
                <p className="text-muted-foreground mb-6">
                  If you have any questions about these Terms of Service, please contact us:
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                  <Button asChild className="bg-primary hover:bg-primary/90">
                    <a href="mailto:a_kadache@estin.dz">
                      <Mail className="h-4 w-4 mr-2" />
                      a_kadache@estin.dz
                    </a>
                  </Button>
                  <Button variant="outline" onClick={goHome}>
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Back to Home
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          </motion.div>
        </main>

        {/* Footer */}
        <footer className="relative z-10 border-t border-border/50 bg-card/30 backdrop-blur">
          <div className="flex flex-col sm:flex-row items-center justify-between p-6 lg:px-8">
            <div className="flex items-center gap-2 mb-4 sm:mb-0">
              <div className="w-6 h-6 bg-gradient-to-br from-primary to-primary/80 rounded-lg flex items-center justify-center">
                <Mail className="h-3 w-3 text-primary-foreground" />
              </div>
              <span className="text-sm text-muted-foreground">© 2024 EmailCraft. All rights reserved.</span>
            </div>
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="sm" asChild>
                <Link href="/privacy" className="text-sm">
                  Privacy Policy
                </Link>
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/" className="text-sm">
                  Home
                </Link>
              </Button>
            </div>
          </div>
        </footer>
      </div>
    </ThemeProvider>
  )
}