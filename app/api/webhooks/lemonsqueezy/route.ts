// =======================
// Enhanced LemonSqueezy Webhook Handler
// =======================
import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import crypto from "crypto"

export async function POST(req: NextRequest) {
  console.log("=== WEBHOOK REQUEST START ===")
  
  try {
    // Log request headers
    console.log("Request headers:", {
      signature: req.headers.get("x-signature"),
      contentType: req.headers.get("content-type"),
      userAgent: req.headers.get("user-agent"),
    })

    const body = await req.text()
    console.log("Request body length:", body.length)
    console.log("Request body preview:", body.substring(0, 200) + "...")

    const signature = req.headers.get("x-signature")

    if (!signature) {
      console.error("❌ SIGNATURE MISSING: No x-signature header found")
      return NextResponse.json({ error: "No signature" }, { status: 401 })
    }

    console.log("✅ Signature found:", signature)

    // Verify webhook signature
    const secret = process.env.LEMONSQUEEZY_WEBHOOK_SECRET
    
    if (!secret) {
      console.error("❌ WEBHOOK SECRET MISSING: LEMONSQUEEZY_WEBHOOK_SECRET is not defined in environment variables")
      return NextResponse.json({ error: "Webhook secret not configured" }, { status: 500 })
    }

    console.log("✅ Webhook secret found (length):", secret.length)

    // Create HMAC
    const hmac = crypto.createHmac("sha256", secret)
    hmac.update(body, "utf8")
    const digest = Buffer.from(hmac.digest("hex"), "utf8")
    
    // Parse signature
    const cleanSignature = signature.replace("sha256=", "")
    const checksum = Buffer.from(cleanSignature, "utf8")

    console.log("Signature verification details:", {
      originalSignature: signature,
      cleanSignature: cleanSignature,
      digestLength: digest.length,
      checksumLength: checksum.length,
      digestPreview: digest.toString().substring(0, 20) + "...",
      checksumPreview: checksum.toString().substring(0, 20) + "...",
    })

    if (!crypto.timingSafeEqual(digest, checksum)) {
      console.error("❌ SIGNATURE VERIFICATION FAILED")
      console.error("Expected digest:", digest.toString())
      console.error("Received checksum:", checksum.toString())
      console.error("Body hash (for debugging):", crypto.createHash('sha256').update(body).digest('hex'))
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 })
    }

    console.log("✅ Signature verification successful")

    // Parse event data
    let event
    try {
      event = JSON.parse(body)
      console.log("✅ JSON parsing successful")
    } catch (parseError) {
      console.error("❌ JSON parsing failed:", parseError)
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
    }

    const eventName = event.meta?.event_name
    const eventData = event.data

    if (!eventName) {
      console.error("❌ No event name found in webhook data")
      console.log("Event structure:", JSON.stringify(event, null, 2))
      return NextResponse.json({ error: "No event name" }, { status: 400 })
    }

    console.log(`🎯 Processing webhook: ${eventName}`)
    console.log("Event data preview:", JSON.stringify(eventData, null, 2).substring(0, 500) + "...")

    switch (eventName) {
      case "subscription_created":
        console.log("🆕 Handling subscription creation...")
        await handleSubscriptionCreated(eventData)
        console.log("✅ Subscription creation handled successfully")
        break

      case "subscription_updated":
        console.log("🔄 Handling subscription update...")
        await handleSubscriptionUpdated(eventData)
        console.log("✅ Subscription update handled successfully")
        break

      case "subscription_cancelled":
      case "subscription_expired":
        console.log("❌ Handling subscription cancellation/expiry...")
        await handleSubscriptionCancellation(eventData)
        console.log("✅ Subscription cancellation handled successfully")
        break

      case "order_created":
        console.log("🛍️ Handling order creation...")
        await handleOrderCreated(eventData)
        console.log("✅ Order creation handled successfully")
        break

      case "subscription_payment_success":
        console.log("💳 Handling subscription payment success...")
        await handleSubscriptionPaymentSuccess(eventData)
        console.log("✅ Subscription payment success handled")
        break

      case "subscription_payment_failed":
        console.log("💸 Handling subscription payment failure...")
        await handleSubscriptionPaymentFailed(eventData)
        console.log("✅ Subscription payment failure handled")
        break

      default:
        console.log(`⚠️ Unhandled webhook event: ${eventName}`)
    }

    console.log("=== WEBHOOK REQUEST SUCCESS ===")
    return NextResponse.json({ success: true })
    
  } catch (error) {
    console.error("=== WEBHOOK REQUEST FAILED ===")
    console.error("❌ Webhook error:", error)
    console.error("Error stack:", error instanceof Error ? error.stack : "No stack trace")
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 })
  }
}

// ===============================
// HELPER FUNCTIONS
// ===============================

function determinePlanFromProduct(productName: string, customData: any) {
  const name = productName?.toLowerCase() || ""
  const customPlan = customData?.plan_type?.toLowerCase()

  console.log("Determining plan from:", { productName: name, customPlan })

  if (name.includes("enterprise") || customPlan === "enterprise") {
    return { planType: "ENTERPRISE", isPro: false, isEnterprise: true }
  } else if (name.includes("pro") || customPlan === "pro") {
    return { planType: "PRO", isPro: true, isEnterprise: false }
  }
  
  return { planType: "FREE", isPro: false, isEnterprise: false }
}

async function findUserForSubscription(subscriptionData: any): Promise<string | null> {
  console.log("🔍 Finding user for subscription...")
  
  // Method 1: Check custom data for user_id
  const customData = subscriptionData.attributes?.custom || {}
  if (customData.user_id) {
    console.log(`✅ Found user_id in custom data: ${customData.user_id}`)
    return customData.user_id
  }

  // Method 2: Check if we have customer email and can find user
  const customerEmail = subscriptionData.attributes?.customer_email
  if (customerEmail) {
    console.log(`🔍 Searching for user by email: ${customerEmail}`)
    const user = await prisma.user.findUnique({
      where: { email: customerEmail }
    })
    
    if (user) {
      console.log(`✅ Found user by email: ${user.id}`)
      return user.id
    }
  }

  // Method 3: Check existing subscription records
  const existingSubscription = await prisma.subscription.findUnique({
    where: { lemonSqueezyId: subscriptionData.id }
  })
  
  if (existingSubscription) {
    console.log(`✅ Found existing subscription: ${existingSubscription.userId}`)
    return existingSubscription.userId
  }

  console.error("❌ Could not determine user for subscription")
  console.log("Available data:", {
    customData,
    customerEmail,
    subscriptionId: subscriptionData.id
  })
  return null
}

function mapLemonSqueezyStatusToEnum(status: string): "ACTIVE" | "CANCELLED" | "EXPIRED" | "PAST_DUE" | "PAUSED" {
  switch (status?.toLowerCase()) {
    case "active":
      return "ACTIVE"
    case "cancelled":
      return "CANCELLED"
    case "expired":
      return "EXPIRED"
    case "past_due":
      return "PAST_DUE"
    case "paused":
      return "PAUSED"
    default:
      console.warn(`Unknown subscription status: ${status}, defaulting to CANCELLED`)
      return "CANCELLED"
  }
}

function mapOrderStatusToPurchaseStatus(lemonSqueezyStatus: string): "PENDING" | "COMPLETED" | "FAILED" | "REFUNDED" {
  switch (lemonSqueezyStatus?.toLowerCase()) {
    case "paid":
    case "completed":
      return "COMPLETED"
    case "pending":
    case "processing":
      return "PENDING"
    case "failed":
    case "cancelled":
      return "FAILED"
    case "refunded":
      return "REFUNDED"
    default:
      console.warn(`Unknown LemonSqueezy status: ${lemonSqueezyStatus}, defaulting to PENDING`)
      return "PENDING"
  }
}

// ===============================
// SUBSCRIPTION EVENT HANDLERS
// ===============================

async function handleSubscriptionCreated(subscriptionData: any) {
  try {
    console.log("🆕 Processing subscription_created...")
    
    const userId = await findUserForSubscription(subscriptionData)
    if (!userId) {
      console.error("❌ Cannot process subscription without user identification")
      return
    }

    const customData = subscriptionData.attributes?.custom || {}
    const planInfo = determinePlanFromProduct(
      subscriptionData.attributes?.product_name, 
      customData
    )

    const status = subscriptionData.attributes.status
    const isActive = status === "active"
    
    console.log("Subscription creation details:", {
      userId,
      planType: planInfo.planType,
      status,
      isActive,
      productName: subscriptionData.attributes?.product_name
    })

    // Create subscription record
    const subscription = await prisma.subscription.create({
      data: {
        userId: userId,
        lemonSqueezyId: subscriptionData.id,
        status: mapLemonSqueezyStatusToEnum(status),
        planName: subscriptionData.attributes.product_name || "Unknown Plan",
        planType: planInfo.planType as any,
        price: Math.round((subscriptionData.attributes.sub_total || 0) * 100),
        currency: subscriptionData.attributes.currency || "USD",
        currentPeriodStart: new Date(subscriptionData.attributes.current_period_start),
        currentPeriodEnd: new Date(subscriptionData.attributes.current_period_end),
        cancelAtPeriodEnd: subscriptionData.attributes.cancel_at_period_end || false,
      },
    })

    console.log("✅ Subscription created:", {
      id: subscription.id,
      lemonSqueezyId: subscription.lemonSqueezyId,
      status: subscription.status,
      planType: subscription.planType
    })

    // Update user plan status
    await updateUserPlanStatus(userId, planInfo, isActive, subscriptionData.attributes)

    // Create purchase record for tracking
    await prisma.purchase.create({
      data: {
        userId: userId,
        lemonSqueezyId: `sub_${subscriptionData.id}_initial`, // Unique identifier for initial subscription
        type: "SUBSCRIPTION",
        productName: subscriptionData.attributes.product_name || "Subscription",
        planType: planInfo.planType as any,
        creditsGranted: 0,
        price: Math.round((subscriptionData.attributes.sub_total || 0) * 100),
        currency: subscriptionData.attributes.currency || "USD",
        status: isActive ? "COMPLETED" : "PENDING",
        completedAt: isActive ? new Date() : null,
      },
    })

    console.log("✅ Purchase record created for new subscription")

  } catch (error) {
    console.error("❌ Error handling subscription_created:", error)
    console.error("Subscription data that caused error:", JSON.stringify(subscriptionData, null, 2))
    throw error
  }
}

async function handleSubscriptionUpdated(subscriptionData: any) {
  try {
    console.log("🔄 Processing subscription_updated...")
    
    const userId = await findUserForSubscription(subscriptionData)
    if (!userId) {
      console.error("❌ Cannot process subscription update without user identification")
      return
    }

    const customData = subscriptionData.attributes?.custom || {}
    const planInfo = determinePlanFromProduct(
      subscriptionData.attributes?.product_name, 
      customData
    )

    const status = subscriptionData.attributes.status
    const isActive = status === "active"
    
    console.log("Subscription update details:", {
      userId,
      planType: planInfo.planType,
      status,
      isActive,
      subscriptionId: subscriptionData.id
    })

    // Update subscription record
    const updatedSubscription = await prisma.subscription.update({
      where: { lemonSqueezyId: subscriptionData.id },
      data: {
        status: mapLemonSqueezyStatusToEnum(status),
        planType: planInfo.planType as any,
        planName: subscriptionData.attributes.product_name || "Unknown Plan",
        price: Math.round((subscriptionData.attributes.sub_total || 0) * 100),
        currentPeriodStart: new Date(subscriptionData.attributes.current_period_start),
        currentPeriodEnd: new Date(subscriptionData.attributes.current_period_end),
        cancelAtPeriodEnd: subscriptionData.attributes.cancel_at_period_end || false,
      },
    })

    console.log("✅ Subscription updated:", {
      id: updatedSubscription.id,
      status: updatedSubscription.status,
      planType: updatedSubscription.planType
    })

    // Update user plan status
    await updateUserPlanStatus(userId, planInfo, isActive, subscriptionData.attributes)

  } catch (error) {
    console.error("❌ Error handling subscription_updated:", error)
    console.error("Subscription data that caused error:", JSON.stringify(subscriptionData, null, 2))
    throw error
  }
}

async function handleSubscriptionCancellation(subscriptionData: any) {
  try {
    console.log("❌ Processing subscription cancellation/expiry...")
    
    const status = subscriptionData.attributes.status
    console.log("Cancellation status:", status)

    // Update subscription status
    const updatedSubscription = await prisma.subscription.update({
      where: { lemonSqueezyId: subscriptionData.id },
      data: {
        status: mapLemonSqueezyStatusToEnum(status),
        cancelAtPeriodEnd: status === "cancelled",
      },
    })

    console.log("✅ Subscription status updated:", {
      id: updatedSubscription.id,
      status: updatedSubscription.status,
      userId: updatedSubscription.userId
    })

    // Only downgrade immediately if subscription is cancelled or expired
    if (status === "cancelled" || status === "expired") {
      await prisma.user.update({
        where: { id: updatedSubscription.userId },
        data: { 
          isPro: false,
          isEnterprise: false,
          planType: "FREE"
        },
      })
      console.log("✅ User plan immediately downgraded to FREE")
    } else {
      console.log("ℹ️ User plan unchanged (cancellation at period end)")
    }

  } catch (error) {
    console.error("❌ Error handling subscription cancellation:", error)
    console.error("Subscription data that caused error:", JSON.stringify(subscriptionData, null, 2))
    throw error
  }
}

async function handleSubscriptionPaymentSuccess(subscriptionData: any) {
  try {
    console.log("💳 Processing subscription payment success...")
    
    const userId = await findUserForSubscription(subscriptionData)
    if (!userId) {
      console.error("❌ Cannot process payment success without user identification")
      return
    }

    // Find the subscription to get plan info
    const subscription = await prisma.subscription.findUnique({
      where: { lemonSqueezyId: subscriptionData.id }
    })

    if (!subscription) {
      console.error("❌ Subscription not found for payment success")
      return
    }

    // Grant credits based on plan type for recurring payments
    let creditsToGrant = 0
    switch (subscription.planType) {
      case "PRO":
        creditsToGrant = 100 // Pro users get 100 credits per billing cycle
        break
      case "ENTERPRISE":
        creditsToGrant = 500 // Enterprise users get 500 credits per billing cycle
        break
    }

    if (creditsToGrant > 0) {
      await prisma.user.update({
        where: { id: userId },
        data: {
          credits: { increment: creditsToGrant },
        },
      })

      console.log(`✅ Granted ${creditsToGrant} credits for ${subscription.planType} subscription payment`)
    }

    // Ensure user plan is active (in case it was previously cancelled)
    const planInfo = determinePlanFromProduct(subscription.planName, {})
    await updateUserPlanStatus(userId, planInfo, true, subscriptionData.attributes)

  } catch (error) {
    console.error("❌ Error handling subscription payment success:", error)
    throw error
  }
}

async function handleSubscriptionPaymentFailed(subscriptionData: any) {
  try {
    console.log("💸 Processing subscription payment failure...")
    
    // Update subscription status to past due
    await prisma.subscription.update({
      where: { lemonSqueezyId: subscriptionData.id },
      data: {
        status: "PAST_DUE",
      },
    })

    console.log("✅ Subscription marked as past due")

    // Note: We don't immediately downgrade the user here as they might retry payment
    // The subscription will eventually expire and trigger subscription_expired event

  } catch (error) {
    console.error("❌ Error handling subscription payment failure:", error)
    throw error
  }
}

async function updateUserPlanStatus(
  userId: string, 
  planInfo: { planType: string, isPro: boolean, isEnterprise: boolean }, 
  isActive: boolean,
  subscriptionAttributes: any
) {
  try {
    console.log("👤 Updating user plan status:", {
      userId,
      planType: planInfo.planType,
      isActive,
      isPro: isActive ? planInfo.isPro : false,
      isEnterprise: isActive ? planInfo.isEnterprise : false
    })

    const updateData: any = {
      planType: isActive ? planInfo.planType : "FREE",
      isPro: isActive ? planInfo.isPro : false,
      isEnterprise: isActive ? planInfo.isEnterprise : false,
      subscriptionEndsAt: new Date(subscriptionAttributes.current_period_end),
      lemonSqueezyCustomerId: subscriptionAttributes.customer_id,
    }

    // Grant initial credits when subscription becomes active for the first time
    if (isActive) {
      // Check if this is the first time this user gets this plan
      const existingUser = await prisma.user.findUnique({
        where: { id: userId },
        select: { planType: true, credits: true }
      })

      // Only grant initial credits if user was previously on FREE plan
      if (existingUser?.planType === "FREE") {
        switch (planInfo.planType) {
          case "PRO":
            updateData.credits = { increment: 100 } // Initial credits for Pro
            console.log("🎁 Granting 100 initial credits for Pro subscription")
            break
          case "ENTERPRISE":
            updateData.credits = { increment: 500 } // Initial credits for Enterprise
            console.log("🎁 Granting 500 initial credits for Enterprise subscription")
            break
        }
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
    })

    console.log("✅ User plan updated:", {
      userId: updatedUser.id,
      planType: updatedUser.planType,
      isPro: updatedUser.isPro,
      isEnterprise: updatedUser.isEnterprise,
      credits: updatedUser.credits,
    })

  } catch (error) {
    console.error("❌ Error updating user plan status:", error)
    throw error
  }
}

// ===============================
// ORDER EVENT HANDLERS
// ===============================

async function handleOrderCreated(orderData: any) {
  try {
    console.log("🛍️ Processing order creation...")
    
    const customData = orderData.attributes?.custom || {}
    const userId = customData.user_id
    const purchaseType = customData.type || "subscription" // Default to subscription
    const userEmail = orderData.attributes?.user_email

    console.log("Order details:", {
      orderId: orderData.id,
      status: orderData.attributes?.status,
      userEmail,
      userId,
      purchaseType,
      customData
    })

    // Handle credit pack orders
    if (purchaseType === "credit_pack" && userId) {
      console.log("💳 Processing credit pack order...")
      await handleCreditPackOrder(orderData, userId, customData)
      return
    }

    // Handle subscription orders (when no userId in custom data)
    if (!userId && userEmail) {
      console.log("📧 Processing subscription order by email...")
      await handleSubscriptionOrderByEmail(orderData, userEmail)
      return
    }

    // Handle subscription orders with userId
    if (userId && purchaseType === "subscription") {
      console.log("👤 Processing subscription order with user ID...")
      await handleSubscriptionOrderWithUserId(orderData, userId)
      return
    }

    console.log("⚠️ Order type not recognized or missing required data")

  } catch (error) {
    console.error("❌ Error handling order created:", error)
    console.error("Order data that caused error:", JSON.stringify(orderData, null, 2))
    throw error
  }
}

async function handleCreditPackOrder(orderData: any, userId: string, customData: any) {
  const creditsGranted = parseInt(customData.credits || "0")
  const isPaid = orderData.attributes.status === "paid"
  
  console.log("Credit pack details:", {
    userId,
    creditsGranted,
    isPaid,
    price: orderData.attributes.subtotal
  })

  // Create purchase record
  const purchase = await prisma.purchase.create({
    data: {
      userId: userId,
      lemonSqueezyId: orderData.id,
      type: "CREDIT_PACK",
      productName: orderData.attributes.first_order_item?.product_name || "Credit Pack",
      creditsGranted: creditsGranted,
      price: Math.round((orderData.attributes.subtotal || 0) * 100),
      currency: orderData.attributes.currency || "USD",
      status: mapOrderStatusToPurchaseStatus(orderData.attributes.status),
      completedAt: isPaid ? new Date() : null,
    },
  })

  console.log("✅ Credit pack purchase record created:", {
    id: purchase.id,
    creditsGranted: purchase.creditsGranted,
    status: purchase.status
  })

  // Add credits to user if order is paid
  if (isPaid && creditsGranted > 0) {
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        credits: { increment: creditsGranted },
      },
    })
    console.log(`✅ ${creditsGranted} credits added to user. New balance: ${updatedUser.credits}`)
  } else {
    console.log("ℹ️ Order not paid yet or no credits to grant")
  }
}

async function handleSubscriptionOrderByEmail(orderData: any, userEmail: string) {
  const user = await prisma.user.findUnique({
    where: { email: userEmail }
  })

  if (!user) {
    console.log("⚠️ No user found with email, skipping subscription order processing")
    return
  }

  console.log(`👤 Found user by email: ${user.id}`)

  const productName = orderData.attributes.first_order_item?.product_name || ""
  const planInfo = determinePlanFromProduct(productName, {})
  const isPaid = orderData.attributes.status === "paid"
  
  // Create purchase record for subscription
  const purchase = await prisma.purchase.create({
    data: {
      userId: user.id,
      lemonSqueezyId: orderData.id,
      type: "SUBSCRIPTION",
      productName: productName || "Subscription",
      planType: planInfo.planType as any,
      creditsGranted: 0, // Subscriptions don't grant credits directly via orders
      price: Math.round((orderData.attributes.subtotal || 0) * 100),
      currency: orderData.attributes.currency || "USD",
      status: mapOrderStatusToPurchaseStatus(orderData.attributes.status),
      completedAt: isPaid ? new Date() : null,
    },
  })

  console.log("✅ Subscription purchase record created:", {
    id: purchase.id,
    planType: purchase.planType,
    status: purchase.status
  })
}

async function handleSubscriptionOrderWithUserId(orderData: any, userId: string) {
  const productName = orderData.attributes.first_order_item?.product_name || ""
  const planInfo = determinePlanFromProduct(productName, {})
  const isPaid = orderData.attributes.status === "paid"
  
  // Create purchase record for subscription
  const purchase = await prisma.purchase.create({
    data: {
      userId: userId,
      lemonSqueezyId: orderData.id,
      type: "SUBSCRIPTION",
      productName: productName || "Subscription",
      planType: planInfo.planType as any,
      creditsGranted: 0,
      price: Math.round((orderData.attributes.subtotal || 0) * 100),
      currency: orderData.attributes.currency || "USD",
      status: mapOrderStatusToPurchaseStatus(orderData.attributes.status),
      completedAt: isPaid ? new Date() : null,
    },
  })

  console.log("✅ Subscription purchase record created with user ID:", {
    id: purchase.id,
    planType: purchase.planType,
    userId: purchase.userId,
    status: purchase.status
  })
}