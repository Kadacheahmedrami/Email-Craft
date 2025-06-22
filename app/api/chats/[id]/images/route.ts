import { type NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { createClient } from "@/lib/supabase"

// GET /api/chats/[id]/images - Get images for a specific chat
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions)
    const { id } = await params

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Verify chat belongs to user
    const chat = await prisma.chat.findFirst({
      where: {
        id: id,
        userId: session.user.id,
      },
    })

    if (!chat) {
      return NextResponse.json({ error: "Chat not found" }, { status: 404 })
    }

    const images = await prisma.image.findMany({
      where: {
        chatId: id,
      },
      select: {
        id: true,
        filename: true,
        originalName: true,
        url: true,
        size: true,
        mimeType: true,
        cidName: true,
        storagePath: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    })

    // Generate signed URLs for Supabase Storage if needed
    const supabase = createClient()
    const imagesWithSignedUrls = await Promise.all(
      images.map(async (image) => {
        if (image.storagePath) {
          try {
            const { data: signedUrlData } = await supabase.storage
              .from('chat-images')
              .createSignedUrl(image.storagePath, 3600) // 1 hour expiry
            
            return {
              ...image,
              url: signedUrlData?.signedUrl || image.url,
            }
          } catch (error) {
            console.error(`Failed to generate signed URL for image ${image.id}:`, error)
            return image
          }
        }
        return image
      })
    )

    return NextResponse.json({
      success: true,
      images: imagesWithSignedUrls,
    })
  } catch (error) {
    console.error("Error fetching chat images:", error)
    return NextResponse.json({ error: "Failed to fetch images" }, { status: 500 })
  }
}

// POST /api/chats/[id]/images - Upload images to a specific chat
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions)
    const { id } = await params

    console.log('POST /api/chats/[id]/images - Starting upload process')
    console.log('Session user ID:', session?.user?.id)
    console.log('Chat ID:', id)

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Verify chat belongs to user
    const chat = await prisma.chat.findFirst({
      where: {
        id: id,
        userId: session.user.id,
      },
    })

    if (!chat) {
      return NextResponse.json({ error: "Chat not found" }, { status: 404 })
    }

    let formData: FormData
    try {
      formData = await req.formData()
      console.log('Form data parsed successfully')
    } catch (error) {
      console.error("Failed to parse form data:", error)
      return NextResponse.json({ error: "Invalid form data" }, { status: 400 })
    }

    // Get files from different possible form field names
    let files = formData.getAll('files') as File[]
    if (!files || files.length === 0) {
      files = formData.getAll('file') as File[]
    }
    if (!files || files.length === 0) {
      files = formData.getAll('image') as File[]
    }
    if (!files || files.length === 0) {
      files = formData.getAll('images') as File[]
    }
    
    console.log('Files found:', files.length)
    
    if (!files || files.length === 0) {
      console.log('No files provided in form data')
      console.log('Form data keys:', Array.from(formData.keys()))
      return NextResponse.json({ error: "No files provided" }, { status: 400 })
    }

    // Validate files
    const maxFileSize = 10 * 1024 * 1024 // 10MB
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp']
    
    for (const file of files) {
      console.log('Validating file:', file.name, 'Type:', file.type, 'Size:', file.size)
      
      if (!file || !(file instanceof File)) {
        console.error('Invalid file format for:', file)
        return NextResponse.json({ error: "Invalid file format" }, { status: 400 })
      }
      
      if (file.size > maxFileSize) {
        console.error('File too large:', file.name, file.size)
        return NextResponse.json({ 
          error: `File ${file.name} is too large. Maximum size is 10MB.` 
        }, { status: 400 })
      }
      
      if (!allowedTypes.includes(file.type)) {
        console.error('Unsupported file type:', file.name, file.type)
        return NextResponse.json({ 
          error: `File ${file.name} has unsupported format. Only JPEG, PNG, GIF, and WebP are allowed.` 
        }, { status: 400 })
      }
    }

    const supabase = createClient()
    
    // **ENSURE BUCKET EXISTS - This is the key fix**
    console.log('Checking if chat-images bucket exists...')
    const { data: buckets, error: listError } = await supabase.storage.listBuckets()
    
    if (listError) {
      console.error('Error checking buckets:', listError)
      return NextResponse.json({ 
        error: "Storage configuration error", 
        details: listError.message 
      }, { status: 500 })
    }
    
    const bucketExists = buckets?.some(bucket => bucket.name === 'chat-images')
    console.log('Bucket exists:', bucketExists)
    
    if (!bucketExists) {
      console.log('Creating chat-images bucket...')
      const { data: createData, error: createError } = await supabase.storage.createBucket('chat-images', {
        public: true,
        allowedMimeTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
        fileSizeLimit: 10485760 // 10MB
      })
      
      if (createError) {
        console.error('Error creating bucket:', createError)
        return NextResponse.json({ 
          error: "Failed to create storage bucket", 
          details: createError.message 
        }, { status: 500 })
      }
      
      console.log('Bucket created successfully:', createData)
    }

    const uploadedImages = []
    const errors = []

    console.log('Starting file uploads...')

    for (const file of files) {
      try {
        console.log(`Uploading file: ${file.name}`)
        
        // Generate unique filename
        const fileExt = file.name.split('.').pop()?.toLowerCase() || 'jpg'
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`
        const filePath = `${session.user.id}/${id}/${fileName}`

        console.log('Generated file path:', filePath)

        // Convert File to ArrayBuffer for Supabase
        const arrayBuffer = await file.arrayBuffer()
        const fileBuffer = new Uint8Array(arrayBuffer)

        // Upload to Supabase Storage
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('chat-images')
          .upload(filePath, fileBuffer, {
            contentType: file.type,
            cacheControl: '3600',
            upsert: false
          })

        if (uploadError) {
          console.error('Supabase upload error:', uploadError)
          errors.push(`Failed to upload ${file.name}: ${uploadError.message}`)
          continue
        }

        console.log('Upload successful:', uploadData)

        // Get public URL
        const { data: urlData } = supabase.storage
          .from('chat-images')
          .getPublicUrl(filePath)

        console.log('Public URL generated:', urlData.publicUrl)

        // Save to database
        const imageRecord = await prisma.image.create({
          data: {
            chatId: id,
            userId: session.user.id,
            filename: fileName,
            originalName: file.name,
            url: urlData.publicUrl,
            size: file.size,
            mimeType: file.type,
            storagePath: filePath,
            cidName: null, // Set this if you have specific naming logic
          },
        })

        console.log('Database record created:', imageRecord.id)
        uploadedImages.push(imageRecord)
      } catch (error) {
        console.error(`Failed to upload file ${file.name}:`, error)
        errors.push(`Failed to upload ${file.name}: ${error instanceof Error ? error.message : 'Unknown error'}`)
      }
    }

    console.log(`Upload process completed. Success: ${uploadedImages.length}, Errors: ${errors.length}`)

    // Return response with success/error information
    const response = {
      success: uploadedImages.length > 0,
      images: uploadedImages,
      message: `Successfully uploaded ${uploadedImages.length} of ${files.length} files`,
      ...(errors.length > 0 && { errors })
    }

    return NextResponse.json(response, { 
      status: uploadedImages.length > 0 ? 200 : 400 
    })

  } catch (error) {
    console.error("Error uploading images:", error)
    return NextResponse.json({ 
      error: "Failed to upload images", 
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}

// DELETE /api/chats/[id]/images - Delete all images in a chat
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions)
    const { id } = await params

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Verify chat belongs to user
    const chat = await prisma.chat.findFirst({
      where: {
        id: id,
        userId: session.user.id,
      },
    })

    if (!chat) {
      return NextResponse.json({ error: "Chat not found" }, { status: 404 })
    }

    // Get all images for this chat
    const images = await prisma.image.findMany({
      where: {
        chatId: id,
        userId: session.user.id,
      },
    })

    const supabase = createClient()

    // Delete from Supabase Storage
    const filePaths = images
      .map(img => img.storagePath)
      .filter(path => path !== null) as string[]

    if (filePaths.length > 0) {
      const { error: deleteError } = await supabase.storage
        .from('chat-images')
        .remove(filePaths)

      if (deleteError) {
        console.error('Error deleting files from Supabase:', deleteError)
        // Continue with database deletion even if storage deletion fails
      }
    }

    // Delete from database
    await prisma.image.deleteMany({
      where: {
        chatId: id,
        userId: session.user.id,
      },
    })

    return NextResponse.json({
      success: true,
      message: `Deleted ${images.length} images`,
    })
  } catch (error) {
    console.error("Error deleting images:", error)
    return NextResponse.json({ error: "Failed to delete images" }, { status: 500 })
  }
}