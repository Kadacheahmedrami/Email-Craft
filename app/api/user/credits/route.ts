// =======================
// Enhanced /api/user - Get user subscription info
// Supports FREE, PRO, and ENTERPRISE plans with automatic plan transitions
// Handles upgrades (immediate) and downgrades (scheduled) automatically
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
        isPro: true,
        isEnterprise: true,
        planType: true,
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

    // Process any pending plan transitions and get the effective plan
    const { effectivePlan, planUpdated } = await processUserPlanTransitions(session.user.id, user)

    // Refresh user data if plan was updated
    let currentUser = user
    if (planUpdated) {
      const refreshedUser = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: {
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
      
      if (!refreshedUser) {
        return NextResponse.json({ error: "User not found after update" }, { status: 404 })
      }
      
      currentUser = refreshedUser
    }

    return NextResponse.json({
      success: true,
      data: {
        isPro: effectivePlan === "PRO",
        isEnterprise: effectivePlan === "ENTERPRISE",
        planType: effectivePlan,
        subscriptionEndsAt: currentUser.subscriptionEndsAt,
        activeSubscription: currentUser.subscriptions?.[0] || null,
        planTransitioned: planUpdated, // Let frontend know if plan changed
      },
    })
  } catch (error) {
    console.error("Error fetching user info:", error)
    return NextResponse.json({ error: "Failed to fetch user info" }, { status: 500 })
  }
}

/**
 * Process any pending plan transitions for a user and return the effective plan
 * This handles:
 * 1. Scheduled downgrades that should now take effect
 * 2. Expired subscriptions that should downgrade user to FREE
 * 3. Multiple overlapping subscriptions
 */
async function processUserPlanTransitions(userId: string, user: any): Promise<{
  effectivePlan: "FREE" | "PRO" | "ENTERPRISE",
  planUpdated: boolean
}> {
  const now = new Date()
  let planUpdated = false
  
  // Get all active subscriptions ordered by importance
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

  // Determine what the user's plan should be based on active subscriptions
  const targetPlan = await determineTargetPlan(activeSubscriptions, now)
  
  console.log(`🔍 Plan check for user ${userId}: Current=${user.planType}, Target=${targetPlan}, SubsEndsAt=${user.subscriptionEndsAt}`)

  // Check if we need to transition the user's plan
  if (user.planType !== targetPlan) {
    const shouldTransition = await shouldTransitionUserPlan(user, targetPlan, activeSubscriptions, now)
    
    if (shouldTransition) {
      console.log(`🔄 Transitioning user ${userId}: ${user.planType} → ${targetPlan}`)
      
      // Update user's plan
      await prisma.user.update({
        where: { id: userId },
        data: {
          planType: targetPlan,
          isPro: targetPlan === "PRO",
          isEnterprise: targetPlan === "ENTERPRISE",
          subscriptionEndsAt: getNextSubscriptionEndDate(activeSubscriptions, now),
        },
      })
      
      planUpdated = true
      
      // Clean up any expired subscriptions
      await cleanupExpiredSubscriptions(userId, now)
    }
  }

  return {
    effectivePlan: planUpdated ? targetPlan : user.planType,
    planUpdated
  }
}

/**
 * Determine what plan the user should have based on their active subscriptions
 */
async function determineTargetPlan(
  activeSubscriptions: any[], 
  now: Date
): Promise<"FREE" | "PRO" | "ENTERPRISE"> {
  // Filter out expired subscriptions
  const validSubscriptions = activeSubscriptions.filter(sub => 
    new Date(sub.currentPeriodEnd) > now
  )

  if (validSubscriptions.length === 0) {
    return "FREE"
  }

  // Find the highest plan level among valid subscriptions
  const planHierarchy = { "FREE": 0, "PRO": 1, "ENTERPRISE": 2 }
  let highestPlan: "FREE" | "PRO" | "ENTERPRISE" = "FREE"
  
  for (const sub of validSubscriptions) {
    const subPlanLevel = planHierarchy[sub.planType as keyof typeof planHierarchy] || 0
    const currentHighestLevel = planHierarchy[highestPlan as keyof typeof planHierarchy] || 0
    
    if (subPlanLevel > currentHighestLevel) {
      highestPlan = sub.planType
    }
  }

  return highestPlan
}

/**
 * Determine if we should transition the user's plan now
 * This handles the logic for scheduled downgrades
 */
async function shouldTransitionUserPlan(
  user: any, 
  targetPlan: "FREE" | "PRO" | "ENTERPRISE",
  activeSubscriptions: any[],
  now: Date
): Promise<boolean> {
  const planHierarchy = { "FREE": 0, "PRO": 1, "ENTERPRISE": 2 }
  const currentPlanLevel = planHierarchy[user.planType as keyof typeof planHierarchy] || 0
  const targetPlanLevel = planHierarchy[targetPlan as keyof typeof planHierarchy] || 0
  
  // Always transition to higher plans immediately (upgrades)
  if (targetPlanLevel > currentPlanLevel) {
    console.log(`🚀 Upgrade detected: ${user.planType} → ${targetPlan}`)
    return true
  }
  
  // For downgrades, check if the current subscription period has ended
  if (targetPlanLevel < currentPlanLevel) {
    const subscriptionEndsAt = user.subscriptionEndsAt ? new Date(user.subscriptionEndsAt) : null
    
    if (!subscriptionEndsAt || subscriptionEndsAt <= now) {
      console.log(`⏳ Downgrade period ended: ${user.planType} → ${targetPlan}`)
      return true
    } else {
      console.log(`⏳ Downgrade scheduled: ${user.planType} → ${targetPlan} (waiting until ${subscriptionEndsAt})`)
      return false
    }
  }
  
  // No plan change needed
  return false
}

/**
 * Get the next subscription end date from active subscriptions
 */
function getNextSubscriptionEndDate(activeSubscriptions: any[], now: Date): Date | null {
  const validSubscriptions = activeSubscriptions.filter(sub => 
    new Date(sub.currentPeriodEnd) > now
  )
  
  if (validSubscriptions.length === 0) {
    return null
  }
  
  // Return the latest end date
  const sortedSubs = validSubscriptions.sort((a, b) => 
    new Date(b.currentPeriodEnd).getTime() - new Date(a.currentPeriodEnd).getTime()
  )
  
  return new Date(sortedSubs[0].currentPeriodEnd)
}

/**
 * Clean up expired subscriptions by marking them as expired
 */
async function cleanupExpiredSubscriptions(userId: string, now: Date): Promise<void> {
  const expiredCount = await prisma.subscription.updateMany({
    where: {
      userId,
      status: "ACTIVE",
      currentPeriodEnd: {
        lte: now
      }
    },
    data: {
      status: "EXPIRED"
    }
  })
  
  if (expiredCount.count > 0) {
    console.log(`🧹 Cleaned up ${expiredCount.count} expired subscriptions for user ${userId}`)
  }
}