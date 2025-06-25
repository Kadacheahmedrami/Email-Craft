// =======================
// 4. POST /api/checkout/credits - Create credit pack checkout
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

    const { variantId, credits } = await req.json()

    if (!variantId || !credits) {
      return NextResponse.json({ error: "Variant ID and credits required" }, { status: 400 })
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, email: true, name: true },
    })

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const checkoutData = {
      data: {
        type: "checkouts",
        attributes: {
          checkout_data: {
            email: user.email,
            name: user.name || "",
            custom: {
              user_id: user.id,
              credits: credits,
              type: "credit_pack",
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
              id: variantId,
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
    console.error("Error creating credit pack checkout:", error)
    return NextResponse.json({ error: "Failed to create checkout" }, { status: 500 })
  }
}
