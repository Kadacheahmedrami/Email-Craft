import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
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

// Send email using Nodemailer
async function sendEmailViaNodemailer(
  smtpConfig: {
    host: string
    port: number
    username: string
    password: string
  },
  mailOptions: {
    from: string
    to: string[]
    subject: string
    html: string
    text: string
    replyTo?: string
    attachments?: EmailAttachment[]
  }
) {
  console.log('[EMAIL] Creating transporter with config:', {
    host: smtpConfig.host,
    port: smtpConfig.port,
    secure: smtpConfig.port === 465,
    username: smtpConfig.username,
    // Don't log password
  })

  // Create transporter
  const transporter = nodemailer.createTransport({
    host: smtpConfig.host,
    port: smtpConfig.port,
    secure: smtpConfig.port === 465, // true for 465, false for other ports
    auth: {
      user: smtpConfig.username,
      pass: smtpConfig.password,
    },
  })

  console.log('[EMAIL] Verifying SMTP connection...')
  
  // Verify connection configuration
  try {
    await transporter.verify()
    console.log('[EMAIL] SMTP connection verified successfully')
  } catch (verifyError: any) {
    console.error('[EMAIL] SMTP verification failed:', {
      code: verifyError.code,
      command: verifyError.command,
      response: verifyError.response,
      responseCode: verifyError.responseCode,
    })
    
    // Add helpful error messages for common issues
    if (verifyError.code === 'EAUTH') {
      if (smtpConfig.host.includes('gmail')) {
        throw new Error(
          'Gmail authentication failed. You must use an App Password, not your regular Gmail password. ' +
          'Steps: 1) Enable 2-Step Verification in your Google Account, ' +
          '2) Go to https://myaccount.google.com/apppasswords, ' +
          '3) Generate an App Password for "Mail", ' +
          '4) Use that 16-character password instead of your regular password.'
        )
      }
      throw new Error(`SMTP Authentication failed: ${verifyError.response || verifyError.message}`)
    }
    throw verifyError
  }

  // Prepare attachments if any
  const emailAttachments = mailOptions.attachments?.map(att => ({
    filename: att.name,
    path: att.url,
    contentType: att.type,
  })) || []

  console.log('[EMAIL] Sending email to:', mailOptions.to)
  console.log('[EMAIL] Subject:', mailOptions.subject)
  console.log('[EMAIL] Attachments:', emailAttachments.length)

  // Send email
  const info = await transporter.sendMail({
    from: mailOptions.from,
    to: mailOptions.to.join(', '),
    subject: mailOptions.subject,
    text: mailOptions.text,
    html: mailOptions.html,
    replyTo: mailOptions.replyTo,
    attachments: emailAttachments,
  })

  console.log('[EMAIL] Email sent successfully:', {
    messageId: info.messageId,
    accepted: info.accepted,
    rejected: info.rejected,
  })

  return {
    messageId: info.messageId,
    accepted: info.accepted,
    rejected: info.rejected,
    response: info.response,
  }
}

export async function POST(req: NextRequest) {
  try {
    console.log('[EMAIL API] Received POST request')
    
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      console.log('[EMAIL API] Unauthorized - no session')
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    console.log('[EMAIL API] User authenticated:', session.user.email)

    const data: SendEmailRequest = await req.json()
    console.log('[EMAIL API] Request data:', {
      chatId: data.chatId,
      subject: data.subject,
      recipientCount: data.recipients?.length,
      smtpHost: data.smtpHost,
      smtpPort: data.smtpPort,
      hasTemplate: !!data.template,
    })

    // Validate required fields
    if (!data.subject || !data.template || !data.chatId) {
      return NextResponse.json({
        success: false,
        error: "Missing required fields",
        details: "Subject, template, and chat ID are required",
      }, { status: 400 })
    }

    // Validate SMTP configuration
    if (!data.smtpHost || !data.smtpPort || !data.smtpUsername || !data.smtpPassword) {
      return NextResponse.json({
        success: false,
        error: "Missing SMTP configuration",
        details: "SMTP host, port, username, and password are required",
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
      const plainText = htmlToPlainText(processedHtml)

      // Send email using Nodemailer
      const info = await sendEmailViaNodemailer(
        {
          host: data.smtpHost,
          port: data.smtpPort,
          username: data.smtpUsername,
          password: data.smtpPassword,
        },
        {
          from: `${senderName} <${senderEmail}>`,
          to: validRecipients.map(r => r.email),
          subject: data.subject,
          html: processedHtml,
          text: plainText,
          replyTo: data.replyTo,
          attachments: data.attachments,
        }
      )

      // Update status
      await prisma.emailSend.update({
        where: { id: emailSend.id },
        data: {
          status: "SENT",
          sentAt: new Date(),
          metadata: {
            messageId: info.messageId,
            service: "NODEMAILER",
            accepted: info.accepted,
            rejected: info.rejected,
            htmlProcessed: true,
          } as unknown as Prisma.InputJsonValue,
        },
      })

      return NextResponse.json({
        success: true,
        emailSendId: emailSend.id,
        messageId: info.messageId,
        recipients: validRecipients.length,
        accepted: info.accepted,
        rejected: info.rejected,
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

      console.error('[EMAIL API] Email Send Error:', {
        error: sendError.message,
        code: sendError.code,
        command: sendError.command,
        response: sendError.response,
        responseCode: sendError.responseCode,
      })
      
      return NextResponse.json({
        success: false,
        error: "Failed to send email",
        details: sendError instanceof Error ? sendError.message : String(sendError),
        code: sendError.code || "EMAIL_SEND_ERROR",
        helpUrl: sendError.code === 'EAUTH' && data.smtpHost?.includes('gmail') 
          ? 'https://support.google.com/mail/?p=BadCredentials' 
          : undefined,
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