"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Mail, Shield, Lock, Eye, Database, Users, FileText, AlertCircle, ChevronRight } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ThemeProvider } from "@/components/theme-provider"
import { ThemeToggle } from "@/components/theme-toggle"
import { motion } from "framer-motion"

export default function PrivacyPolicyPage() {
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
                <Shield className="h-4 w-4 mr-2" />
                Privacy & Security
              </Badge>
              
              <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
                <span className="bg-gradient-to-r from-foreground via-foreground to-foreground/70 bg-clip-text text-transparent">
                  Privacy Policy
                </span>
              </h1>
              
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Your privacy matters to us. Learn how we collect, use, and protect your data.
              </p>
              
              <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <span>Last updated: June 24, 2025</span>
              </div>
            </motion.div>

            {/* Content Sections */}
            <motion.div className="space-y-8" variants={containerVariants}>
              {/* Introduction */}
              <motion.div
                className="p-8 rounded-2xl bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300"
                variants={itemVariants}
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-primary/20 to-primary/30 rounded-xl flex items-center justify-center">
                    <FileText className="h-5 w-5 text-primary" />
                  </div>
                  <h2 className="text-2xl font-bold">1. Introduction</h2>
                </div>
                <p className="text-muted-foreground leading-relaxed">
                  Welcome to EmailCraft. We value your privacy and are committed to protecting your personal data. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our website (https://email-craft.vercel.app) and related services (collectively, the "Service"). By accessing or using the Service, you consent to the practices described in this policy.
                </p>
              </motion.div>

              {/* Data Collection */}
              <motion.div
                className="p-8 rounded-2xl bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300"
                variants={itemVariants}
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500/20 to-blue-500/30 rounded-xl flex items-center justify-center">
                    <Database className="h-5 w-5 text-blue-500" />
                  </div>
                  <h2 className="text-2xl font-bold">2. Data We Collect</h2>
                </div>
                <div className="space-y-4">
                  <div className="flex gap-3">
                    <ChevronRight className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium">Identity and Profile Information</p>
                      <p className="text-sm text-muted-foreground">When you sign in with your Google account</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <ChevronRight className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium">Email Composition and Recipients</p>
                      <p className="text-sm text-muted-foreground">With your explicit consent to Gmail scopes, we access and temporarily store draft messages, recipient addresses, and email content you create through the Service.</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <ChevronRight className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium">Usage Data</p>
                      <p className="text-sm text-muted-foreground">We automatically collect information about how you interact with the Service—such as pages visited, time spent, and mouse movements—to improve functionality and user experience.</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <ChevronRight className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium">Device and Log Data</p>
                      <p className="text-sm text-muted-foreground">We log your device type, operating system, browser type, IP address, and timestamps of service access for security and analytics purposes.</p>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Data Usage */}
              <motion.div
                className="p-8 rounded-2xl bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300"
                variants={itemVariants}
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-purple-500/20 to-purple-500/30 rounded-xl flex items-center justify-center">
                    <Eye className="h-5 w-5 text-purple-500" />
                  </div>
                  <h2 className="text-2xl font-bold">3. How We Use Your Data</h2>
                </div>
                <p className="text-muted-foreground mb-4">We use the data we collect for the following purposes:</p>
                <div className="space-y-3">
                  {[
                    "Services: Enabling AI-driven email generation, real-time preview, and direct sending via Gmail.",
                    "Communication: Sending transactional messages, updates, and security alerts to you.",
                    "Improvement and Personalization: Analyzing usage patterns and personalizing features to enhance performance and user experience.",
                    "Security and Fraud Prevention: Detecting, investigating, and preventing unauthorized access or activities."
                  ].map((item, index) => (
                    <div key={index} className="flex gap-3">
                      <div className="w-6 h-6 bg-primary/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-xs font-medium text-primary">{index + 1}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">{item}</p>
                    </div>
                  ))}
                </div>
              </motion.div>

              {/* Data Sharing */}
              <motion.div
                className="p-8 rounded-2xl bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300"
                variants={itemVariants}
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-green-500/20 to-green-500/30 rounded-xl flex items-center justify-center">
                    <Users className="h-5 w-5 text-green-500" />
                  </div>
                  <h2 className="text-2xl font-bold">4. Data Sharing and Disclosure</h2>
                </div>
                <p className="text-muted-foreground mb-4">We may share your data in the following circumstances:</p>
                <div className="space-y-4">
                  <div className="flex gap-3">
                    <ChevronRight className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium">Third-Party Service Providers</p>
                      <p className="text-sm text-muted-foreground">Vendors who assist with hosting, analytics, email delivery, and AI processing. They are contractually obligated to protect your information.</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <ChevronRight className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium">Legal Requirements</p>
                      <p className="text-sm text-muted-foreground">If required by law, regulation, or legal process, or to protect our rights, users' safety, or property.</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <ChevronRight className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium">Business Transfers</p>
                      <p className="text-sm text-muted-foreground">In the event of a merger, acquisition, or sale of assets, your data may be transferred to the new owner, subject to this Privacy Policy.</p>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Data Retention */}
              <motion.div
                className="p-8 rounded-2xl bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300"
                variants={itemVariants}
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-orange-500/20 to-orange-500/30 rounded-xl flex items-center justify-center">
                    <AlertCircle className="h-5 w-5 text-orange-500" />
                  </div>
                  <h2 className="text-2xl font-bold">5. Data Retention</h2>
                </div>
                <p className="text-muted-foreground leading-relaxed">
                  We retain personal data only for as long as necessary to fulfill the purposes outlined in this policy or as required by law. Usage logs and analytics are anonymized or purged after 12 months.
                </p>
              </motion.div>

              {/* Security */}
              <motion.div
                className="p-8 rounded-2xl bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300"
                variants={itemVariants}
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-red-500/20 to-red-500/30 rounded-xl flex items-center justify-center">
                    <Lock className="h-5 w-5 text-red-500" />
                  </div>
                  <h2 className="text-2xl font-bold">6. Security</h2>
                </div>
                <p className="text-muted-foreground mb-4">We implement industry-standard security practices, including:</p>
                <div className="space-y-3">
                  {[
                    "Encryption in transit (TLS) and at rest",
                    "Regular security assessments and audits",
                    "Access controls and least-privilege policies"
                  ].map((item, index) => (
                    <div key={index} className="flex gap-3">
                      <div className="w-2 h-2 bg-primary rounded-full mt-2 flex-shrink-0"></div>
                      <p className="text-sm text-muted-foreground">{item}</p>
                    </div>
                  ))}
                </div>
              </motion.div>

              {/* Your Rights */}
              <motion.div
                className="p-8 rounded-2xl bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300"
                variants={itemVariants}
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-cyan-500/20 to-cyan-500/30 rounded-xl flex items-center justify-center">
                    <Shield className="h-5 w-5 text-cyan-500" />
                  </div>
                  <h2 className="text-2xl font-bold">7. Your Rights</h2>
                </div>
                <p className="text-muted-foreground mb-4">Depending on your jurisdiction, you may have the right to:</p>
                <div className="space-y-3">
                  {[
                    "Access, correct, or delete your personal data",
                    "Restrict or object to the processing of your data",
                    "Withdraw consent for data processing at any time (without affecting processing prior to withdrawal)",
                    "Obtain a copy of your data in a structured, machine-readable format"
                  ].map((item, index) => (
                    <div key={index} className="flex gap-3">
                      <div className="w-2 h-2 bg-primary rounded-full mt-2 flex-shrink-0"></div>
                      <p className="text-sm text-muted-foreground">{item}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 p-4 bg-primary/5 rounded-lg border border-primary/20">
                  <p className="text-sm text-muted-foreground">
                    To exercise these rights, please contact us at{" "}
                    <a href="mailto:a_kadache@estin.dz" className="text-primary hover:underline font-medium">
                      a_kadache@estin.dz
                    </a>
                  </p>
                </div>
              </motion.div>

              {/* Additional Sections */}
              <motion.div
                className="grid md:grid-cols-2 gap-6"
                variants={containerVariants}
              >
                <motion.div
                  className="p-6 rounded-2xl bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300"
                  variants={itemVariants}
                >
                  <h3 className="text-lg font-bold mb-3">8. Children's Privacy</h3>
                  <p className="text-sm text-muted-foreground">
                    Our Service is not intended for children under 13. We do not knowingly collect data from children. If you believe we have inadvertently collected information from a child, please contact us to request deletion.
                  </p>
                </motion.div>

                <motion.div
                  className="p-6 rounded-2xl bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300"
                  variants={itemVariants}
                >
                  <h3 className="text-lg font-bold mb-3">9. Changes to This Policy</h3>
                  <p className="text-sm text-muted-foreground">
                    We may update this Privacy Policy to reflect changes in our practices or legal requirements. We will post the revised policy with an updated "Last updated" date. Significant changes will be highlighted when you next access the Service.
                  </p>
                </motion.div>
              </motion.div>

              {/* Contact */}
              <motion.div
                className="p-8 rounded-2xl bg-gradient-to-r from-primary/10 to-purple-500/10 backdrop-blur border border-primary/20 text-center"
                variants={itemVariants}
              >
                <h2 className="text-2xl font-bold mb-4">10. Contact Us</h2>
                <p className="text-muted-foreground mb-6">
                  If you have any questions or concerns about this Privacy Policy or our privacy practices, please contact:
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