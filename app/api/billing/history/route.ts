// =======================
// 7. GET /api/billing/history - Get billing history
// =======================
import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const [subscriptions, purchases] = await Promise.all([
      prisma.subscription.findMany({
        where: { userId: session.user.id },
        orderBy: { createdAt: "desc" },
      }),
      prisma.purchase.findMany({
        where: { userId: session.user.id },
        orderBy: { createdAt: "desc" },
      }),
    ])

    return NextResponse.json({
      success: true,
      data: {
        subscriptions,
        purchases,
      },
    })
  } catch (error) {
    console.error("Error fetching billing history:", error)
    return NextResponse.json({ error: "Failed to fetch billing history" }, { status: 500 })
  }
}