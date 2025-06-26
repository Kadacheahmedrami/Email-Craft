// =======================
// 1. GET /api/user/credits - Get user credits and subscription info
// =======================
import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        credits: true,
        isPro: true,
        lastCreditRefill: true,
        subscriptionEndsAt: true,
        subscriptions: {
          where: { status: "ACTIVE" },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    })

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Check if we need to refill daily credits
    const now = new Date()
    const lastRefill = user.lastCreditRefill
    const shouldRefill = !lastRefill || 
      (now.getTime() - lastRefill.getTime()) >= 24 * 60 * 60 * 1000

    if (shouldRefill) {
      const dailyCredits = user.isPro ? 10 : 3
      
      // SET credits to daily amount (don't accumulate)
      await prisma.user.update({
        where: { id: session.user.id },
        data: {
          credits: dailyCredits,
          lastCreditRefill: now,
        },
      })

      user.credits = dailyCredits
    }

    return NextResponse.json({
      success: true,
      data: {
        credits: user.credits,
        isPro: user.isPro,
        subscriptionEndsAt: user.subscriptionEndsAt,
        activeSubscription: user.subscriptions[0] || null,
      },
    })
  } catch (error) {
    console.error("Error fetching user credits:", error)
    return NextResponse.json({ error: "Failed to fetch credits" }, { status: 500 })
  }
}