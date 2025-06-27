// =======================
// 5. POST /api/webhooks/lemonsqueezy - Handle LemonSqueezy webhooks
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

// Helper function to map LemonSqueezy status to PurchaseStatus enum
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

// Helper function to calculate subscription end date
function calculateSubscriptionEndDate(intervalUnit: string = "month", intervalCount: number = 1): Date {
  const endDate = new Date()
  
  switch (intervalUnit.toLowerCase()) {
    case "day":
      endDate.setDate(endDate.getDate() + intervalCount)
      break
    case "week":
      endDate.setDate(endDate.getDate() + (intervalCount * 7))
      break
    case "month":
      endDate.setMonth(endDate.getMonth() + intervalCount)
      break
    case "year":
      endDate.setFullYear(endDate.getFullYear() + intervalCount)
      break
    default:
      // Default to 1 month
      endDate.setMonth(endDate.getMonth() + 1)
  }
  
  return endDate
}

// Optional: Create audit log entry
async function createAuditLog(
  userId: string, 
  action: string, 
  details: any, 
  lemonSqueezyId: string
) {
  try {
    // Uncomment if you have an audit log table
    /*
    await prisma.auditLog.create({
      data: {
        userId,
        action,
        details: JSON.stringify(details),
        source: "lemonsqueezy_webhook",
        externalId: lemonSqueezyId,
        createdAt: new Date(),
      },
    })
    */
    console.log(`📝 Audit log: ${action} for user ${userId}`)
  } catch (error) {
    console.error("❌ Failed to create audit log:", error)
    // Don't throw - audit logs shouldn't break the main flow
  }
}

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

    // Determine plan type based on product name or custom data
    const productName = subscriptionData.attributes?.product_name?.toLowerCase() || ""
    let planType = "PRO" // Default to PRO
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

    // Only set as active if subscription status is active
    const isActive = subscriptionData.attributes.status === "active"
    
    console.log("Plan determination:", {
      productName,
      determinedPlanType: planType,
      isPro: isPro && isActive,
      isEnterprise: isEnterprise && isActive,
      isActive
    })

    const subscription = await prisma.subscription.upsert({
      where: { lemonSqueezyId: subscriptionData.id },
      update: {
        status: subscriptionData.attributes.status.toUpperCase(),
        planType: planType as any, // Cast to PlanType enum
        currentPeriodStart: new Date(subscriptionData.attributes.current_period_start),
        currentPeriodEnd: new Date(subscriptionData.attributes.current_period_end),
        cancelAtPeriodEnd: subscriptionData.attributes.cancel_at_period_end,
      },
      create: {
        userId: userId,
        lemonSqueezyId: subscriptionData.id,
        status: subscriptionData.attributes.status.toUpperCase(),
        planName: subscriptionData.attributes.product_name,
        planType: planType as any, // Cast to PlanType enum
        price: Math.round(subscriptionData.attributes.sub_total * 100),
        currency: subscriptionData.attributes.currency,
        currentPeriodStart: new Date(subscriptionData.attributes.current_period_start),
        currentPeriodEnd: new Date(subscriptionData.attributes.current_period_end),
        cancelAtPeriodEnd: subscriptionData.attributes.cancel_at_period_end,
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
        planType: isActive ? (planType as any) : "FREE", // Reset to FREE if not active
        subscriptionEndsAt: new Date(subscriptionData.attributes.current_period_end),
        lemonSqueezyCustomerId: subscriptionData.attributes.customer_id,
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

    await prisma.subscription.update({
      where: { lemonSqueezyId: subscriptionData.id },
      data: {
        status: subscriptionData.attributes.status.toUpperCase(),
        cancelAtPeriodEnd: true,
      },
    })

    console.log("✅ Subscription marked as cancelled")

    // Only update user plan if subscription is immediately cancelled
    if (subscriptionData.attributes.status === "cancelled") {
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

async function handleOrderCreated(orderData: any) {
  const lemonSqueezyOrderId = orderData.id
  
  try {
    console.log("🛍️ Processing order creation...")
    
    // 🔒 IDEMPOTENCY CHECK: Prevent duplicate processing
    console.log(`🔍 Checking if order ${lemonSqueezyOrderId} already processed...`)
    const existingPurchase = await prisma.purchase.findFirst({
      where: { lemonSqueezyId: lemonSqueezyOrderId }
    })
    
    if (existingPurchase) {
      console.log(`⚠️ Order ${lemonSqueezyOrderId} already processed, skipping...`)
      return { success: true, message: "Order already processed" }
    }
    
    const customData = orderData.attributes?.custom || {}
    const userId = customData.user_id
    const creditsGranted = customData.credits
    const purchaseType = customData.type
    const userEmail = orderData.attributes?.user_email
    const orderStatus = orderData.attributes?.status

    console.log("Order data:", {
      id: lemonSqueezyOrderId,
      status: orderStatus,
      userEmail: userEmail,
      customData: customData,
      userId: userId,
      creditsGranted: creditsGranted,
      purchaseType: purchaseType,
      firstOrderItem: orderData.attributes?.first_order_item,
    })

    // 🔄 TRANSACTION: Ensure atomicity
    const result = await prisma.$transaction(async (tx) => {
      // Handle credit pack orders (with custom data)
      if (purchaseType === "credit_pack" && userId) {
        console.log(`👤 Processing credit pack order for user: ${userId}`)

        // Verify user exists
        const user = await tx.user.findUnique({
          where: { id: userId }
        })
        
        if (!user) {
          throw new Error(`User ${userId} not found`)
        }

        // Create purchase record
        const purchase = await tx.purchase.create({
          data: {
            userId: userId,
            lemonSqueezyId: lemonSqueezyOrderId,
            type: "CREDIT_PACK",
            productName: orderData.attributes.first_order_item?.product_name,
            creditsGranted: parseInt(creditsGranted),
            price: Math.round(orderData.attributes.subtotal * 100),
            currency: orderData.attributes.currency,
            status: mapOrderStatusToPurchaseStatus(orderStatus),
            completedAt: orderStatus === "paid" ? new Date() : null,
          },
        })

        console.log("✅ Purchase record created:", {
          id: purchase.id,
          creditsGranted: purchase.creditsGranted,
          status: purchase.status,
        })

        // Add credits to user if order is paid
        if (orderStatus === "paid") {
          const userUpdate = await tx.user.update({
            where: { id: userId },
            data: {
              credits: {
                increment: parseInt(creditsGranted),
              },
            },
          })
          console.log(`✅ Credits added to user. New balance: ${userUpdate.credits}`)
          
          // Create audit log
          await createAuditLog(
            userId, 
            "CREDITS_ADDED", 
            { creditsAdded: creditsGranted, newBalance: userUpdate.credits },
            lemonSqueezyOrderId
          )
        } else {
          console.log("ℹ️ Order not paid yet, credits not added")
        }
        
        return { type: "credit_pack", purchase }
      }

      // Handle subscription orders (fallback when no custom data)
      if (!userId && userEmail) {
        console.log(`📧 Attempting to find user by email: ${userEmail}`)
        
        // Try to find user by email
        const user = await tx.user.findUnique({
          where: { email: userEmail }
        })

        if (!user) {
          console.log("⚠️ No user found with email, skipping order processing")
          return { type: "no_user", message: "User not found" }
        }

        console.log(`👤 Found user by email: ${user.id}`)

        // Determine if this is a subscription order
        const productName = orderData.attributes.first_order_item?.product_name?.toLowerCase() || ""
        let planType: "PRO" | "ENTERPRISE" | null = null
        let purchaseTypeEnum: "SUBSCRIPTION" | "CREDIT_PACK" = "SUBSCRIPTION"

        if (productName.includes("enterprise")) {
          planType = "ENTERPRISE"
        } else if (productName.includes("pro")) {
          planType = "PRO"
        }

        if (!planType) {
          console.log("⚠️ Could not determine plan type from product name")
          return { type: "unknown_plan", message: "Unknown plan type" }
        }

        // Create purchase record for subscription
        const purchase = await tx.purchase.create({
          data: {
            userId: user.id,
            lemonSqueezyId: lemonSqueezyOrderId,
            type: purchaseTypeEnum,
            productName: orderData.attributes.first_order_item?.product_name || "Unknown Product",
            planType: planType,
            creditsGranted: 0, // Subscriptions don't grant credits directly
            price: Math.round(orderData.attributes.subtotal * 100),
            currency: orderData.attributes.currency,
            status: mapOrderStatusToPurchaseStatus(orderStatus),
            completedAt: orderStatus === "paid" ? new Date() : null,
          },
        })

        console.log("✅ Subscription purchase record created:", {
          id: purchase.id,
          planType: purchase.planType,
          status: purchase.status,
        })

        // 🚀 UPGRADE USER PLAN if order is paid
        if (orderStatus === "paid" && planType) {
          console.log(`🔄 Upgrading user plan to: ${planType}`)
          
          // Calculate subscription end date (you may want to get this from LemonSqueezy API or product settings)
          const subscriptionEndsAt = calculateSubscriptionEndDate("month", 1) // Adjust as needed
          
          const userUpdate = await tx.user.update({
            where: { id: user.id },
            data: {
              isPro: planType === "PRO",
              isEnterprise: planType === "ENTERPRISE", 
              planType: planType,
              subscriptionEndsAt: subscriptionEndsAt,
              lemonSqueezyCustomerId: orderData.attributes.customer_id,
            },
          })

          console.log("✅ User plan upgraded:", {
            userId: userUpdate.id,
            isPro: userUpdate.isPro,
            isEnterprise: userUpdate.isEnterprise,
            planType: userUpdate.planType,
            subscriptionEndsAt: userUpdate.subscriptionEndsAt,
          })

          // Create audit log
          await createAuditLog(
            user.id, 
            "PLAN_UPGRADED", 
            { 
              fromPlan: "FREE", 
              toPlan: planType, 
              subscriptionEndsAt: subscriptionEndsAt.toISOString() 
            },
            lemonSqueezyOrderId
          )
        } else {
          console.log("ℹ️ Order not paid yet or plan type unknown, user plan not upgraded")
        }

        return { type: "subscription", purchase, user }
      }

      console.log("⚠️ Skipping order - no user identification method available")
      return { type: "no_identification", message: "No user identification available" }
    })

    console.log("🎉 Transaction completed successfully:", result.type)
    return result

  } catch (error) {
    console.error("❌ Error handling order created:", error)
    console.error("Order data that caused error:", JSON.stringify(orderData, null, 2))
    
    // Optionally create an error audit log
    try {
      await createAuditLog(
        "system", 
        "ORDER_PROCESSING_FAILED", 
        { 
          error: error instanceof Error ? error.message : String(error),
          lemonSqueezyOrderId: lemonSqueezyOrderId
        },
        lemonSqueezyOrderId
      )
    } catch (auditError) {
      console.error("Failed to create error audit log:", auditError)
    }
    
    throw error
  }
}