"use client"

import { useState } from "react"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Link2, Github, Twitter, User, Menu, X, Mail, Copy, ExternalLink, ArrowRight } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ThemeProvider } from "@/components/theme-provider"
import { ThemeToggle } from "@/components/theme-toggle"
import { motion, AnimatePresence } from "framer-motion"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"

export default function ShortenerPage() {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
    const [url, setUrl] = useState("")
    const [shortenedUrl, setShortenedUrl] = useState("")
    const [isLoading, setIsLoading] = useState(false)
    const router = useRouter()

    // New state for info lookup
    const [infoInput, setInfoInput] = useState("")
    const [infoLoading, setInfoLoading] = useState(false)
    const [urlInfo, setUrlInfo] = useState<null | {
        shortCode: string
        originalUrl: string
        clicks: number
        createdAt: string | Date
        updatedAt: string | Date
        userId: string
    }>(null)
    const [infoError, setInfoError] = useState<string>("")

    const goToProfile = () => {
        router.push(`/profile`)
    }

    const goToChat = () => {
        router.push(`/chat`)
    }

    const toggleMobileMenu = () => {
        setMobileMenuOpen(!mobileMenuOpen)
    }

    const handleShorten = async () => {
        if (!url) return
        setIsLoading(true)

        try {
            const response = await fetch('/api/shortener', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ url }),
            })

            if (!response.ok) {
                const errorData = await response.json()
                throw new Error(errorData.error || 'Failed to shorten URL')
            }

            const data = await response.json()
            setShortenedUrl(`${window.location.origin}/s/${data.shortCode}`)
        } catch (error) {
            console.error('Error shortening URL:', error)
            // You can add a toast notification here
            alert(error instanceof Error ? error.message : 'Failed to shorten URL')
        } finally {
            setIsLoading(false)
        }
    }

    const copyToClipboard = () => {
        navigator.clipboard.writeText(shortenedUrl)
    }

    // New: fetch info about a short URL or code
    const handleFetchInfo = async () => {
        if (!infoInput) return
        setInfoLoading(true)
        setInfoError("")
        setUrlInfo(null)
        try {
            const res = await fetch('/api/shortener/info', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ shortUrl: infoInput }),
            })
            if (!res.ok) {
                const err = await res.json()
                throw new Error(err.error || 'Failed to fetch info')
            }
            const data = await res.json()
            setUrlInfo(data)
        } catch (e) {
            console.error(e)
            setInfoError(e instanceof Error ? e.message : 'Failed to fetch info')
        } finally {
            setInfoLoading(false)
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

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.2,
                delayChildren: 0.1,
            },
        },
    }

    const itemVariants = {
        hidden: { opacity: 0, y: 30 },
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
        <ThemeProvider>
            <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 relative overflow-hidden">
                {/* Enhanced Animated Background Elements */}
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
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
                        className="absolute w-80 h-80 bg-gradient-to-r from-blue-500/30 to-cyan-500/30 rounded-full blur-3xl right-0 bottom-0"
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
                    />
                    <div className="absolute inset-0 bg-[linear-gradient(rgba(59,130,246,0.1)_1px,transparent_1px),linear-gradient(90deg,rgba(59,130,246,0.1)_1px,transparent_1px)] bg-[size:100px_100px] [mask-image:radial-gradient(ellipse_80%_50%_at_50%_0%,#000_70%,transparent_110%)]" />
                </div>

                {/* Navigation - Same as Landing Page */}
                <motion.nav
                    className="relative z-10 flex items-center justify-between p-6 lg:px-8"
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                >
                    <Link href="/" className="flex items-center gap-3">
                        <motion.div
                            className="w-10 h-10 bg-gradient-to-br from-primary to-primary/80 rounded-xl flex items-center justify-center shadow-lg"
                            variants={pulseVariants}
                            animate="animate"
                        >
                            <Image
                                src="/email-craft-min.png"
                                alt="EmailCraft Logo"
                                width={20}
                                height={20}
                                className="h-10 w-10 rounded-xl"
                            />
                        </motion.div>
                        <div>
                            <h1 className="font-bold text-xl tracking-tight">EmailCraft</h1>
                            <p className="text-xs text-muted-foreground">AI Email Automation</p>
                        </div>
                    </Link>

                    {/* Desktop Navigation */}
                    <div className="hidden lg:flex items-center gap-4">
                        <Button variant="ghost" size="sm" asChild>
                            <Link href="https://github.com/kadacheahmedrami" target="_blank">
                                <Github className="h-4 w-4 mr-2" />
                                GitHub
                            </Link>
                        </Button>
                        <ThemeToggle />
                        <Button variant="outline" size="sm" onClick={goToChat}>
                            Start Building
                        </Button>
                        <Button variant="ghost" size="sm" onClick={goToProfile}>
                            <User className="h-4 w-4 mr-2" />
                            Profile
                        </Button>
                        <Button variant="ghost" size="sm">
                            <Link2 className="h-4 w-4 mr-2" />
                            Shortener
                        </Button>
                    </div>

                    {/* Mobile Navigation Toggle */}
                    <div className="flex lg:hidden items-center gap-2">
                        <ThemeToggle />
                        <Button variant="ghost" size="sm" onClick={toggleMobileMenu}>
                            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                        </Button>
                    </div>
                </motion.nav>

                {/* Mobile Menu Overlay */}
                <AnimatePresence>
                    {mobileMenuOpen && (
                        <motion.div
                            className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm lg:hidden"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={toggleMobileMenu}
                        >
                            <motion.div
                                className="fixed top-0 right-0 h-full w-80 bg-card border-l border-border shadow-2xl p-6"
                                initial={{ x: "100%" }}
                                animate={{ x: 0 }}
                                exit={{ x: "100%" }}
                                onClick={(e) => e.stopPropagation()}
                            >
                                <div className="flex items-center justify-between mb-8">
                                    <h2 className="text-lg font-semibold">Menu</h2>
                                    <Button variant="ghost" size="sm" onClick={toggleMobileMenu}>
                                        <X className="h-5 w-5" />
                                    </Button>
                                </div>

                                <div className="space-y-4">
                                    <Button
                                        className="w-full justify-start h-12"
                                        onClick={() => { goToChat(); toggleMobileMenu(); }}
                                    >
                                        Start Building
                                    </Button>
                                    <Button
                                        variant="outline"
                                        className="w-full justify-start h-12"
                                        onClick={() => { goToProfile(); toggleMobileMenu(); }}
                                    >
                                        <User className="h-4 w-4 mr-2" />
                                        Profile
                                    </Button>
                                    <Button variant="ghost" className="w-full justify-start h-12" asChild>
                                        <Link href="https://github.com/kadacheahmedrami" target="_blank">
                                            <Github className="h-4 w-4 mr-2" />
                                            GitHub
                                        </Link>
                                    </Button>
                                </div>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Main Content */}
                <main className="relative z-10 flex flex-col items-center justify-center min-h-[calc(100vh-300px)] px-6 py-12">
                    <motion.div
                        className="max-w-4xl mx-auto w-full"
                        variants={containerVariants}
                        initial="hidden"
                        animate="visible"
                    >
                        {/* Badge */}
                        <motion.div className="mb-8 text-center" variants={itemVariants}>
                            <Badge
                                variant="secondary"
                                className="px-6 py-3 text-sm font-medium bg-primary/10 text-primary border-primary/20 shadow-lg backdrop-blur-sm"
                            >
                                <Link2 className="h-4 w-4 mr-2" />
                                URL Shortener
                            </Badge>
                        </motion.div>

                        {/* Main Heading */}
                        <motion.div className="mb-12 space-y-6 text-center" variants={itemVariants}>
                            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight">
                                <span className="bg-gradient-to-r from-foreground via-foreground to-foreground/70 bg-clip-text text-transparent">
                                    Shorten Your
                                </span>
                                <br />
                                <span className="bg-gradient-to-r from-primary via-blue-500 to-purple-500 bg-clip-text text-transparent">
                                    Links Instantly
                                </span>
                            </h1>
                            <p className="text-lg sm:text-xl md:text-2xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
                                Transform long URLs into short, shareable links. Track clicks and manage your links with ease.
                            </p>
                        </motion.div>

                        {/* URL Shortener Card */}
                        <motion.div variants={itemVariants}>
                            <Card className="p-8 backdrop-blur-sm bg-card/50 border-2 shadow-2xl">
                                <div className="space-y-6">
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">Enter your long URL</label>
                                        <div className="flex gap-3">
                                            <Input
                                                type="url"
                                                placeholder="https://example.com/very/long/url/that/needs/shortening"
                                                value={url}
                                                onChange={(e) => setUrl(e.target.value)}
                                                className="flex-1 h-12"
                                            />
                                            <Button
                                                onClick={handleShorten}
                                                disabled={!url || isLoading}
                                                size="lg"
                                                className="px-8 bg-gradient-to-r from-primary to-blue-600 hover:from-primary/90 hover:to-blue-600/90"
                                            >
                                                {isLoading ? "Shortening..." : "Shorten"}
                                                <ArrowRight className="h-4 w-4 ml-2" />
                                            </Button>
                                        </div>
                                    </div>

                                    {shortenedUrl && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            className="p-4 rounded-lg bg-primary/5 border border-primary/20"
                                        >
                                            <label className="text-sm font-medium text-muted-foreground mb-2 block">
                                                Your shortened URL
                                            </label>
                                            <div className="flex items-center gap-3">
                                                <div className="flex-1 p-3 rounded-md bg-background border font-mono text-sm">
                                                    {shortenedUrl}
                                                </div>
                                                <Button
                                                    variant="outline"
                                                    size="icon"
                                                    onClick={copyToClipboard}
                                                    className="h-10 w-10"
                                                >
                                                    <Copy className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    size="icon"
                                                    asChild
                                                    className="h-10 w-10"
                                                >
                                                    <a href={shortenedUrl} target="_blank" rel="noopener noreferrer">
                                                        <ExternalLink className="h-4 w-4" />
                                                    </a>
                                                </Button>
                                            </div>
                                        </motion.div>
                                    )}
                                </div>
                            </Card>
                        </motion.div>

                        {/* New: Info Lookup Card */}
                        <motion.div variants={itemVariants} className="mt-8">
                            <Card className="p-8 backdrop-blur-sm bg-card/50 border-2 shadow-xl">
                                <div className="space-y-6">
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">Paste a shortened URL or code to view details</label>
                                        <div className="flex gap-3">
                                            <Input
                                                type="text"
                                                placeholder="https://yourdomain.com/s/abc123 or abc123"
                                                value={infoInput}
                                                onChange={(e) => setInfoInput(e.target.value)}
                                                className="flex-1 h-12"
                                            />
                                            <Button
                                                onClick={handleFetchInfo}
                                                disabled={!infoInput || infoLoading}
                                                size="lg"
                                                className="px-8"
                                            >
                                                {infoLoading ? 'Fetching...' : 'Get Info'}
                                            </Button>
                                        </div>
                                        {infoError && (
                                            <p className="text-sm text-destructive mt-2">{infoError}</p>
                                        )}
                                    </div>

                                    {urlInfo && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            className="p-4 rounded-lg bg-primary/5 border border-primary/20"
                                        >
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                                                <div>
                                                    <span className="text-muted-foreground">Short code</span>
                                                    <p className="font-mono">{urlInfo.shortCode}</p>
                                                </div>
                                                <div>
                                                    <span className="text-muted-foreground">Clicks</span>
                                                    <p className="font-semibold">{urlInfo.clicks}</p>
                                                </div>
                                                <div className="sm:col-span-2">
                                                    <span className="text-muted-foreground">Original URL</span>
                                                    <a href={urlInfo.originalUrl} target="_blank" rel="noopener noreferrer" className="block truncate text-primary hover:underline">
                                                        {urlInfo.originalUrl}
                                                    </a>
                                                </div>
                                                <div>
                                                    <span className="text-muted-foreground">Created</span>
                                                    <p>{new Date(urlInfo.createdAt).toLocaleString()}</p>
                                                </div>
                                                <div>
                                                    <span className="text-muted-foreground">Last updated</span>
                                                    <p>{new Date(urlInfo.updatedAt).toLocaleString()}</p>
                                                </div>
                                            </div>
                                        </motion.div>
                                    )}
                                </div>
                            </Card>
                        </motion.div>

                        {/* Stats */}
                        <motion.div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-12" variants={containerVariants}>
                            {[
                                { icon: "🔗", number: "1M+", label: "Links Shortened" },
                                { icon: "⚡", number: "< 1s", label: "Processing Time" },
                                { icon: "🌍", number: "Global", label: "CDN Network" },
                            ].map((stat, index) => (
                                <motion.div
                                    key={index}
                                    className="text-center p-6 rounded-2xl bg-card/50 backdrop-blur border border-border/50 hover:border-primary/30 transition-all duration-300 hover:shadow-lg"
                                    variants={itemVariants}
                                    whileHover={{ y: -5 }}
                                >
                                    <div className="text-3xl sm:text-4xl mb-2">{stat.icon}</div>
                                    <div className="text-3xl sm:text-4xl font-bold text-primary mb-2">{stat.number}</div>
                                    <div className="text-sm text-muted-foreground">{stat.label}</div>
                                </motion.div>
                            ))}
                        </motion.div>
                    </motion.div>
                </main>

                {/* Footer - Same as Landing Page */}
                <footer className="relative z-10 border-t border-border/50 bg-card/30 backdrop-blur mt-12">
                    <div className="max-w-6xl mx-auto px-6 py-8">
                        <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 bg-gradient-to-br from-primary to-primary/80 rounded-lg flex items-center justify-center">
                                    <Mail className="h-4 w-4 text-primary-foreground" />
                                </div>
                                <div className="text-center lg:text-left">
                                    <span className="font-semibold text-sm">EmailCraft</span>
                                    <p className="text-xs text-muted-foreground">© 2024 EmailCraft. All rights reserved.</p>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-center gap-4 lg:gap-6">
                                <Button variant="ghost" size="sm" asChild>
                                    <a href="/privacy" className="text-sm font-medium hover:text-primary">
                                        Politique de confidentialité
                                    </a>
                                </Button>
                                <Button variant="ghost" size="sm" asChild>
                                    <a href="/terms" className="text-sm font-medium hover:text-primary">
                                        Terms of Service
                                    </a>
                                </Button>
                                <div className="w-px h-4 bg-border hidden sm:block"></div>
                                <Button variant="ghost" size="sm" asChild>
                                    <Link href="https://x.com/ahmedramiK38823" target="_blank" rel="noopener noreferrer">
                                        <Twitter className="h-4 w-4 mr-1" />
                                        Twitter
                                    </Link>
                                </Button>
                                <Button variant="ghost" size="sm" asChild>
                                    <Link href="https://github.com/kadacheahmedrami" target="_blank" rel="noopener noreferrer">
                                        <Github className="h-4 w-4 mr-1" />
                                        GitHub
                                    </Link>
                                </Button>
                            </div>
                        </div>

                        <div className="mt-6 pt-6 border-t border-border/30 text-center">
                            <p className="text-xs text-muted-foreground">
                                AI-powered email template generator. Create professional emails in seconds.
                            </p>
                        </div>
                    </div>
                </footer>
            </div>
        </ThemeProvider>
    )
}