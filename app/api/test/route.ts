// Create this file: pages/api/debug/variants.ts or app/api/debug/variants/route.ts

import { type NextRequest, NextResponse } from "next/server"

export async function GET(req: NextRequest) {
  const apiKey = process.env.LEMONSQUEEZY_API_KEY
  const storeId = process.env.LEMONSQUEEZY_STORE_ID
  
  if (!apiKey || !storeId) {
    return NextResponse.json({ 
      error: "Missing LEMONSQUEEZY_API_KEY or LEMONSQUEEZY_STORE_ID" 
    }, { status: 500 })
  }

  try {
    console.log(`🔍 Fetching variants for store ${storeId}...`)
    
    const response = await fetch(`https://api.lemonsqueezy.com/v1/variants`, {
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Accept": "application/vnd.api+json",
      },
    })
    
    if (!response.ok) {
      const errorText = await response.text()
      console.error(`❌ LemonSqueezy API error: ${response.status} - ${errorText}`)
      return NextResponse.json({ 
        error: `LemonSqueezy API error: ${response.status}`,
        details: errorText
      }, { status: response.status })
    }
    
    const data = await response.json()
    
    if (!data.data || data.data.length === 0) {
      return NextResponse.json({ 
        message: "No variants found in this store",
        storeId: storeId
      })
    }

    // Format the variants for easy copying
    const variants = data.data.map((variant: any) => ({
      id: variant.id,
      name: variant.attributes.name,
      price: variant.attributes.price / 100, // Convert from cents
      interval: variant.attributes.interval,
      intervalCount: variant.attributes.interval_count,
      productId: variant.relationships?.product?.data?.id,
      status: variant.attributes.status
    }))

    // Generate the PLAN_CONFIG object
    const planConfig = variants.reduce((config: any, variant: any) => {
      // Try to determine plan type from name
      let planType = "PRO"
      const name = variant.name.toLowerCase()
      if (name.includes('enterprise') || name.includes('business')) {
        planType = "ENTERPRISE"
      } else if (name.includes('basic') || name.includes('starter')) {
        planType = "BASIC"
      }

      config[variant.id] = {
        name: variant.name,
        planType: planType,
        price: variant.price,
        interval: variant.interval
      }
      return config
    }, {})

    return NextResponse.json({
      success: true,
      storeId: storeId,
      totalVariants: variants.length,
      variants: variants,
      generatedPlanConfig: planConfig,
      copyPasteConfig: `
// Copy this to your checkout route:
const PLAN_CONFIG = ${JSON.stringify(planConfig, null, 2)} as const
      `
    })

  } catch (error) {
    console.error('❌ Error fetching variants:', error)
    return NextResponse.json({ 
      error: "Failed to fetch variants",
      details: error instanceof Error ? error.message : String(error)
    }, { status: 500 })
  }
}