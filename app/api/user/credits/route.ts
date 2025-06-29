// =======================
// Enhanced /api/user/credits - Get user credits and subscription info with optional deduction
// Supports FREE, PRO, and ENTERPRISE plans with simplified upgrade/downgrade logic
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
        isEnterprise: true,
        planType: true,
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

    // Get the effective plan type (handles downgrades that haven't taken effect yet)
    const effectivePlan = await getEffectivePlanType(session.user.id, user)

    // Check if we need to refill daily credits
    const now = new Date()
    const lastRefill = user.lastCreditRefill
    const shouldRefill = !lastRefill || 
      (now.getTime() - lastRefill.getTime()) >= 24 * 60 * 60 * 1000

    if (shouldRefill) {
      // Determine daily credits based on EFFECTIVE plan type (not just stored plan)
      let dailyCredits = 3 // Default for FREE
      
      if (effectivePlan === "ENTERPRISE") {
        dailyCredits = 100 // Enterprise gets 100 daily credits
      } else if (effectivePlan === "PRO") {
        dailyCredits = 10 // Pro gets 10 daily credits
      }
      
      console.log(`💳 Daily credit refill: User ${session.user.id} getting ${dailyCredits} credits (Plan: ${effectivePlan})`)
      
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
        isPro: effectivePlan === "PRO",
        isEnterprise: effectivePlan === "ENTERPRISE",
        planType: effectivePlan,
        actualPlanType: user.planType, // Show stored plan type for debugging
        subscriptionEndsAt: user.subscriptionEndsAt,
        activeSubscription: user.subscriptions[0] || null,
        pendingPlanChange: effectivePlan !== user.planType, // Indicate if there's a pending change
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
        isEnterprise: true,
        planType: true,
        lastCreditRefill: true,
        subscriptionEndsAt: true,
        subscriptions: {
          where: { status: "ACTIVE" },
          orderBy: { createdAt: "desc" },
        },
      },
    })

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Get the effective plan type for accurate feature access
    const effectivePlan = await getEffectivePlanType(session.user.id, user)

    // Check if user has enough credits
    if (user.credits < amount) {
      return NextResponse.json({ 
        error: "Insufficient credits",
        data: {
          credits: user.credits,
          isPro: effectivePlan === "PRO",
          isEnterprise: effectivePlan === "ENTERPRISE",
          planType: effectivePlan,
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
        isEnterprise: true,
        planType: true,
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
        isPro: effectivePlan === "PRO",
        isEnterprise: effectivePlan === "ENTERPRISE",
        planType: effectivePlan,
        actualPlanType: updatedUser.planType, // Show stored plan type for debugging
        subscriptionEndsAt: updatedUser.subscriptionEndsAt,
        activeSubscription: updatedUser.subscriptions[0] || null,
        deducted: amount,
        pendingPlanChange: effectivePlan !== updatedUser.planType,
      },
    })
  } catch (error) {
    console.error("Error deducting credits:", error)
    return NextResponse.json({ error: "Failed to deduct credits" }, { status: 500 })
  }
}

/**
 * Get the effective plan type for a user, considering:
 * 1. Upgrades: Immediate access (use current stored plan)
 * 2. Downgrades: Keep current plan until subscription expires, then use new plan
 * 3. Multiple subscriptions: Handle overlapping subscriptions properly
 */
async function getEffectivePlanType(userId: string, user: any): Promise<"FREE" | "PRO" | "ENTERPRISE"> {
  const now = new Date()
  
  // Get all active subscriptions ordered by end date
  const activeSubscriptions = await prisma.subscription.findMany({
    where: {
      userId,
      status: "ACTIVE",
    },
    orderBy: [
      { currentPeriodEnd: 'desc' }, // Latest end date first
      { createdAt: 'desc' }         // Most recent subscription first
    ]
  })

  if (activeSubscriptions.length === 0) {
    // No active subscriptions - user should be FREE
    return "FREE"
  }

  // Check if user has subscriptions that haven't expired yet
  const nonExpiredSubs = activeSubscriptions.filter(sub => 
    new Date(sub.currentPeriodEnd) > now
  )

  if (nonExpiredSubs.length === 0) {
    // All subscriptions have expired - user should be FREE
    return "FREE"
  }

  // Find the highest plan level that's currently valid
  let effectivePlan: "FREE" | "PRO" | "ENTERPRISE" = "FREE"
  
  for (const sub of nonExpiredSubs) {
    if (sub.planType === "ENTERPRISE") {
      effectivePlan = "ENTERPRISE"
      break // Enterprise is highest, no need to check further
    } else if (sub.planType === "PRO" && effectivePlan === "FREE") {
      effectivePlan = "PRO"
    }
  }

  // For downgrades: if user's stored plan is higher than subscription plan,
  // keep the stored plan until subscription expires
  const planHierarchy = { "FREE": 0, "PRO": 1, "ENTERPRISE": 2 }
  const storedPlanLevel = planHierarchy[user.planType as keyof typeof planHierarchy] || 0
  const subscriptionPlanLevel = planHierarchy[effectivePlan as keyof typeof planHierarchy] || 0
  
  // If stored plan is higher and subscription hasn't expired, keep stored plan
  if (storedPlanLevel > subscriptionPlanLevel && user.subscriptionEndsAt && new Date(user.subscriptionEndsAt) > now) {
    console.log(`⏳ Downgrade pending: User keeping ${user.planType} until ${user.subscriptionEndsAt}, then ${effectivePlan}`)
    return user.planType as "FREE" | "PRO" | "ENTERPRISE"
  }

  console.log(`📊 Effective plan for user ${userId}: ${effectivePlan} (stored: ${user.planType})`)
  return effectivePlan
}