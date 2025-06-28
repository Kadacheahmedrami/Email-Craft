import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  preload: true,
  variable: "--font-inter",
})

export const metadata: Metadata = {
  metadataBase: new URL("https://email-craft.vercel.app"),
  title: {
    default: "EmailCraft - AI Email Template Generator",
    template: "%s | EmailCraft",
  },
  description: "Create stunning, responsive email templates with AI assistance",
  applicationName: "EmailCraft",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning className={inter.variable}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="icon" href="/email-craft.ico" sizes="any" />
        <meta name="theme-color" content="#3b82f6" />
        {/* Google site verification */}
        <meta name="google-site-verification" content="PHP9rozNzJMtlM__mQUWnvItliUXOrftPSxOo1y1GSc" />
      </head>
      <body className={inter.className}>{children}</body>
    </html>
  )
}
