"use client"

import { useState, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Input } from "@/components/ui/input"
import {
  Search,
  Upload,
  ImageIcon,
  Download,
  Eye,
  X,
  Loader2,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface ImageFile {
  id: string
  filename: string
  originalName: string
  url: string
  size: number
  mimeType: string
  createdAt: string
}

interface ImagesComponentProps {
  currentChatId: string | null
  onDrop: (acceptedFiles: File[], currentChatId: string | null, setIsUploading: (loading: boolean) => void, setUploadedImages: any, setActiveView: any) => void
  isDragActive: boolean
}

export function ImagesComponent({ currentChatId, onDrop, isDragActive }: ImagesComponentProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [isUploading, setIsUploading] = useState(false)
  const [uploadedImages, setUploadedImages] = useState<ImageFile[]>([])
  const [isLoadingImages, setIsLoadingImages] = useState(false)

  // Load images when currentChatId changes
  useEffect(() => {
    if (currentChatId) {
      loadImages()
    } else {
      setUploadedImages([])
    }
  }, [currentChatId])

  const loadImages = async () => {
    if (!currentChatId) return

    try {
      setIsLoadingImages(true)
      const response = await fetch(`/api/chats/${currentChatId}/images`)
      const data = await response.json()

      if (data.success) {
        setUploadedImages(data.images)
      }
    } catch (error) {
      console.error("Failed to load images:", error)
    } finally {
      setIsLoadingImages(false)
    }
  }

  const handleDrop = useCallback(
    (acceptedFiles: File[]) => {
      onDrop(acceptedFiles, currentChatId, setIsUploading, setUploadedImages, () => {})
    },
    [currentChatId, onDrop]
  )

  const removeImage = async (id: string) => {
    if (!currentChatId) return
    
    try {
      await fetch(`/api/chats/${currentChatId}/images/${id}`, { method: "DELETE" })
      setUploadedImages((prev) => prev.filter((img) => img.id !== id))
    } catch (error) {
      console.error("Failed to delete image:", error)
    }
  }

  const clearAllImages = async () => {
    if (!currentChatId || uploadedImages.length === 0) return

    try {
      await fetch(`/api/chats/${currentChatId}/images`, { method: "DELETE" })
      setUploadedImages([])
    } catch (error) {
      console.error("Failed to clear all images:", error)
      // Fallback: delete individually
      Promise.all(uploadedImages.map((img) => removeImage(img.id)))
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)

    if (diffInSeconds < 60) return "Just now"
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`
    return date.toLocaleDateString()
  }

  // Handle file input click for upload
  const handleUploadClick = () => {
    if (currentChatId) {
      const fileInput = document.createElement('input')
      fileInput.type = 'file'
      fileInput.multiple = true
      fileInput.accept = 'image/*'
      fileInput.onchange = (e) => {
        const files = Array.from((e.target as HTMLInputElement).files || [])
        if (files.length > 0) {
          handleDrop(files)
        }
      }
      fileInput.click()
    }
  }

  const filteredImages = uploadedImages.filter((img) => 
    img.originalName.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="h-full flex flex-col">
      {/* Search */}
      <div className="px-4 mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search images..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9 bg-muted/50 border-0 focus-visible:ring-1"
          />
        </div>
      </div>

      {/* Image Upload Area */}
      <div className="px-4 mb-4">
        <div
          className={cn(
            "border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-all duration-200",
            "hover:border-primary/50 hover:bg-primary/5",
            isDragActive ? "border-primary bg-primary/5" : "border-border/40",
            isUploading && "opacity-50 pointer-events-none",
            !currentChatId && "opacity-50 cursor-not-allowed",
          )}
          onClick={handleUploadClick}
        >
          <div className="w-10 h-10 bg-muted rounded-full flex items-center justify-center mx-auto mb-2">
            <Upload className={cn("h-5 w-5 text-muted-foreground", isUploading && "animate-pulse")} />
          </div>
          <p className="text-sm font-medium mb-1">
            {isUploading ? "Uploading..." : currentChatId ? "Upload Images" : "Select a chat first"}
          </p>
          <p className="text-xs text-muted-foreground">
            {currentChatId ? "Drag & drop or click to browse" : "Images are linked to specific chats"}
          </p>
        </div>
      </div>

      {/* Images List */}
      <ScrollArea className="flex-1 px-4">
        {isLoadingImages ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : !currentChatId ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-muted/50 rounded-full flex items-center justify-center mx-auto mb-4">
              <ImageIcon className="h-8 w-8 text-muted-foreground/50" />
            </div>
            <p className="text-sm font-medium mb-1">Select a chat to view images</p>
            <p className="text-xs text-muted-foreground">Images are organized by conversation</p>
          </div>
        ) : filteredImages.length === 0 ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-muted/50 rounded-full flex items-center justify-center mx-auto mb-4">
              <ImageIcon className="h-8 w-8 text-muted-foreground/50" />
            </div>
            <p className="text-sm font-medium mb-1">
              {searchQuery ? "No matching images" : "No images in this chat"}
            </p>
            <p className="text-xs text-muted-foreground">
              {searchQuery ? "Try a different search term" : "Upload images to use in your templates"}
            </p>
          </div>
        ) : (
          <div className="space-y-3 pb-4">
            {filteredImages.map((image) => (
              <div
                key={image.id}
                className="group border border-border/40 rounded-lg p-3 bg-card/50 hover:bg-card hover:border-border/60 transition-all duration-200"
              >
                {/* Image Preview */}
                <div className="aspect-video bg-muted/50 rounded-md mb-3 overflow-hidden">
                  <img
                    src={image.url || "/placeholder.svg"}
                    alt={image.originalName}
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Image Info */}
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{image.originalName}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatFileSize(image.size)} • {image.mimeType.split("/")[1].toUpperCase()}
                      </p>
                      <p className="text-xs text-muted-foreground">{formatTimeAgo(image.createdAt)}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeImage(image.id)}
                      className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="ghost" size="sm" className="h-7 px-2 flex-1 text-xs">
                      <Eye className="h-3 w-3 mr-1" />
                      View
                    </Button>
                    <Button variant="ghost" size="sm" className="h-7 px-2 flex-1 text-xs">
                      <Download className="h-3 w-3 mr-1" />
                      Save
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>

      {/* Clear All Button */}
      {uploadedImages.length > 0 && (
        <div className="p-4 border-t border-border/40">
          <Button
            variant="outline"
            size="sm"
            onClick={clearAllImages}
            className="w-full h-8 text-xs"
          >
            Clear All Images
          </Button>
        </div>
      )}
    </div>
  )
}