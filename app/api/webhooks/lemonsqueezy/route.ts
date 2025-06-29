import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import crypto from "crypto"

// Types for better type safety
interface LemonSqueezyWebhookEvent {
  meta: {
    event_name: string
    custom_data?: Record<string, any>
  }
  data: {
    id: string
    attributes: Record<string, any>
  }
}

// Webhook idempotency store (in production, use Redis)
const processedWebhooks = new Set<string>()

export async function POST(req: NextRequest) {
  const startTime = Date.now()
  let webhookId: string | null = null
  
  try {
    const body = await req.text()
    const signature = req.headers.get("x-signature")

    // Verify signature
    if (!signature || !verifyWebhookSignature(body, signature)) {
      console.error("❌ Invalid webhook signature")
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 })
    }

    const event: LemonSqueezyWebhookEvent = JSON.parse(body)
    const eventName = event.meta?.event_name
    const eventData = event.data

    if (!eventName || !eventData?.id) {
      return NextResponse.json({ error: "Invalid webhook data" }, { status: 400 })
    }

    // Create idempotency key
    webhookId = `${eventName}_${eventData.id}_${crypto.createHash('md5').update(body).digest('hex').slice(0, 8)}`
    
    // Check for duplicate webhook
    if (processedWebhooks.has(webhookId)) {
      console.log(`⚠️ Duplicate webhook ignored: ${webhookId}`)
      return NextResponse.json({ success: true, duplicate: true })
    }

    console.log(`🎯 Processing webhook: ${eventName} (${webhookId})`)

    // Process webhook in transaction for atomicity
    const result = await prisma.$transaction(async (tx) => {
      switch (eventName) {
        case "subscription_created":
        case "subscription_updated":
          return await handleSubscriptionEvent(tx, eventData)
        
        case "subscription_cancelled":
        case "subscription_expired":
          return await handleSubscriptionCancellation(tx, eventData)
        
        case "order_created":
          return await handleOrderCreated(tx, eventData)
        
        default:
          console.log(`⚠️ Unhandled webhook: ${eventName}`)
          return { success: true, unhandled: true }
      }
    })

    // Mark webhook as processed
    processedWebhooks.add(webhookId)
    
    console.log(`✅ Webhook processed successfully in ${Date.now() - startTime}ms`)
    return NextResponse.json({ success: true, ...result })
    
  } catch (error) {
    console.error(`❌ Webhook error (${webhookId}):`, error)
    return NextResponse.json({ 
      error: "Webhook processing failed",
      webhookId 
    }, { status: 500 })
  }
}

function verifyWebhookSignature(body: string, signature: string): boolean {
  const secret = process.env.LEMONSQUEEZY_WEBHOOK_SECRET
  if (!secret) return false

  const hmac = crypto.createHmac("sha256", secret)
  hmac.update(body, "utf8")
  const digest = hmac.digest("hex")
  
  const cleanSignature = signature.replace("sha256=", "")
  return crypto.timingSafeEqual(
    Buffer.from(digest, "hex"),
    Buffer.from(cleanSignature, "hex")
  )
}

// Simplified subscription handling - no proration, just immediate upgrades and scheduled downgrades
async function handleSubscriptionEvent(tx: any, subscriptionData: any) {
  const attributes = subscriptionData.attributes
  const customData = attributes.custom || {}
  const userId = customData.user_id

  if (!userId) {
    throw new Error("Missing user_id in subscription webhook")
  }

  // Get current user and subscription state
  const currentUser = await tx.user.findUnique({
    where: { id: userId },
    include: {
      subscriptions: {
        where: { status: "ACTIVE" },
        orderBy: { currentPeriodEnd: 'desc' }
      }
    }
  })

  if (!currentUser) {
    throw new Error(`User not found: ${userId}`)
  }

  const newPlanType = determinePlanType(attributes.product_name, customData)
  if (!newPlanType) {
    throw new Error(`Could not determine plan type for product: ${attributes.product_name}`)
  }

  const subscriptionStatus = mapLemonSqueezyStatus(attributes.status)
  const isActive = subscriptionStatus === "ACTIVE"

  // Check if this is a plan change
  const currentActiveSub = currentUser.subscriptions[0]
  const isUpgrade = currentActiveSub && isActive && isPlanUpgrade(currentActiveSub.planType, newPlanType)
  const isDowngrade = currentActiveSub && isActive && isPlanDowngrade(currentActiveSub.planType, newPlanType)

  console.log(`📊 Plan change detected: ${currentActiveSub?.planType || 'NONE'} → ${newPlanType} (Upgrade: ${isUpgrade}, Downgrade: ${isDowngrade})`)

  // Upsert subscription
  const subscription = await tx.subscription.upsert({
    where: { lemonSqueezyId: subscriptionData.id },
    update: {
      status: subscriptionStatus,
      planType: newPlanType,
      price: Math.round(attributes.subtotal * 100),
      currentPeriodStart: new Date(attributes.current_period_start),
      currentPeriodEnd: new Date(attributes.current_period_end),
      cancelAtPeriodEnd: attributes.cancel_at_period_end || false,
    },
    create: {
      userId,
      lemonSqueezyId: subscriptionData.id,
      status: subscriptionStatus,
      planName: attributes.product_name || "Unknown Plan",
      planType: newPlanType,
      price: Math.round(attributes.subtotal * 100),
      currency: attributes.currency || "USD",
      currentPeriodStart: new Date(attributes.current_period_start),
      currentPeriodEnd: new Date(attributes.current_period_end),
      cancelAtPeriodEnd: false,
    },
  })

  if (isActive) {
    if (isUpgrade) {
      // 🚀 UPGRADE: Immediate access + cancel old subscription
      console.log("🚀 Processing upgrade - immediate access granted")
      
      // Cancel all other active subscriptions immediately
      await tx.subscription.updateMany({
        where: {
          userId,
          status: "ACTIVE",
          id: { not: subscription.id }
        },
        data: { 
          status: "CANCELLED",
          cancelAtPeriodEnd: true
        }
      })

      // Grant immediate access to new plan
      await tx.user.update({
        where: { id: userId },
        data: {
          planType: newPlanType,
          isPro: newPlanType === "PRO",
          isEnterprise: newPlanType === "ENTERPRISE",
          subscriptionEndsAt: subscription.currentPeriodEnd,
          lemonSqueezyCustomerId: String(attributes.customer_id),
        }
      })

    } else if (isDowngrade) {
      // ⏳ DOWNGRADE: Keep current plan, schedule downgrade for end of period
      console.log("⏳ Processing downgrade - keeping current plan until period ends")
      
      // Keep user on current plan until their paid period expires
      // The new subscription exists but user keeps current benefits
      // DON'T update user plan type yet - keep existing one
      
      await tx.user.update({
        where: { id: userId },
        data: {
          // Keep current planType, isPro, isEnterprise unchanged
          subscriptionEndsAt: currentActiveSub.currentPeriodEnd, // Keep current end date
          lemonSqueezyCustomerId: String(attributes.customer_id),
        }
      })

      // Mark the old subscription to end at its natural period
      // The new (downgraded) subscription will become active then
      
    } else {
      // New subscription or same plan renewal
      console.log("🔄 Processing new subscription or renewal")
      
      // Cancel overlapping subscriptions
      await tx.subscription.updateMany({
        where: {
          userId,
          status: "ACTIVE",
          id: { not: subscription.id }
        },
        data: { status: "CANCELLED" }
      })

      // Update user with new plan
      await tx.user.update({
        where: { id: userId },
        data: {
          planType: newPlanType,
          isPro: newPlanType === "PRO",
          isEnterprise: newPlanType === "ENTERPRISE",
          subscriptionEndsAt: subscription.currentPeriodEnd,
          lemonSqueezyCustomerId: String(attributes.customer_id),
        }
      })
    }
  } else {
    // Inactive subscription - downgrade user if no other active subs
    const otherActiveSubs = await tx.subscription.count({
      where: {
        userId,
        status: "ACTIVE",
        id: { not: subscription.id }
      }
    })

    if (otherActiveSubs === 0) {
      await tx.user.update({
        where: { id: userId },
        data: {
          planType: "FREE",
          isPro: false,
          isEnterprise: false,
        }
      })
    }
  }

  return { 
    subscription: subscription.id, 
    action: isUpgrade ? "upgrade" : isDowngrade ? "downgrade_scheduled" : "normal",
    planChange: `${currentActiveSub?.planType || 'NONE'} → ${newPlanType}`
  }
}

async function handleSubscriptionCancellation(tx: any, subscriptionData: any) {
  const attributes = subscriptionData.attributes
  const customData = attributes.custom || {}
  const userId = customData.user_id

  if (!userId) {
    throw new Error("Missing user_id in cancellation webhook")
  }

  const subscriptionStatus = mapLemonSqueezyStatus(attributes.status)
  
  await tx.subscription.update({
    where: { lemonSqueezyId: subscriptionData.id },
    data: {
      status: subscriptionStatus,
      cancelAtPeriodEnd: true,
    },
  })

  // If immediately cancelled/expired, downgrade user
  if (subscriptionStatus === "CANCELLED" || subscriptionStatus === "EXPIRED") {
    // Check for other active subscriptions before downgrading
    const activeSubs = await tx.subscription.count({
      where: {
        userId,
        status: "ACTIVE",
        lemonSqueezyId: { not: subscriptionData.id }
      }
    })

    if (activeSubs === 0) {
      await tx.user.update({
        where: { id: userId },
        data: { 
          isPro: false,
          isEnterprise: false,
          planType: "FREE"
        },
      })
    }
  }

  return { cancelled: true, immediate: subscriptionStatus === "CANCELLED" }
}

async function handleOrderCreated(tx: any, orderData: any) {
  const attributes = orderData.attributes
  const customData = attributes.custom || {}
  const userId = customData.user_id || await findUserByEmail(tx, attributes.user_email)
  
  if (!userId) {    
    console.log("⚠️ No user found for order, skipping")
    return { skipped: true }
  }

  const price = Math.round((attributes.subtotal || attributes.total || 0) )
  const isPaid = attributes.status === "paid"
  
  // Handle credit pack orders
  if (customData.type === "credit_pack") {
    const creditsGranted = parseInt(customData.credits) || 0
    
    const purchase = await tx.purchase.create({
      data: {
        userId,
        lemonSqueezyId: orderData.id,
        type: "CREDIT_PACK",
        productName: attributes.first_order_item?.product_name || "Credit Pack",
        creditsGranted,
        price,
        currency: attributes.currency || "USD",
        status: mapOrderStatus(attributes.status),
        completedAt: isPaid ? new Date() : null,
      },
    })

    // Only grant credits if payment is completed
    if (isPaid && creditsGranted > 0) {
      await tx.user.update({
        where: { id: userId },
        data: {
          credits: { increment: creditsGranted },
          lastCreditRefill: new Date(),
        },
      })
    }

    return { purchase: purchase.id, creditsGranted: isPaid ? creditsGranted : 0 }
  }

  // Handle subscription orders (one-time purchases)
  const productName = attributes.first_order_item?.product_name || ""
  const planType = determinePlanType(productName, customData)
  
  if (!planType) {
    console.log("⚠️ Could not determine plan type for order")
    return { skipped: true }
  }

  const purchase = await tx.purchase.create({
    data: {
      userId,
      lemonSqueezyId: orderData.id,
      type: "SUBSCRIPTION",
      productName,
      planType,
      creditsGranted: 0,
      price,
      currency: attributes.currency || "USD",
      status: mapOrderStatus(attributes.status),
      completedAt: isPaid ? new Date() : null,
    },
  })

  // Process subscription if paid
  if (isPaid) {
    const currentUser = await tx.user.findUnique({
      where: { id: userId },
      include: {
        subscriptions: {
          where: { status: "ACTIVE" },
          orderBy: { currentPeriodEnd: 'desc' }
        }
      }
    })

    const subscriptionDuration = getSubscriptionDuration(productName, customData)
    const subscriptionEndsAt = calculateSubscriptionEndDate(
      currentUser?.subscriptionEndsAt,
      subscriptionDuration
    )

    // Create new subscription for order-based subscriptions
    const newSubscription = await tx.subscription.create({
      data: {
        userId,
        lemonSqueezyId: `order_${orderData.id}`,
        status: "ACTIVE",
        planName: productName,
        planType,
        price,
        currency: attributes.currency || "USD",
        currentPeriodStart: new Date(),
        currentPeriodEnd: subscriptionEndsAt,
        cancelAtPeriodEnd: false,
      },
    })

    // Check if this is an upgrade or downgrade
    const currentActiveSub = currentUser?.subscriptions[0]
    const isUpgrade = currentActiveSub && isPlanUpgrade(currentActiveSub.planType, planType)
    const isDowngrade = currentActiveSub && isPlanDowngrade(currentActiveSub.planType, planType)
    
    console.log(`📊 Order plan change: ${currentActiveSub?.planType || 'NONE'} → ${planType} (Upgrade: ${isUpgrade}, Downgrade: ${isDowngrade})`)
    
    if (isUpgrade) {
      // 🚀 UPGRADE: Immediate access
      console.log("🚀 Order-based upgrade - immediate access granted")
      
      // Cancel existing subscriptions
      await tx.subscription.updateMany({
        where: {
          userId,
          status: "ACTIVE",
          id: { not: newSubscription.id }
        },
        data: { status: "CANCELLED" }
      })

      // Grant immediate access to new plan
      await tx.user.update({
        where: { id: userId },
        data: {
          isPro: planType === "PRO",
          isEnterprise: planType === "ENTERPRISE",
          planType,
          subscriptionEndsAt,
          lemonSqueezyCustomerId: String(attributes.customer_id),
        },
      })

      return { 
        purchase: purchase.id, 
        planType,
        action: "upgrade",
        planChange: `${currentActiveSub?.planType || 'NONE'} → ${planType}`
      }

    } else if (isDowngrade) {
      // ⏳ DOWNGRADE: Keep current plan, schedule downgrade for end of period
      console.log("⏳ Order-based downgrade - keeping current plan until period ends")
      
      // Keep user on current plan until their paid period expires
      // The new subscription exists but user keeps current benefits
      // DON'T update user plan type yet - keep existing one
      
      await tx.user.update({
        where: { id: userId },
        data: {
          // Keep current planType, isPro, isEnterprise unchanged
          subscriptionEndsAt: currentActiveSub.currentPeriodEnd, // Keep current end date
          lemonSqueezyCustomerId: String(attributes.customer_id),
        }
      })

      // Mark the old subscription to end at its natural period
      // The new (downgraded) subscription will become active then
      
      return { 
        purchase: purchase.id, 
        planType,
        action: "downgrade_scheduled",
        planChange: `${currentActiveSub?.planType || 'NONE'} → ${planType}`,
        scheduledFor: currentActiveSub.currentPeriodEnd
      }

    } else {
      // New subscription or same plan renewal
      console.log("🔄 Order-based new subscription or renewal")
      
      // Cancel overlapping subscriptions
      await tx.subscription.updateMany({
        where: {
          userId,
          status: "ACTIVE",
          id: { not: newSubscription.id }
        },
        data: { status: "CANCELLED" }
      })

      // Update user with new plan
      await tx.user.update({
        where: { id: userId },
        data: {
          isPro: planType === "PRO",
          isEnterprise: planType === "ENTERPRISE",
          planType,
          subscriptionEndsAt,
          lemonSqueezyCustomerId: String(attributes.customer_id),
        },
      })

      return { 
        purchase: purchase.id, 
        planType,
        action: "normal",
        planChange: `${currentActiveSub?.planType || 'NONE'} → ${planType}`
      }
    }
  }

  return { purchase: purchase.id, planType }
}

// Helper functions
function mapLemonSqueezyStatus(status: string): "ACTIVE" | "CANCELLED" | "EXPIRED" | "PAST_DUE" | "PAUSED" {
  switch (status?.toLowerCase()) {
    case "active": return "ACTIVE"
    case "cancelled": return "CANCELLED"
    case "expired": return "EXPIRED"
    case "past_due": return "PAST_DUE"
    case "paused": return "PAUSED"
    default: return "ACTIVE"
  }
}

function mapOrderStatus(status: string): "PENDING" | "COMPLETED" | "FAILED" | "REFUNDED" {
  switch (status?.toLowerCase()) {
    case "paid":
    case "completed": return "COMPLETED"
    case "pending":
    case "processing": return "PENDING"
    case "failed":
    case "cancelled": return "FAILED"
    case "refunded": return "REFUNDED"
    default: return "PENDING"
  }
}

function determinePlanType(productName: string, customData: any): "PRO" | "ENTERPRISE" | null {
  const planFromCustom = customData.plan_type?.toUpperCase()
  if (planFromCustom === "PRO" || planFromCustom === "ENTERPRISE") {
    return planFromCustom as "PRO" | "ENTERPRISE"
  }
  
  const productLower = productName?.toLowerCase() || ""
  if (productLower.includes("enterprise")) return "ENTERPRISE"
  if (productLower.includes("pro")) return "PRO"
  
  return null
}

function getSubscriptionDuration(productName: string, customData: any): number {
  if (customData?.duration_months) {
    return parseInt(customData.duration_months)
  }
  
  const productLower = productName?.toLowerCase() || ""
  if (productLower.includes("annual") || productLower.includes("yearly")) return 12
  if (productLower.includes("quarterly")) return 3
  return 1 // Default monthly
}

function calculateSubscriptionEndDate(currentEndDate: Date | null, monthsToAdd: number): Date {
  const now = new Date()
  const baseDate = (currentEndDate && currentEndDate > now) ? new Date(currentEndDate) : new Date()
  
  baseDate.setMonth(baseDate.getMonth() + monthsToAdd)
  return baseDate
}

// Plan comparison helpers
function isPlanUpgrade(currentPlan: string, newPlan: string): boolean {
  const planHierarchy = { "FREE": 0, "PRO": 1, "ENTERPRISE": 2 }
  return (planHierarchy[newPlan as keyof typeof planHierarchy] || 0) > 
         (planHierarchy[currentPlan as keyof typeof planHierarchy] || 0)
}

function isPlanDowngrade(currentPlan: string, newPlan: string): boolean {
  const planHierarchy = { "FREE": 0, "PRO": 1, "ENTERPRISE": 2 }
  return (planHierarchy[newPlan as keyof typeof planHierarchy] || 0) < 
         (planHierarchy[currentPlan as keyof typeof planHierarchy] || 0)
}

async function findUserByEmail(tx: any, email: string): Promise<string | null> {
  if (!email) return null
    
  const user = await tx.user.findUnique({
    where: { email },
    select: { id: true }
  })
  
  return user?.id || null
}