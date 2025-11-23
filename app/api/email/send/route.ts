import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import juice from "juice"
import type { Prisma } from "@prisma/client"
import nodemailer from "nodemailer"

interface EmailRecipient {
  email: string
  name?: string
}

interface EmailAttachment {
  id: string
  name: string
  url: string
  type: string
  size: number
}

interface SendEmailRequest {
  chatId: string
  subject: string
  senderName?: string
  recipients: EmailRecipient[]
  replyTo?: string
  template: string
  attachments?: EmailAttachment[]
  smtpHost: string
  smtpPort: number
  smtpUsername: string
  smtpPassword: string
}

// Convert HTML to plain text
const htmlToPlainText = (html: string): string => {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<\/div>/gi, '\n')
    .replace(/<\/h[1-6]>/gi, '\n\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<\/li>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .replace(/\n\s+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

// Process HTML for email compatibility
const processHtmlForEmail = (html: string): string => {
  if (!html.trim().toLowerCase().startsWith('<!doctype') && 
      !html.trim().toLowerCase().startsWith('<html')) {
    return `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="x-apple-disable-message-reformatting" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <title></title>
</head>
<body style="margin:0;padding:0;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
${html}
</body>
</html>`
  }
  return html
}

// Inline CSS and optimize for email clients
const optimizeHtmlForEmail = (html: string): string => {
  try {
    let optimizedHtml = juice(html, {
      removeStyleTags: true,
      preserveMediaQueries: false,
      preserveFontFaces: false,
      preserveKeyFrames: false,
      preserveImportant: true,
      preservePseudos: false,
      inlinePseudoElements: false,
      webResources: {
        images: false,
        links: false,
        scripts: false
      },
      xmlMode: false,
      applyAttributesTableElements: true,
      insertPreservedExtraCss: false
    })

    // Email client compatibility fixes
    return optimizedHtml
      .replace(/<table(?![^>]*cellpadding)/g, '<table cellpadding="0" cellspacing="0" border="0"')
      .replace(/<img([^>]*?)>/g, '<img$1 style="display:block; border:0; outline:none; text-decoration:none;">')
      .replace(/line-height:\s*(\d+(?:\.\d+)?);/g, 'line-height:$1; mso-line-height-rule:exactly;')
      .replace(/box-shadow:[^;]+;/g, '')
      .replace(/text-shadow:[^;]+;/g, '')
      .replace(/transform:[^;]+;/g, '')
  } catch {
    return html
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const data: SendEmailRequest = await req.json()

    // Validate required fields
    if (!data.subject || !data.template || !data.chatId || !data.smtpHost || !data.smtpPort || !data.smtpUsername || !data.smtpPassword) {
      return NextResponse.json({
        success: false,
        error: "Missing required fields",
        details: "Subject, template, chat ID, and SMTP credentials are required",
      }, { status: 400 })
    }

    const validRecipients = data.recipients?.filter(r => r.email?.includes("@") && r.email?.includes(".")) || []

    if (validRecipients.length === 0) {
      return NextResponse.json({
        success: false,
        error: "No valid recipient emails provided",
      }, { status: 400 })
    }

    const senderEmail = session.user.email
    const senderName = data.senderName || session.user.name || "User"

    if (!senderEmail) {
      return NextResponse.json({
        success: false,
        error: "User email not found",
        code: "MISSING_SENDER_EMAIL",
      }, { status: 400 })
    }

    // Check if user has access to the chat
    const chat = await prisma.chat.findFirst({
      where: { id: data.chatId, userId: session.user.id },
    })

    if (!chat) {
      return NextResponse.json({ error: "Chat not found" }, { status: 404 })
    }

    // Create email send record
    const emailSend = await prisma.emailSend.create({
      data: {
        chatId: data.chatId,
        userId: session.user.id,
        subject: data.subject,
        senderName: senderName,
        senderEmail: senderEmail,
        recipients: validRecipients as unknown as Prisma.InputJsonValue,
        templateHtml: data.template,
        attachments: (data.attachments || []) as unknown as Prisma.InputJsonValue,
        status: "PENDING",
      },
    })

    try {
      // Process HTML for email
      const processedHtml = processHtmlForEmail(data.template)
      const finalHtml = optimizeHtmlForEmail(processedHtml)

      // Create transporter
      const transporter = nodemailer.createTransporter({
        host: data.smtpHost,
        port: data.smtpPort,
        secure: data.smtpPort === 465, // Use SSL for port 465, otherwise TLS
        auth: {
          user: data.smtpUsername,
          pass: data.smtpPassword
        }
      })

      // Prepare attachments
      const attachments = (data.attachments || []).map(att => ({
        filename: att.name,
        path: att.url
      }))

      // Send email
      const info = await transporter.sendMail({
        from: `"${senderName}" <${senderEmail}>`,
        to: validRecipients.map(r => r.email).join(', '),
        subject: data.subject,
        html: finalHtml,
        text: htmlToPlainText(finalHtml),
        replyTo: data.replyTo,
        attachments: attachments
      })

      // Update status
      await prisma.emailSend.update({
        where: { id: emailSend.id },
        data: {
          status: "SENT",
          sentAt: new Date(),
          metadata: {
            messageId: info.messageId,
            service: "SMTP",
            htmlProcessed: true,
          } as unknown as Prisma.InputJsonValue,
        },
      })

      return NextResponse.json({
        success: true,
        emailSendId: emailSend.id,
        messageId: info.messageId,
        recipients: validRecipients.length,
        timestamp: new Date().toISOString(),
      })

    } catch (sendError: any) {
      // Update failed status
      await prisma.emailSend.update({
        where: { id: emailSend.id },
        data: {
          status: "FAILED",
          errorMessage: sendError instanceof Error ? sendError.message : String(sendError),
        },
      })

      console.error("SMTP Error:", sendError)
      return NextResponse.json({
        success: false,
        error: "Failed to send email via SMTP",
        details: sendError instanceof Error ? sendError.message : String(sendError),
        code: "SMTP_ERROR",
      }, { status: 500 })
    }

  } catch (error) {
    console.error("API Error:", error)
    return NextResponse.json({
      success: false,
      error: "Failed to send email",
      details: error instanceof Error ? error.message : String(error),
      code: "SEND_FAILED",
    }, { status: 500 })
  }
}

// GET /api/email/send - Get email send history
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const chatId = searchParams.get("chatId")

    const emailSends = await prisma.emailSend.findMany({
      where: {
        userId: session.user.id,
        ...(chatId && { chatId }),
      },
      include: {
        chat: {
          select: { title: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    })

    return NextResponse.json({
      success: true,
      emailSends,
    })
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch email sends" }, { status: 500 })
  }
}