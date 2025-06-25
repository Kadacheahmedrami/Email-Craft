// =======================
// 3. POST /api/checkout/subscription - Create subscription checkout
// =======================
import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { planId } = await req.json() // LemonSqueezy variant ID

    if (!planId) {
      return NextResponse.json({ error: "Plan ID required" }, { status: 400 })
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { 
        id: true, 
        email: true, 
        name: true,
        lemonSqueezyCustomerId: true,
        subscriptions: {
          where: { status: "ACTIVE" },
          take: 1,
        },
      },
    })

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Check if user already has active subscription
    if (user.subscriptions.length > 0) {
      return NextResponse.json({ 
        error: "User already has an active subscription" 
      }, { status: 400 })
    }

    // Create LemonSqueezy checkout
    const checkoutData = {
      data: {
        type: "checkouts",
        attributes: {
          checkout_data: {
            email: user.email,
            name: user.name || "",
            custom: {
              user_id: user.id,
            },
          },
        },
        relationships: {
          store: {
            data: {
              type: "stores",
              id: process.env.LEMONSQUEEZY_STORE_ID,
            },
          },
          variant: {
            data: {
              type: "variants",
              id: planId,
            },
          },
        },
      },
    }

    const response = await fetch("https://api.lemonsqueezy.com/v1/checkouts", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.LEMONSQUEEZY_API_KEY}`,
        "Content-Type": "application/vnd.api+json",
        "Accept": "application/vnd.api+json",
      },
      body: JSON.stringify(checkoutData),
    })

    if (!response.ok) {
      throw new Error(`LemonSqueezy API error: ${response.status}`)
    }

    const checkout = await response.json()

    return NextResponse.json({
      success: true,
      checkoutUrl: checkout.data.attributes.url,
    })
  } catch (error) {
    console.error("Error creating subscription checkout:", error)
    return NextResponse.json({ error: "Failed to create checkout" }, { status: 500 })
  }
}
