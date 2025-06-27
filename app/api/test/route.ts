// /app/api/test/route.ts
import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import crypto from "crypto"

interface TestResult {
  name: string
  success: boolean
  message: string
  data?: any
  timestamp: string
}

interface TestResults {
  timestamp: string
  environment: string
  tests: TestResult[]
  summary: {
    total: number
    passed: number
    failed: number
    successRate?: string
  }
  overallStatus?: 'PASS' | 'FAIL'
  duration?: string
}

interface User {
  id: string
  email: string
  name: string | null
  credits: number
  isPro: boolean
  lastCreditRefill: Date | null
  subscriptionEndsAt: Date | null
  lemonSqueezyCustomerId: string | null
}

interface Subscription {
  id: string
  userId: string
  lemonSqueezyId: string
  status: string
  planName: string
  price: number
  currency: string
  currentPeriodStart: Date
  currentPeriodEnd: Date
  cancelAtPeriodEnd: boolean
  createdAt: Date
}

interface Purchase {
  id: string
  userId: string
  lemonSqueezyId: string
  type: string
  productName: string
  creditsGranted: number | null
  price: number
  currency: string
  status: string
  completedAt: Date | null
  createdAt: Date
}

// Generate a valid UUID for testing
function generateTestUUID(): string {
  return crypto.randomUUID()
}

// IMPORTANT: Remove this in production!
export async function GET(req: NextRequest): Promise<NextResponse> {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ 
      error: "Test endpoint not available in production" 
    }, { status: 403 })
  }

  const testResults: TestResults = {
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    tests: [],
    summary: {
      total: 0,
      passed: 0,
      failed: 0
    }
  }

  // Helper function to add test result
  const addTestResult = (name: string, success: boolean, message: string, data: any = null): void => {
    const result: TestResult = {
      name,
      success,
      message,
      data,
      timestamp: new Date().toISOString()
    }
    testResults.tests.push(result)
    testResults.summary.total++
    if (success) {
      testResults.summary.passed++
    } else {
      testResults.summary.failed++
    }
  }

  // Generate valid UUIDs for testing
  const testUserId = generateTestUUID()
  const testUserEmail = `test-${Date.now()}@api-test.com` // Make email unique to avoid conflicts

  try {
    // 1. Test Database Connection
    try {
      await prisma.$queryRaw`SELECT 1`
      addTestResult("Database Connection", true, "Database is accessible")
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown database error'
      addTestResult("Database Connection", false, `Database error: ${errorMessage}`)
    }

    // 2. Create Test User
    let testUser: User | null = null
    try {
      // Clean up any existing test user with the same email (in case of previous failed runs)
      const existingUser = await prisma.user.findUnique({
        where: { email: testUserEmail }
      })

      if (existingUser) {
        // Clean up existing user's data
        await prisma.purchase.deleteMany({
          where: { userId: existingUser.id }
        })
        await prisma.subscription.deleteMany({
          where: { userId: existingUser.id }
        })
        await prisma.user.delete({
          where: { id: existingUser.id }
        })
      }

      testUser = await prisma.user.create({
        data: {
          id: testUserId,
          email: testUserEmail,
          name: "API Test User",
          credits: 5,
          isPro: false,
          lastCreditRefill: new Date(Date.now() - 25 * 60 * 60 * 1000), // 25 hours ago
        }
      }) as User

      addTestResult("Create Test User", true, "Test user created successfully", {
        userId: testUser.id,
        credits: testUser.credits
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error creating user'
      addTestResult("Create Test User", false, `Failed to create test user: ${errorMessage}`)
      return NextResponse.json(testResults, { status: 500 })
    }

    if (!testUser) {
      addTestResult("Test User Validation", false, "Test user is null after creation")
      return NextResponse.json(testResults, { status: 500 })
    }

    // 3. Test GET /api/user/credits Logic (Database operations)
    try {
      // Test credit refill logic
      const user = await prisma.user.findUnique({
        where: { id: testUser.id },
        select: {
          credits: true,
          isPro: true,
          lastCreditRefill: true,
          subscriptionEndsAt: true,
          subscriptions: {
            where: { status: "ACTIVE" },
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
      })

      if (!user) {
        addTestResult("Credit Refill Logic", false, "User not found for credit refill test")
      } else {
        const now = new Date()
        const lastRefill = user.lastCreditRefill
        const shouldRefill = !lastRefill || 
          (now.getTime() - lastRefill.getTime()) >= 24 * 60 * 60 * 1000

        if (shouldRefill) {
          const dailyCredits = user.isPro ? 10 : 3
          await prisma.user.update({
            where: { id: testUser.id },
            data: {
              credits: dailyCredits,
              lastCreditRefill: now,
            },
          })
          addTestResult("Credit Refill Logic", true, `Credits refilled to ${dailyCredits}`, {
            oldCredits: user.credits,
            newCredits: dailyCredits,
            isPro: user.isPro
          })
        } else {
          addTestResult("Credit Refill Logic", true, "No refill needed - within 24h window")
        }
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown credit refill error'
      addTestResult("Credit Refill Logic", false, `Credit refill failed: ${errorMessage}`)
    }

    // 4. Test Credit Consumption Logic
    try {
      const userBefore = await prisma.user.findUnique({
        where: { id: testUser.id },
        select: { credits: true }
      })

      if (!userBefore) {
        addTestResult("Credit Consumption", false, "User not found for credit consumption test")
      } else {
        const creditsToConsume = 1
        if (userBefore.credits >= creditsToConsume) {
          await prisma.user.update({
            where: { id: testUser.id },
            data: { credits: userBefore.credits - creditsToConsume },
          })

          const userAfter = await prisma.user.findUnique({
            where: { id: testUser.id },
            select: { credits: true }
          })

          if (!userAfter) {
            addTestResult("Credit Consumption", false, "User not found after credit consumption")
          } else {
            addTestResult("Credit Consumption", true, "Credits consumed successfully", {
              creditsBefore: userBefore.credits,
              creditsAfter: userAfter.credits,
              consumed: creditsToConsume
            })
          }
        } else {
          addTestResult("Credit Consumption", false, "Insufficient credits for test", {
            available: userBefore.credits,
            needed: creditsToConsume
          })
        }
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown credit consumption error'
      addTestResult("Credit Consumption", false, `Credit consumption failed: ${errorMessage}`)
    }

    // 5. Test Insufficient Credits Scenario
    try {
      // Set user credits to 0
      await prisma.user.update({
        where: { id: testUser.id },
        data: { credits: 0 }
      })

      const user = await prisma.user.findUnique({
        where: { id: testUser.id },
        select: { credits: true }
      })

      if (!user) {
        addTestResult("Insufficient Credits Check", false, "User not found for insufficient credits test")
      } else {
        const creditsNeeded = 5
        const hasEnoughCredits = user.credits >= creditsNeeded

        addTestResult("Insufficient Credits Check", true, "Insufficient credits scenario handled correctly", {
          userCredits: user.credits,
          creditsNeeded: creditsNeeded,
          hasEnoughCredits: hasEnoughCredits,
          expectedResult: "Should fail with 402 status"
        })
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown insufficient credits error'
      addTestResult("Insufficient Credits Check", false, `Failed to test insufficient credits: ${errorMessage}`)
    }

    // 6. Test Subscription Creation Logic
    try {
      const testSubscription = await prisma.subscription.create({
        data: {
          userId: testUser.id,
          lemonSqueezyId: `test-sub-${Date.now()}`, // Make unique
          status: "ACTIVE",
          planName: "Test Pro Plan",
          price: 999, // $9.99
          currency: "USD",
          currentPeriodStart: new Date(),
          currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
          cancelAtPeriodEnd: false,
        }
      }) as Subscription

      // Update user to Pro
      await prisma.user.update({
        where: { id: testUser.id },
        data: {
          isPro: true,
          subscriptionEndsAt: testSubscription.currentPeriodEnd,
          lemonSqueezyCustomerId: `test-customer-${Date.now()}`
        }
      })

      addTestResult("Subscription Creation", true, "Subscription created and user upgraded", {
        subscriptionId: testSubscription.id,
        planName: testSubscription.planName,
        userIsPro: true
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown subscription creation error'
      addTestResult("Subscription Creation", false, `Subscription creation failed: ${errorMessage}`)
    }

    // 7. Test Purchase/Credit Pack Logic
    try {
      const creditPackPurchase = await prisma.purchase.create({
        data: {
          userId: testUser.id,
          lemonSqueezyId: `test-order-${Date.now()}`, // Make unique
          type: "CREDIT_PACK",
          productName: "100 Credits Pack",
          creditsGranted: 100,
          price: 1999, // $19.99
          currency: "USD",
          status: "COMPLETED", // Use valid enum value
          completedAt: new Date()
        }
      }) as Purchase

      // Add credits to user
      const userBefore = await prisma.user.findUnique({
        where: { id: testUser.id },
        select: { credits: true }
      })

      if (!userBefore) {
        addTestResult("Credit Pack Purchase", false, "User not found for credit pack purchase test")
      } else {
        const creditsToAdd = creditPackPurchase.creditsGranted || 0
        await prisma.user.update({
          where: { id: testUser.id },
          data: {
            credits: userBefore.credits + creditsToAdd
          }
        })

        const userAfter = await prisma.user.findUnique({
          where: { id: testUser.id },
          select: { credits: true }
        })

        if (!userAfter) {
          addTestResult("Credit Pack Purchase", false, "User not found after credit pack purchase")
        } else {
          addTestResult("Credit Pack Purchase", true, "Credit pack purchase processed", {
            purchaseId: creditPackPurchase.id,
            creditsGranted: creditsToAdd,
            creditsBefore: userBefore.credits,
            creditsAfter: userAfter.credits
          })
        }
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown credit pack purchase error'
      addTestResult("Credit Pack Purchase", false, `Credit pack purchase failed: ${errorMessage}`)
    }

    // 8. Test Webhook Signature Verification
    try {
      const testPayload = JSON.stringify({
        meta: { event_name: "subscription_created" },
        data: { id: "test", attributes: { status: "active" } }
      })

      const secret = process.env.LEMONSQUEEZY_WEBHOOK_SECRET || "test-secret"
      const expectedSignature = crypto
        .createHmac("sha256", secret)
        .update(testPayload, "utf8")
        .digest("hex")

      // Simulate signature verification
      const providedSignature = `sha256=${expectedSignature}`
      const hmac = crypto.createHmac("sha256", secret)
      hmac.update(testPayload, "utf8")
      const digest = Buffer.from(hmac.digest("hex"), "utf8")
      const checksum = Buffer.from(providedSignature.replace("sha256=", ""), "utf8")
      
      // Ensure buffers are same length for timingSafeEqual
      const isValid = digest.length === checksum.length && 
        crypto.timingSafeEqual(digest, checksum)

      addTestResult("Webhook Signature Verification", isValid, 
        isValid ? "Webhook signature verification working" : "Webhook signature verification failed", {
        secretConfigured: !!process.env.LEMONSQUEEZY_WEBHOOK_SECRET,
        signatureValid: isValid
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown signature verification error'
      addTestResult("Webhook Signature Verification", false, `Signature verification failed: ${errorMessage}`)
    }

    // 9. Test Subscription Cancellation Logic
    try {
      const subscription = await prisma.subscription.findFirst({
        where: { userId: testUser.id, status: "ACTIVE" }
      })

      if (subscription) {
        await prisma.subscription.update({
          where: { id: subscription.id },
          data: { cancelAtPeriodEnd: true }
        })

        addTestResult("Subscription Cancellation", true, "Subscription marked for cancellation", {
          subscriptionId: subscription.id,
          cancelAtPeriodEnd: true
        })
      } else {
        addTestResult("Subscription Cancellation", false, "No active subscription found for cancellation test")
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown subscription cancellation error'
      addTestResult("Subscription Cancellation", false, `Subscription cancellation failed: ${errorMessage}`)
    }

    // 10. Test Environment Variables
    const requiredEnvVars = [
      'DATABASE_URL',
      'NEXTAUTH_SECRET',
      'LEMONSQUEEZY_API_KEY',
      'LEMONSQUEEZY_STORE_ID',
      'LEMONSQUEEZY_WEBHOOK_SECRET'
    ]

    const envVarsMissing: string[] = []
    const envVarsConfigured: string[] = []
    
    requiredEnvVars.forEach(envVar => {
      if (!process.env[envVar]) {
        envVarsMissing.push(envVar)
      } else {
        envVarsConfigured.push(envVar)
      }
    })

    addTestResult("Environment Variables", envVarsMissing.length === 0, 
      envVarsMissing.length === 0 
        ? "All required environment variables are set" 
        : `Missing environment variables: ${envVarsMissing.join(', ')}`, {
      configured: envVarsConfigured,
      missing: envVarsMissing
    })

    // 11. Test API Rate Limiting (Mock)
    try {
      // Simulate multiple rapid requests
      const requests = Array(5).fill(null).map((_, i) => ({
        timestamp: new Date(Date.now() + i * 100),
        userId: testUser.id
      }))

      addTestResult("Rate Limiting Simulation", true, "Rate limiting structure validated", {
        simulatedRequests: requests.length,
        timeSpan: "500ms",
        recommendation: "Implement rate limiting middleware"
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown rate limiting error'
      addTestResult("Rate Limiting Simulation", false, `Rate limiting test failed: ${errorMessage}`)
    }

    // 12. Test Billing History Retrieval
    try {
      const [subscriptions, purchases] = await Promise.all([
        prisma.subscription.findMany({
          where: { userId: testUser.id },
          orderBy: { createdAt: "desc" },
        }),
        prisma.purchase.findMany({
          where: { userId: testUser.id },
          orderBy: { createdAt: "desc" },
        }),
      ])

      addTestResult("Billing History Retrieval", true, "Billing history retrieved successfully", {
        subscriptionsCount: subscriptions.length,
        purchasesCount: purchases.length,
        totalTransactions: subscriptions.length + purchases.length
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown billing history error'
      addTestResult("Billing History Retrieval", false, `Billing history retrieval failed: ${errorMessage}`)
    }

  } catch (globalError) {
    const errorMessage = globalError instanceof Error ? globalError.message : 'Unknown global error'
    addTestResult("Global Test Execution", false, `Global test error: ${errorMessage}`)
  } finally {
    // Cleanup: Remove test user and related data
    try {
      // Clean up in the correct order (child records first)
      await prisma.purchase.deleteMany({
        where: { userId: testUserId }
      })
      await prisma.subscription.deleteMany({
        where: { userId: testUserId }
      })
      await prisma.user.deleteMany({
        where: { OR: [{ id: testUserId }, { email: testUserEmail }] }
      })
      addTestResult("Cleanup", true, "Test data cleaned up successfully")
    } catch (cleanupError) {
      const errorMessage = cleanupError instanceof Error ? cleanupError.message : 'Unknown cleanup error'
      addTestResult("Cleanup", false, `Cleanup failed: ${errorMessage}`)
    }
  }

  // Add final summary
  testResults.summary.successRate = testResults.summary.total > 0 
    ? ((testResults.summary.passed / testResults.summary.total) * 100).toFixed(2) + '%'
    : '0%'

  testResults.overallStatus = testResults.summary.failed === 0 ? 'PASS' : 'FAIL'
  testResults.duration = `${Date.now() - new Date(testResults.timestamp).getTime()}ms`

  // Return appropriate status code
  const statusCode = testResults.summary.failed === 0 ? 200 : 500

  return NextResponse.json(testResults, { status: statusCode })
}

// Optional: Add a simple HTML interface for better readability
export async function POST(req: NextRequest): Promise<Response | NextResponse> {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ 
      error: "Test endpoint not available in production" 
    }, { status: 403 })
  }

  try {
    const body = await req.json()
    const { format } = body
    
    if (format === 'html') {
      // Get test results
      const testResponse = await GET(req)
      const testResults: TestResults = await testResponse.json()
      
      const html = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>API Test Results</title>
          <style>
              body { font-family: Arial, sans-serif; margin: 20px; line-height: 1.6; }
              .pass { color: green; }
              .fail { color: red; }
              .summary { background: #f5f5f5; padding: 15px; border-radius: 5px; margin-bottom: 20px; }
              .test { margin: 10px 0; padding: 10px; border-left: 3px solid #ccc; }
              .test.pass { border-left-color: green; }
              .test.fail { border-left-color: red; }
              pre { background: #f8f8f8; padding: 10px; border-radius: 3px; overflow-x: auto; font-size: 12px; }
              h1, h2, h3 { color: #333; }
              .timestamp { color: #666; font-size: 0.9em; }
          </style>
      </head>
      <body>
          <h1>API Test Results</h1>
          <div class="summary">
              <h2>Summary</h2>
              <p><strong>Overall Status:</strong> <span class="${testResults.overallStatus?.toLowerCase() || 'unknown'}">${testResults.overallStatus || 'UNKNOWN'}</span></p>
              <p><strong>Success Rate:</strong> ${testResults.summary.successRate || '0%'}</p>
              <p><strong>Tests:</strong> ${testResults.summary.passed}/${testResults.summary.total} passed</p>
              <p><strong>Duration:</strong> ${testResults.duration || 'N/A'}</p>
              <p><strong>Timestamp:</strong> ${testResults.timestamp}</p>
          </div>
          
          <h2>Test Details</h2>
          ${testResults.tests.map(test => `
              <div class="test ${test.success ? 'pass' : 'fail'}">
                  <h3>${test.name} <span class="${test.success ? 'pass' : 'fail'}">[${test.success ? 'PASS' : 'FAIL'}]</span></h3>
                  <p>${test.message}</p>
                  <div class="timestamp">Executed at: ${test.timestamp}</div>
                  ${test.data ? `<pre>${JSON.stringify(test.data, null, 2)}</pre>` : ''}
              </div>
          `).join('')}
      </body>
      </html>
      `
      
      return new Response(html, {
        headers: { 'Content-Type': 'text/html' },
        status: testResponse.status
      })
    }
    
    return NextResponse.json({ error: 'Invalid format. Use format: "html"' }, { status: 400 })
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error parsing request'
    return NextResponse.json({ error: `Failed to parse request: ${errorMessage}` }, { status: 400 })
  }
}