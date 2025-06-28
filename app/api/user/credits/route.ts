// =======================
// Enhanced /api/user/credits - Get user credits and subscription info with optional deduction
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

// POST method to deduct credits
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await req.json()
    const { amount = 1, action = "message" } = body

    // Validate amount
    if (typeof amount !== "number" || amount < 0) {
      return NextResponse.json({ error: "Invalid amount" }, { status: 400 })
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        credits: true,
        isPro: true,
        lastCreditRefill: true,
        subscriptionEndsAt: true,
      },
    })

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Check if user has enough credits
    if (user.credits < amount) {
      return NextResponse.json({ 
        error: "Insufficient credits",
        data: {
          credits: user.credits,
          isPro: user.isPro,
          required: amount
        }
      }, { status: 400 })
    }

    // Deduct credits
    const updatedUser = await prisma.user.update({
      where: { id: session.user.id },
      data: {
        credits: user.credits - amount,
      },
      select: {
        credits: true,
        isPro: true,
        subscriptionEndsAt: true,
        subscriptions: {
          where: { status: "ACTIVE" },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    })

    return NextResponse.json({
      success: true,
      data: {
        credits: updatedUser.credits,
        isPro: updatedUser.isPro,
        subscriptionEndsAt: updatedUser.subscriptionEndsAt,
        activeSubscription: updatedUser.subscriptions[0] || null,
        deducted: amount,
      },
    })
  } catch (error) {
    console.error("Error deducting credits:", error)
    return NextResponse.json({ error: "Failed to deduct credits" }, { status: 500 })
  }
}