import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { createClient } from "@/lib/supabase"

// GET /api/chats/[id]/images/[imageId] - Get a specific image
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; imageId: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    const { id: chatId, imageId } = await params

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Find the image and verify ownership
    const image = await prisma.image.findFirst({
      where: {
        id: imageId,
        chatId: chatId,
        userId: session.user.id,
      },
    })

    if (!image) {
      return NextResponse.json({ error: "Image not found" }, { status: 404 })
    }

    // Generate signed URL if using Supabase Storage
    const supabase = createClient()
    let imageUrl = image.url

    if (image.storagePath) {
      try {
        const { data: signedUrlData, error } = await supabase.storage
          .from('chat-images')
          .createSignedUrl(image.storagePath, 3600) // 1 hour expiry
        
        if (!error && signedUrlData?.signedUrl) {
          imageUrl = signedUrlData.signedUrl
        }
      } catch (error) {
        console.error(`Failed to generate signed URL for image ${imageId}:`, error)
      }
    }

    return NextResponse.json({
      success: true,
      image: {
        ...image,
        url: imageUrl,
      },
    })
  } catch (error) {
    console.error("Error fetching image:", error)
    return NextResponse.json({ error: "Failed to fetch image" }, { status: 500 })
  }
}

// DELETE /api/chats/[id]/images/[imageId] - Delete a specific image
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; imageId: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    const { id: chatId, imageId } = await params

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Find the image and verify ownership
    const image = await prisma.image.findFirst({
      where: {
        id: imageId,
        chatId: chatId,
        userId: session.user.id,
      },
    })

    if (!image) {
      return NextResponse.json({ error: "Image not found" }, { status: 404 })
    }

    const supabase = createClient()

    // Delete from Supabase Storage if storagePath exists
    if (image.storagePath) {
      const { error: deleteError } = await supabase.storage
        .from('chat-images')
        .remove([image.storagePath])

      if (deleteError) {
        console.error('Error deleting file from Supabase:', deleteError)
        // Continue with database deletion even if storage deletion fails
      }
    }

    // Delete from database
    await prisma.image.delete({
      where: {
        id: imageId,
      },
    })

    return NextResponse.json({
      success: true,
      message: "Image deleted successfully",
    })
  } catch (error) {
    console.error("Error deleting image:", error)
    return NextResponse.json({ error: "Failed to delete image" }, { status: 500 })
  }
}

// PUT /api/chats/[id]/images/[imageId] - Update image metadata
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; imageId: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    const { id: chatId, imageId } = await params

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await req.json()
    const { cidName, originalName } = body

    // Find the image and verify ownership
    const existingImage = await prisma.image.findFirst({
      where: {
        id: imageId,
        chatId: chatId,
        userId: session.user.id,
      },
    })

    if (!existingImage) {
      return NextResponse.json({ error: "Image not found" }, { status: 404 })
    }

    // Update image metadata
    const updatedImage = await prisma.image.update({
      where: {
        id: imageId,
      },
      data: {
        ...(cidName !== undefined && { cidName }),
        ...(originalName !== undefined && { originalName }),
      },
    })

    return NextResponse.json({
      success: true,
      image: updatedImage,
      message: "Image updated successfully",
    })
  } catch (error) {
    console.error("Error updating image:", error)
    return NextResponse.json({ error: "Failed to update image" }, { status: 500 })
  }
}