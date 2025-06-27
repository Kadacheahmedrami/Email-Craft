// =======================
// 5. POST /api/webhooks/lemonsqueezy - Handle LemonSqueezy webhooks
// =======================
import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import crypto from "crypto"

export async function POST(req: NextRequest) {
  try {
    const body = await req.text()
    const signature = req.headers.get("x-signature")

    if (!signature) {
      return NextResponse.json({ error: "No signature" }, { status: 401 })
    }

    // Verify webhook signature
    const secret = process.env.LEMONSQUEEZY_WEBHOOK_SECRET
    
    if (!secret) {
      console.error("LEMONSQUEEZY_WEBHOOK_SECRET is not defined in environment variables")
      return NextResponse.json({ error: "Webhook secret not configured" }, { status: 500 })
    }

    const hmac = crypto.createHmac("sha256", secret)
    hmac.update(body, "utf8")
    const digest = Buffer.from(hmac.digest("hex"), "utf8")
    const checksum = Buffer.from(signature.replace("sha256=", ""), "utf8")

    if (!crypto.timingSafeEqual(digest, checksum)) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 })
    }

    const event = JSON.parse(body)
    const eventName = event.meta.event_name
    const eventData = event.data

    console.log(`Processing webhook: ${eventName}`)

    switch (eventName) {
      case "subscription_created":
      case "subscription_updated":
        await handleSubscriptionEvent(eventData)
        break

      case "subscription_cancelled":
      case "subscription_expired":
        await handleSubscriptionCancellation(eventData)
        break

      case "order_created":
        await handleOrderCreated(eventData)
        break

      default:
        console.log(`Unhandled webhook event: ${eventName}`)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Webhook error:", error)
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 })
  }
}

async function handleSubscriptionEvent(subscriptionData: any) {
  try {
    const customData = subscriptionData.attributes.custom || {}
    const userId = customData.user_id

    if (!userId) {
      console.error("No user_id in subscription webhook")
      return
    }

    const subscription = await prisma.subscription.upsert({
      where: { lemonSqueezyId: subscriptionData.id },
      update: {
        status: subscriptionData.attributes.status.toUpperCase(),
        currentPeriodStart: new Date(subscriptionData.attributes.current_period_start),
        currentPeriodEnd: new Date(subscriptionData.attributes.current_period_end),
        cancelAtPeriodEnd: subscriptionData.attributes.cancel_at_period_end,
      },
      create: {
        userId: userId,
        lemonSqueezyId: subscriptionData.id,
        status: subscriptionData.attributes.status.toUpperCase(),
        planName: subscriptionData.attributes.product_name,
        price: Math.round(subscriptionData.attributes.sub_total * 100),
        currency: subscriptionData.attributes.currency,
        currentPeriodStart: new Date(subscriptionData.attributes.current_period_start),
        currentPeriodEnd: new Date(subscriptionData.attributes.current_period_end),
        cancelAtPeriodEnd: subscriptionData.attributes.cancel_at_period_end,
      },
    })

    // Update user Pro status
    await prisma.user.update({
      where: { id: userId },
      data: {
        isPro: subscriptionData.attributes.status === "active",
        subscriptionEndsAt: new Date(subscriptionData.attributes.current_period_end),
        lemonSqueezyCustomerId: subscriptionData.attributes.customer_id,
      },
    })
  } catch (error) {
    console.error("Error handling subscription event:", error)
    throw error
  }
}

async function handleSubscriptionCancellation(subscriptionData: any) {
  try {
    const customData = subscriptionData.attributes.custom || {}
    const userId = customData.user_id

    if (!userId) return

    await prisma.subscription.update({
      where: { lemonSqueezyId: subscriptionData.id },
      data: {
        status: subscriptionData.attributes.status.toUpperCase(),
        cancelAtPeriodEnd: true,
      },
    })

    // Only update isPro if subscription is immediately cancelled
    if (subscriptionData.attributes.status === "cancelled") {
      await prisma.user.update({
        where: { id: userId },
        data: { isPro: false },
      })
    }
  } catch (error) {
    console.error("Error handling subscription cancellation:", error)
    throw error
  }
}

async function handleOrderCreated(orderData: any) {
  try {
    const customData = orderData.attributes.custom || {}
    const userId = customData.user_id
    const creditsGranted = customData.credits
    const purchaseType = customData.type

    if (!userId || purchaseType !== "credit_pack") return

    // Create purchase record
    await prisma.purchase.create({
      data: {
        userId: userId,
        lemonSqueezyId: orderData.id,
        type: "CREDIT_PACK",
        productName: orderData.attributes.first_order_item.product_name,
        creditsGranted: parseInt(creditsGranted),
        price: Math.round(orderData.attributes.subtotal * 100),
        currency: orderData.attributes.currency,
        status: orderData.attributes.status.toUpperCase(),
        completedAt: orderData.attributes.status === "paid" ? new Date() : null,
      },
    })

    // Add credits to user if order is paid
    if (orderData.attributes.status === "paid") {
      await prisma.user.update({
        where: { id: userId },
        data: {
          credits: {
            increment: parseInt(creditsGranted),
          },
        },
      })
    }
  } catch (error) {
    console.error("Error handling order created:", error)
    throw error
  }
}