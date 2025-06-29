// =======================
// Improved LemonSqueezy Webhook Handler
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
      case "subscription_updated":
        console.log("📋 Handling subscription event...")
        await handleSubscriptionEvent(eventData)
        console.log("✅ Subscription event handled successfully")
        break

      case "subscription_cancelled":
      case "subscription_expired":
        console.log("❌ Handling subscription cancellation...")
        await handleSubscriptionCancellation(eventData)
        console.log("✅ Subscription cancellation handled successfully")
        break

      case "order_created":
        console.log("🛍️ Handling order creation...")
        await handleOrderCreated(eventData)
        console.log("✅ Order creation handled successfully")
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

// IMPROVED: Better status mapping for subscriptions
function mapLemonSqueezyStatusToSubscriptionStatus(lemonSqueezyStatus: string): "ACTIVE" | "CANCELLED" | "EXPIRED" | "PAST_DUE" | "PAUSED" {
  switch (lemonSqueezyStatus?.toLowerCase()) {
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
      console.warn(`Unknown LemonSqueezy subscription status: ${lemonSqueezyStatus}, defaulting to ACTIVE`)
      return "ACTIVE"
  }
}

// Helper function to map LemonSqueezy order status to PurchaseStatus enum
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
      console.warn(`Unknown LemonSqueezy order status: ${lemonSqueezyStatus}, defaulting to PENDING`)
      return "PENDING"
  }
}

// Helper function to properly extend subscription time
function calculateSubscriptionEndDate(currentEndDate: Date | null, monthsToAdd: number = 1): Date {
  const now = new Date()
  let baseDate: Date
  
  // If user has an active subscription (end date is in the future), extend from that date
  if (currentEndDate && currentEndDate > now) {
    baseDate = new Date(currentEndDate)
    console.log(`🔄 Extending existing subscription from: ${baseDate.toISOString()}`)
  } else {
    // No active subscription or expired, start from now
    baseDate = new Date(now)
    console.log(`🆕 Starting new subscription from: ${baseDate.toISOString()}`)
  }
  
  // Add the specified months
  baseDate.setMonth(baseDate.getMonth() + monthsToAdd)
  
  console.log(`📅 New subscription end date: ${baseDate.toISOString()}`)
  return baseDate
}

// Helper function to determine subscription duration based on product
function getSubscriptionDuration(productName: string, customData: any): number {
  // Check custom data first
  if (customData?.duration_months) {
    return parseInt(customData.duration_months)
  }
  
  // Check product name for duration hints
  const productLower = productName?.toLowerCase() || ""
  if (productLower.includes("annual") || productLower.includes("yearly")) {
    return 12
  } else if (productLower.includes("quarterly")) {
    return 3
  } else if (productLower.includes("monthly")) {
    return 1
  }
  
  // Default to 1 month
  return 1
}

// IMPROVED: Better error handling and required field validation
async function handleSubscriptionEvent(subscriptionData: any) {
  try {
    console.log("📋 Processing subscription event...")
    
    const customData = subscriptionData.attributes?.custom || {}
    const userId = customData.user_id

    console.log("Subscription data:", {
      id: subscriptionData.id,
      status: subscriptionData.attributes?.status,
      productName: subscriptionData.attributes?.product_name,
      customData: customData,
      userId: userId,
    })

    if (!userId) {
      console.error("❌ No user_id in subscription webhook custom data")
      console.log("Available custom data keys:", Object.keys(customData))
      return
    }

    console.log(`👤 Processing subscription for user: ${userId}`)

    // Validate required fields from LemonSqueezy
    const attributes = subscriptionData.attributes
    if (!attributes.current_period_start || !attributes.current_period_end) {
      console.error("❌ Missing required period dates from LemonSqueezy")
      return
    }

    // Determine plan type based on product name or custom data
    const productName = attributes.product_name?.toLowerCase() || ""
    let planType: "PRO" | "ENTERPRISE" = "PRO" // Default to PRO
    let isPro = false
    let isEnterprise = false

    // You can customize this logic based on your product naming convention
    if (productName.includes("enterprise") || customData.plan_type === "enterprise") {
      planType = "ENTERPRISE"
      isEnterprise = true
      isPro = false // Enterprise users are not "pro", they're enterprise
    } else if (productName.includes("pro") || customData.plan_type === "pro") {
      planType = "PRO"
      isPro = true
      isEnterprise = false
    }

    // Map status using improved function
    const subscriptionStatus = mapLemonSqueezyStatusToSubscriptionStatus(attributes.status)
    const isActive = subscriptionStatus === "ACTIVE"
    
    console.log("Plan determination:", {
      productName,
      determinedPlanType: planType,
      isPro: isPro && isActive,
      isEnterprise: isEnterprise && isActive,
      isActive,
      subscriptionStatus
    })

    // FIXED: Use correct field names and handle pricing properly
    const price = Math.round((attributes.subtotal || attributes.sub_total || 0) * 100)
    
    const subscription = await prisma.subscription.upsert({
      where: { lemonSqueezyId: subscriptionData.id },
      update: {
        status: subscriptionStatus,
        planType: planType,
        price: price,
        currentPeriodStart: new Date(attributes.current_period_start),
        currentPeriodEnd: new Date(attributes.current_period_end),
        cancelAtPeriodEnd: attributes.cancel_at_period_end || false,
      },
      create: {
        userId: userId,
        lemonSqueezyId: subscriptionData.id,
        status: subscriptionStatus,
        planName: attributes.product_name || "Unknown Plan",
        planType: planType,
        price: price,
        currency: attributes.currency || "USD",
        currentPeriodStart: new Date(attributes.current_period_start),
        currentPeriodEnd: new Date(attributes.current_period_end),
        cancelAtPeriodEnd: attributes.cancel_at_period_end || false,
      },
    })

    console.log("✅ Subscription upserted:", {
      id: subscription.id,
      status: subscription.status,
      planType: subscription.planType,
      userId: subscription.userId,
    })

    // Update user with appropriate plan status
    const userUpdate = await prisma.user.update({
      where: { id: userId },
      data: {
        isPro: isPro && isActive,
        isEnterprise: isEnterprise && isActive,
        planType: isActive ? planType : "FREE", // Reset to FREE if not active
        subscriptionEndsAt: new Date(attributes.current_period_end),
        lemonSqueezyCustomerId: String(attributes.customer_id),
      },
    })

    console.log("✅ User updated:", {
      userId: userUpdate.id,
      isPro: userUpdate.isPro,
      isEnterprise: userUpdate.isEnterprise,
      planType: userUpdate.planType,
      subscriptionEndsAt: userUpdate.subscriptionEndsAt,
    })

  } catch (error) {
    console.error("❌ Error handling subscription event:", error)
    console.error("Subscription data that caused error:", JSON.stringify(subscriptionData, null, 2))
    throw error
  }
}

async function handleSubscriptionCancellation(subscriptionData: any) {
  try {
    console.log("❌ Processing subscription cancellation...")
    
    const customData = subscriptionData.attributes?.custom || {}
    const userId = customData.user_id

    console.log("Cancellation data:", {
      id: subscriptionData.id,
      status: subscriptionData.attributes?.status,
      userId: userId,
    })

    if (!userId) {
      console.error("❌ No user_id in cancellation webhook")
      return
    }

    console.log(`👤 Processing cancellation for user: ${userId}`)

    // FIXED: Use improved status mapping
    const subscriptionStatus = mapLemonSqueezyStatusToSubscriptionStatus(subscriptionData.attributes.status)

    await prisma.subscription.update({
      where: { lemonSqueezyId: subscriptionData.id },
      data: {
        status: subscriptionStatus,
        cancelAtPeriodEnd: true,
      },
    })

    console.log("✅ Subscription marked as cancelled")

    // Only update user plan if subscription is immediately cancelled
    if (subscriptionStatus === "CANCELLED" || subscriptionStatus === "EXPIRED") {
      await prisma.user.update({
        where: { id: userId },
        data: { 
          isPro: false,
          isEnterprise: false,
          planType: "FREE"
        },
      })
      console.log("✅ User plan downgraded to FREE")
    } else {
      console.log("ℹ️ User plan unchanged (cancellation at period end)")
    }

  } catch (error) {
    console.error("❌ Error handling subscription cancellation:", error)
    console.error("Cancellation data that caused error:", JSON.stringify(subscriptionData, null, 2))
    throw error
  }
}

// IMPROVED: Better field handling and validation
async function handleOrderCreated(orderData: any) {
  try {
    console.log("🛍️ Processing order creation...")
    
    const customData = orderData.attributes?.custom || {}
    const userId = customData.user_id
    const creditsGranted = customData.credits
    const purchaseType = customData.type
    const userEmail = orderData.attributes?.user_email

    console.log("Order data:", {
      id: orderData.id,
      status: orderData.attributes?.status,
      userEmail: userEmail,
      customData: customData,
      userId: userId,
      creditsGranted: creditsGranted,
      purchaseType: purchaseType,
      firstOrderItem: orderData.attributes?.first_order_item,
    })

    // Handle credit pack orders (with custom data)
    if (purchaseType === "credit_pack" && userId) {
      console.log(`👤 Processing credit pack order for user: ${userId}`)

      // FIXED: Better price handling
      const price = Math.round((orderData.attributes.subtotal || orderData.attributes.total || 0) * 100)

      // Create purchase record
      const purchase = await prisma.purchase.create({
        data: {
          userId: userId,
          lemonSqueezyId: orderData.id,
          type: "CREDIT_PACK",
          productName: orderData.attributes.first_order_item?.product_name || "Credit Pack",
          creditsGranted: parseInt(creditsGranted) || 0,
          price: price,
          currency: orderData.attributes.currency || "USD",
          status: mapOrderStatusToPurchaseStatus(orderData.attributes.status),
          completedAt: orderData.attributes.status === "paid" ? new Date() : null,
        },
      })

      console.log("✅ Purchase record created:", {
        id: purchase.id,
        creditsGranted: purchase.creditsGranted,
        status: purchase.status,
      })

      // Add credits to user if order is paid
      if (orderData.attributes.status === "paid") {
        const userUpdate = await prisma.user.update({
          where: { id: userId },
          data: {
            credits: {
              increment: parseInt(creditsGranted) || 0,
            },
          },
        })
        console.log(`✅ Credits added to user. New balance: ${userUpdate.credits}`)
      } else {
        console.log("ℹ️ Order not paid yet, credits not added")
      }
      return
    }

    // Handle subscription orders (fallback when no custom data)
    if (!userId && userEmail) {
      console.log(`📧 Attempting to find user by email: ${userEmail}`)
      
      // Try to find user by email
      const user = await prisma.user.findUnique({
        where: { email: userEmail }
      })

      if (!user) {
        console.log("⚠️ No user found with email, skipping order processing")
        return
      }

      console.log(`👤 Found user by email: ${user.id}`)

      // Determine if this is a subscription order
      const productName = orderData.attributes.first_order_item?.product_name || ""
      const productNameLower = productName.toLowerCase()
      let planType: "PRO" | "ENTERPRISE" | null = null
      let purchaseTypeEnum: "SUBSCRIPTION" | "CREDIT_PACK" = "SUBSCRIPTION"

      if (productNameLower.includes("enterprise")) {
        planType = "ENTERPRISE"
      } else if (productNameLower.includes("pro")) {
        planType = "PRO"
      }

      // FIXED: Better price handling
      const price = Math.round((orderData.attributes.subtotal || orderData.attributes.total || 0) * 100)

      // Create purchase record for subscription
      const purchase = await prisma.purchase.create({
        data: {
          userId: user.id,
          lemonSqueezyId: orderData.id,
          type: purchaseTypeEnum,
          productName: productName || "Unknown Product",
          planType: planType,
          creditsGranted: 0, // Subscriptions don't grant credits directly
          price: price,
          currency: orderData.attributes.currency || "USD",
          status: mapOrderStatusToPurchaseStatus(orderData.attributes.status),
          completedAt: orderData.attributes.status === "paid" ? new Date() : null,
        },
      })

      console.log("✅ Subscription purchase record created:", {
        id: purchase.id,
        planType: purchase.planType,
        status: purchase.status,
      })

      // Process subscription extension if order is paid and plan type is determined
      if (orderData.attributes.status === "paid" && planType) {
        console.log("💰 Order is paid, processing subscription extension...")
        
        // Get current user data to check existing subscription
        const currentUser = await prisma.user.findUnique({
          where: { id: user.id }
        })

        if (!currentUser) {
          console.error("❌ User not found during subscription update")
          return
        }

        // Determine subscription duration
        const subscriptionDuration = getSubscriptionDuration(productName, customData)
        console.log(`📊 Subscription duration: ${subscriptionDuration} months`)
        
        // Calculate proper subscription end date (extends existing or starts new)
        const subscriptionEndsAt = calculateSubscriptionEndDate(
          currentUser.subscriptionEndsAt, 
          subscriptionDuration
        )

        // Check if this is extending an existing subscription
        const isExtension = currentUser.subscriptionEndsAt && currentUser.subscriptionEndsAt > new Date()
        
        console.log("🔄 Subscription extension details:", {
          userId: user.id,
          currentEndDate: currentUser.subscriptionEndsAt,
          newEndDate: subscriptionEndsAt,
          isExtension: isExtension,
          planType: planType,
          durationMonths: subscriptionDuration
        })
        
        const userUpdate = await prisma.user.update({
          where: { id: user.id },
          data: {
            isPro: planType === "PRO",
            isEnterprise: planType === "ENTERPRISE",
            planType: planType,
            subscriptionEndsAt: subscriptionEndsAt,
            lemonSqueezyCustomerId: String(orderData.attributes.customer_id),
          },
        })

        console.log("✅ User subscription status updated:", {
          userId: userUpdate.id,
          isPro: userUpdate.isPro,
          isEnterprise: userUpdate.isEnterprise,
          planType: userUpdate.planType,
          subscriptionEndsAt: userUpdate.subscriptionEndsAt,
          wasExtended: isExtension
        })

        // Create or update subscription record
        try {
          // First, try to find existing subscription for this user and plan type
          const existingSubscription = await prisma.subscription.findFirst({
            where: {
              userId: user.id,
              planType: planType,
              status: "ACTIVE"
            }
          })

          let subscription
          if (existingSubscription) {
            // Update existing subscription
            subscription = await prisma.subscription.update({
              where: { id: existingSubscription.id },
              data: {
                status: "ACTIVE",
                planName: productName,
                price: price,
                currency: orderData.attributes.currency || "USD",
                currentPeriodEnd: subscriptionEndsAt,
                cancelAtPeriodEnd: false,
              },
            })
            console.log("🔄 Updated existing subscription record")
          } else {
            // Create new subscription
            subscription = await prisma.subscription.create({
              data: {
                userId: user.id,
                lemonSqueezyId: `order_${orderData.id}`, // Prefix to avoid conflicts
                status: "ACTIVE",
                planName: productName,
                planType: planType,
                price: price,
                currency: orderData.attributes.currency || "USD",
                currentPeriodStart: new Date(),
                currentPeriodEnd: subscriptionEndsAt,
                cancelAtPeriodEnd: false,
              },
            })
            console.log("🆕 Created new subscription record")
          }

          console.log("✅ Subscription record updated:", {
            id: subscription.id,
            planType: subscription.planType,
            status: subscription.status,
            endDate: subscription.currentPeriodEnd
          })
        } catch (subscriptionError) {
          console.error("⚠️ Subscription record error:", subscriptionError)
          // Don't fail the entire webhook if subscription record fails
          console.log("ℹ️ Continuing despite subscription record error...")
        }

        // Log the successful extension for analytics/debugging
        console.log(`🎉 ${isExtension ? 'Extended' : 'Created'} ${planType} subscription for user ${user.id}`)
        console.log(`📅 Subscription now valid until: ${subscriptionEndsAt.toISOString()}`)
        
      } else {
        console.log("ℹ️ Order not paid or no plan type determined, user status unchanged")
      }

      return
    }

    console.log("⚠️ Skipping order - no user identification method available")

  } catch (error) {
    console.error("❌ Error handling order created:", error)
    console.error("Order data that caused error:", JSON.stringify(orderData, null, 2))
    throw error
  }
}