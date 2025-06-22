"use client"

import { useDropzone } from "react-dropzone"
import { cn } from "@/lib/utils"
import { Upload } from "lucide-react"
import { SidebarContent } from "./SidebarContent"

interface Chat {
  id: string
  title: string
  updatedAt: string
  messageCount: number
  imageCount: number
  hasTemplate: boolean
  lastMessage?: {
    content: string
    createdAt: string
    role: string
  }
}

interface ImageFile {
  id: string
  filename: string
  originalName: string
  url: string
  size: number
  mimeType: string
  createdAt: string
}

interface SidebarProps {
  session: { user: { name?: string; email?: string } }
  conversation: any[]
  onNewChat: () => void
  images: any[]
  onImagesChange: (images: any[]) => void
  isOpen: boolean
  onToggle: () => void
}

export function Sidebar({ 
  session,
  conversation,
  onNewChat,
  images: propsImages,
  onImagesChange,
  isOpen, 
  onToggle
}: SidebarProps) {
  
  const uploadToServer = async (file: File, currentChatId: string) => {
    if (!currentChatId) {
      throw new Error("No active chat selected")
    }

    const formData = new FormData()
    formData.append("file", file)
    formData.append("chatId", currentChatId)

    const response = await fetch(`/api/chats/${currentChatId}/images`, {
      method: "POST",
      body: formData,
    })

    if (!response.ok) throw new Error("Upload failed")

    const data = await response.json()
    return data.image
  }

  const onDrop = async (acceptedFiles: File[], currentChatId: string | null, setIsUploading: (loading: boolean) => void, setUploadedImages: any, setActiveView: any) => {
    if (!currentChatId) {
      alert("Please select a chat first before uploading images")
      return
    }

    setIsUploading(true)

    try {
      const uploadPromises = acceptedFiles.map((file) => uploadToServer(file, currentChatId))
      const newImages = await Promise.all(uploadPromises)

      setUploadedImages((prev: any[]) => [...newImages, ...prev])
      setActiveView("images")
    } catch (error) {
      console.error("Failed to upload images:", error)
      alert("Failed to upload images. Please try again.")
    } finally {
      setIsUploading(false)
    }
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: (files) => {
      // This will be passed down to SidebarContent to handle
    },
    accept: {
      "image/*": [".png", ".jpg", ".jpeg", ".gif", ".webp"],
    },
    multiple: true,
    noClick: true,
  })

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 lg:hidden" onClick={onToggle} />}

      {/* Sidebar Container */}
      <div
        {...getRootProps()}
        className={cn(
          "relative bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-r border-border/40 flex flex-col transition-all duration-300 ease-out z-50",
          "lg:relative lg:translate-x-0",
          isOpen
            ? "fixed inset-y-0 left-0 w-80 translate-x-0 shadow-xl"
            : "fixed inset-y-0 left-0 w-80 -translate-x-full lg:w-16 lg:translate-x-0",
          isDragActive && "bg-primary/5 border-primary/50",
        )}
      >
        <input {...getInputProps()} />

        {/* Drag Overlay */}
        {isDragActive && (
          <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-primary/5 border-2 border-dashed border-primary/50 rounded-lg flex items-center justify-center z-50 backdrop-blur-sm">
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Upload className="h-8 w-8 text-primary" />
              </div>
              <p className="text-lg font-medium text-primary mb-1">Drop your images here</p>
              <p className="text-sm text-muted-foreground">PNG, JPG, GIF up to 10MB each</p>
            </div>
          </div>
        )}

        <SidebarContent
          session={session}
          conversation={conversation}
          onNewChat={onNewChat}
          images={propsImages}
          onImagesChange={onImagesChange}
          isOpen={isOpen}
          onToggle={onToggle}
          onDrop={onDrop}
          isDragActive={isDragActive}
        />
      </div>
    </>
  )
}