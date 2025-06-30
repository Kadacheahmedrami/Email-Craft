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
    
    const { variantId, credits, price } = await req.json()
    
    if (!variantId || !credits || !price) {
      return NextResponse.json({ 
        error: "Variant ID, credits, and price required" 
      }, { status: 400 })
    }
    
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { 
        id: true, 
        email: true, 
        name: true,
        purchasedCredits: true,
        lemonSqueezyCustomerId: true 
      },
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
              current_purchased_credits: user.purchasedCredits,
            },
          },
          checkout_options: {
            embed: true,
            media: false,
            logo: true,
            desc: true,
            discount: true,
            dark: true,
            subscription_preview: true,
            button_color: "#2563eb",
          },
          test_mode: process.env.NODE_ENV !== "production",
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
      const errorData = await response.json()
      console.error("LemonSqueezy API error:", errorData)
      throw new Error(`LemonSqueezy API error: ${response.status}`)
    }
    
    const checkout = await response.json()
    
    // Create a pending purchase record using your existing schema
    try {
      await prisma.purchase.create({
        data: {
          userId: user.id,
          lemonSqueezyId: checkout.data.id, // Store checkout ID temporarily
          type: "CREDIT_PACK",
          productName: `${credits} Credits Pack`,
          creditsGranted: credits,
          price: Math.round(price * 100), // Convert to cents
          currency: "USD",
          status: "PENDING",
        },
      })
    } catch (dbError) {
      console.warn("Failed to create purchase record:", dbError)
      // Don't fail the checkout if we can't store the record
    }
    
    return NextResponse.json({
      success: true,
      checkoutUrl: checkout.data.attributes.url,
      checkoutId: checkout.data.id,
    })
  } catch (error) {
    console.error("Error creating credit pack checkout:", error)
    return NextResponse.json({ 
      error: "Failed to create checkout",
      details: error instanceof Error ? error.message : "Unknown error"
    }, { status: 500 })
  }
}

// ======================= 
// Helper function to add purchased credits (call this from webhook)
// ======================= 
export async function addPurchasedCredits(
  userId: string, 
  credits: number, 
  lemonSqueezyOrderId: string
) {
  try {
    // Start a transaction to ensure data consistency
    const result = await prisma.$transaction(async (tx) => {
      // Update user's purchased credits
      const user = await tx.user.update({
        where: { id: userId },
        data: {
          purchasedCredits: {
            increment: credits,
          },
          updatedAt: new Date(),
        },
        select: {
          id: true,
          purchasedCredits: true,
          credits: true,
        },
      })
      
      // Update purchase record with the actual order ID
      const purchase = await tx.purchase.updateMany({
        where: {
          userId: userId,
          status: "PENDING",
          type: "CREDIT_PACK",
          creditsGranted: credits,
        },
        data: {
          lemonSqueezyId: lemonSqueezyOrderId,
          status: "COMPLETED",
          completedAt: new Date(),
        },
      })
      
      return { user, purchase }
    })
    
    console.log(`Added ${credits} purchased credits to user ${userId}. New total: ${result.user.purchasedCredits}`)
    
    return result.user
  } catch (error) {
    console.error("Error adding purchased credits:", error)
    throw error
  }
}

// ======================= 
// Helper function to get total available credits
// ======================= 
export function getTotalAvailableCredits(user: {
  credits: number
  purchasedCredits: number
  dailyCreditsUsed: number
  lastDailyReset: Date | null
}) {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  
  // Check if daily credits need reset
  let availableDailyCredits = user.credits
  let needsReset = false
  
  if (user.lastDailyReset) {
    const lastReset = new Date(user.lastDailyReset)
    const lastResetDay = new Date(lastReset.getFullYear(), lastReset.getMonth(), lastReset.getDate())
    
    if (today > lastResetDay) {
      // Reset daily credits
      availableDailyCredits = 3 // Reset to default daily credits
      needsReset = true
    } else {
      // Use remaining daily credits
      availableDailyCredits = Math.max(0, user.credits - user.dailyCreditsUsed)
    }
  } else {
    // First time, set reset needed
    needsReset = true
    availableDailyCredits = 3
  }
  
  return {
    dailyCredits: availableDailyCredits,
    purchasedCredits: user.purchasedCredits,
    totalCredits: availableDailyCredits + user.purchasedCredits,
    needsReset,
  }
}

// ======================= 
// Helper function to consume credits (use this when user performs actions)
// ======================= 
export async function consumeCredits(userId: string, creditsToConsume: number = 1) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        credits: true,
        purchasedCredits: true,
        dailyCreditsUsed: true,
        lastDailyReset: true,
      },
    })
    
    if (!user) {
      throw new Error("User not found")
    }
    
    const creditInfo = getTotalAvailableCredits(user)
    
    if (creditInfo.totalCredits < creditsToConsume) {
      throw new Error("Insufficient credits")
    }
    
    // Determine how to consume credits (daily first, then purchased)
    let dailyCreditsToConsume = Math.min(creditsToConsume, creditInfo.dailyCredits)
    let purchasedCreditsToConsume = creditsToConsume - dailyCreditsToConsume
    
    const updateData: any = {}
    
    // Reset daily credits if needed
    if (creditInfo.needsReset) {
      updateData.credits = 3
      updateData.dailyCreditsUsed = dailyCreditsToConsume
      updateData.lastDailyReset = new Date()
    } else {
      updateData.dailyCreditsUsed = user.dailyCreditsUsed + dailyCreditsToConsume
    }
    
    // Consume purchased credits if needed
    if (purchasedCreditsToConsume > 0) {
      updateData.purchasedCredits = user.purchasedCredits - purchasedCreditsToConsume
    }
    
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        credits: true,
        purchasedCredits: true,
        dailyCreditsUsed: true,
      },
    })
    
    return {
      success: true,
      creditsConsumed: creditsToConsume,
      remainingCredits: getTotalAvailableCredits({
        ...updatedUser,
        lastDailyReset: updateData.lastDailyReset || user.lastDailyReset,
      }).totalCredits,
    }
  } catch (error) {
    console.error("Error consuming credits:", error)
    throw error
  }
}