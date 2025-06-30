import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

// Helper function to fetch and log available variants (for debugging)
async function debugLemonSqueezyVariants() {
  const apiKey = process.env.LEMONSQUEEZY_API_KEY
  const storeId = process.env.LEMONSQUEEZY_STORE_ID
  
  try {
    console.log(`🔍 Debugging LemonSqueezy store ${storeId}...`)
    
    // Get all variants for the store
    const response = await fetch(`https://api.lemonsqueezy.com/v1/variants?filter[store_id]=${storeId}`, {
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Accept": "application/vnd.api+json",
      },
    })
    
    if (!response.ok) {
      console.error(`❌ Failed to fetch variants: ${response.status}`)
      return
    }
    
    const data = await response.json()
    console.log(`📦 Available variants in store ${storeId}:`)
    
    if (data.data && data.data.length > 0) {
      data.data.forEach((variant: any) => {
        console.log(`  - ID: ${variant.id}`)
        console.log(`    Name: ${variant.attributes.name}`)
        console.log(`    Price: $${variant.attributes.price / 100}`)
        console.log(`    Interval: ${variant.attributes.interval}`)
        console.log(`    Product ID: ${variant.relationships?.product?.data?.id}`)
        console.log('    ---')
      })
    } else {
      console.log('  No variants found in this store')
    }
    
  } catch (error) {
    console.error('❌ Error fetching variants:', error)
  }
}

// Plan configuration mapping - UPDATE THESE WITH YOUR ACTUAL VARIANT IDs
const PLAN_CONFIG = {
  // TODO: Replace these placeholder IDs with actual variant IDs from your LemonSqueezy store
  // Run the debug function above to get the correct IDs
  "873729": {
    name: "Pro",
    planType: "PRO",
    price: 9.99,
    interval: "month"
  },
  "874699": {
    name: "Enterprise", 
    planType: "ENTERPRISE",
    price: 49.99,
    interval: "month"
  }
} as const

type PlanId = keyof typeof PLAN_CONFIG

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await req.json()
    const { planId, returnUrl, debug } = body

    // Debug mode - fetch and display available variants
    if (debug === true) {
      await debugLemonSqueezyVariants()
      return NextResponse.json({ 
        message: "Debug info logged to console. Check your server logs for available variant IDs." 
      })
    }

    if (!planId) {
      return NextResponse.json({ error: "Plan ID required" }, { status: 400 })
    }

    // Validate plan ID
    if (!PLAN_CONFIG[planId as PlanId]) {
      console.error(`❌ Invalid plan ID: ${planId}`)
      console.log(`Available plan IDs: ${Object.keys(PLAN_CONFIG).join(', ')}`)
      return NextResponse.json({ 
        error: "Invalid plan ID",
        availablePlans: Object.keys(PLAN_CONFIG)
      }, { status: 400 })
    }

    const planConfig = PLAN_CONFIG[planId as PlanId]

    // Validate environment variables
    const requiredEnvVars = {
      LEMONSQUEEZY_API_KEY: process.env.LEMONSQUEEZY_API_KEY,
      LEMONSQUEEZY_STORE_ID: process.env.LEMONSQUEEZY_STORE_ID,
      NEXTAUTH_URL: process.env.NEXTAUTH_URL
    }

    for (const [key, value] of Object.entries(requiredEnvVars)) {
      if (!value) {
        console.error(`❌ Missing environment variable: ${key}`)
        return NextResponse.json({ error: "Server configuration error" }, { status: 500 })
      }
    }

    // Log environment variables (safely)
    console.log(`🔧 Using store ID: ${requiredEnvVars.LEMONSQUEEZY_STORE_ID}`)
    console.log(`🔧 API Key length: ${requiredEnvVars.LEMONSQUEEZY_API_KEY?.length} chars`)

    // Get user with subscription info
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { 
        id: true, 
        email: true, 
        name: true,
        planType: true,
        lemonSqueezyCustomerId: true,
        subscriptions: {
          where: { 
            status: { in: ["ACTIVE", "PAST_DUE"] }
          },
          orderBy: { currentPeriodEnd: 'desc' },
          take: 1
        },
      },
    })

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Check current subscription status
    const currentSubscription = user.subscriptions[0]
    const currentPlanType = user.planType || "FREE"
    const newPlanType = planConfig.planType

    // Determine if this is an upgrade, downgrade, or new subscription
    const planHierarchy = { "FREE": 0, "PRO": 1, "ENTERPRISE": 2 }
    const currentPlanLevel = planHierarchy[currentPlanType as keyof typeof planHierarchy] || 0
    const newPlanLevel = planHierarchy[newPlanType as keyof typeof planHierarchy] || 0

    const isUpgrade = newPlanLevel > currentPlanLevel
    const isDowngrade = newPlanLevel < currentPlanLevel
    const isSamePlan = currentPlanType === newPlanType

    console.log(`🎯 Checkout request: ${currentPlanType} → ${newPlanType} (Upgrade: ${isUpgrade}, Downgrade: ${isDowngrade}, Same: ${isSamePlan})`)

    // Handle same plan scenario
    if (isSamePlan && currentSubscription) {
      return NextResponse.json({ 
        error: `You already have an active ${planConfig.name} subscription`,
        currentPlan: currentPlanType,
        subscriptionEndDate: currentSubscription.currentPeriodEnd
      }, { status: 400 })
    }

    // Prepare checkout data
    const checkoutData = {
      data: {
        type: "checkouts",
        attributes: {
          checkout_options: {
            embed: false,
            media: false,
            logo: true,
          },
          checkout_data: {
            email: user.email,
            name: user.name || "",
            custom: {
              user_id: user.id,
              plan_type: newPlanType,
              current_plan: currentPlanType,
              is_upgrade: isUpgrade.toString(),
              is_downgrade: isDowngrade.toString(),
              timestamp: new Date().toISOString(),
            },
          },
          product_options: {
            enabled_variants: [planId],
            redirect_url: returnUrl || `${requiredEnvVars.NEXTAUTH_URL}/dashboard?checkout=success`,
            receipt_link_url: `${requiredEnvVars.NEXTAUTH_URL}/dashboard/billing`,
            receipt_thank_you_note: `Thank you for upgrading to ${planConfig.name}! Your new features are now available.`,
          },
          expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
        },
        relationships: {
          store: {
            data: {
              type: "stores",
              id: requiredEnvVars.LEMONSQUEEZY_STORE_ID,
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

    console.log(`🚀 Creating LemonSqueezy checkout for user ${user.id}, plan: ${planConfig.name}`)
    console.log(`🔧 Using variant ID: ${planId}`)
    console.log(`🔧 Checkout data:`, JSON.stringify(checkoutData, null, 2))

    // Create LemonSqueezy checkout
    const response = await fetch("https://api.lemonsqueezy.com/v1/checkouts", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${requiredEnvVars.LEMONSQUEEZY_API_KEY}`,
        "Content-Type": "application/vnd.api+json",
        "Accept": "application/vnd.api+json",
      },
      body: JSON.stringify(checkoutData),
    })

    const responseText = await response.text()
    console.log(`📋 LemonSqueezy response status: ${response.status}`)
    console.log(`📋 LemonSqueezy response: ${responseText}`)

    if (!response.ok) {
      console.error(`❌ LemonSqueezy API error: ${response.status} - ${responseText}`)
      
      // Parse error response for better debugging
      try {
        const errorData = JSON.parse(responseText)
        if (errorData.errors) {
          errorData.errors.forEach((error: any) => {
            console.error(`  Error: ${error.title} - ${error.detail}`)
            if (error.source?.pointer) {
              console.error(`  Source: ${error.source.pointer}`)
            }
          })
        }
      } catch (e) {
        // Response wasn't JSON
      }
      
      return NextResponse.json({ 
        error: "Failed to create checkout session",
        details: response.status >= 500 ? "Payment service temporarily unavailable" : "Invalid checkout configuration",
        debugInfo: process.env.NODE_ENV === 'development' ? responseText : undefined
      }, { status: 500 })
    }

    const checkout = JSON.parse(responseText)

    if (!checkout?.data?.attributes?.url) {
      console.error("❌ Invalid checkout response structure:", checkout)
      return NextResponse.json({ error: "Invalid checkout response" }, { status: 500 })
    }

    const checkoutUrl = checkout.data.attributes.url

    console.log(`✅ Checkout created successfully for user ${user.id}`)
    console.log(`📧 Checkout URL: ${checkoutUrl}`)

    // Log checkout attempt for debugging
    await prisma.purchase.create({
      data: {
        userId: user.id,
        lemonSqueezyId: checkout.data.id,
        type: "SUBSCRIPTION",
        productName: `${planConfig.name} Monthly`,
        planType: planConfig.planType,
        creditsGranted: 0,
        price: Math.round(planConfig.price * 100), // Convert to cents
        currency: "USD",
        status: "PENDING",
      },
    }).catch(error => {
      console.error("❌ Failed to log purchase attempt:", error)
      // Don't fail the checkout if logging fails
    })

    return NextResponse.json({
      success: true,
      checkoutUrl,
      planName: planConfig.name,
      planType: planConfig.planType,
      price: planConfig.price,
      isUpgrade,
      isDowngrade,
      currentPlan: currentPlanType,
    })

  } catch (error) {
    console.error("❌ Error creating subscription checkout:", error)
    
    // Return different error messages based on error type
    if (error instanceof Error) {
      if (error.message.includes("Network")) {
        return NextResponse.json({ 
          error: "Network error - please check your connection and try again" 
        }, { status: 503 })
      }
      
      if (error.message.includes("Unauthorized")) {
        return NextResponse.json({ 
          error: "Authentication failed - please log in again" 
        }, { status: 401 })
      }
    }

    return NextResponse.json({ 
      error: "An unexpected error occurred. Please try again later.",
      debugInfo: process.env.NODE_ENV === 'development' ? error instanceof Error ? error.message : String(error) : undefined
    }, { status: 500 })
  }
}