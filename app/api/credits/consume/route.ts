// =======================
// 2. POST /api/credits/consume - Consume credits for AI generation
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

    const { creditsNeeded, chatId, messageId } = await req.json()

    if (!creditsNeeded || creditsNeeded < 1) {
      return NextResponse.json({ error: "Invalid credits amount" }, { status: 400 })
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { credits: true, isPro: true },
    })

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    if (user.credits < creditsNeeded) {
      return NextResponse.json({ 
        error: "Insufficient credits",
        creditsAvailable: user.credits,
        creditsNeeded 
      }, { status: 402 })
    }

    // Consume credits and update message
    await prisma.$transaction([
      prisma.user.update({
        where: { id: session.user.id },
        data: { credits: user.credits - creditsNeeded },
      }),
      ...(messageId ? [prisma.message.update({
        where: { id: messageId },
        data: { creditsUsed: creditsNeeded },
      })] : []),
    ])

    return NextResponse.json({
      success: true,
      creditsRemaining: user.credits - creditsNeeded,
    })
  } catch (error) {
    console.error("Error consuming credits:", error)
    return NextResponse.json({ error: "Failed to consume credits" }, { status: 500 })
  }
}
