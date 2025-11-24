"use client"

import { useState, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"
import {
  Search,
  Upload,
  ImageIcon,
  Download,
  Eye,
  X,
  Loader2,
  AlertCircle,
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
  onDrop?: (acceptedFiles: File[], currentChatId: string | null, setIsUploading: (loading: boolean) => void, setUploadedImages: any, setActiveView: any) => void
  isDragActive?: boolean
}

export function ImagesComponent({ currentChatId, onDrop, isDragActive = false }: ImagesComponentProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [isUploading, setIsUploading] = useState(false)
  const [uploadedImages, setUploadedImages] = useState<ImageFile[]>([])
  const [isLoadingImages, setIsLoadingImages] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()

  // Load images when currentChatId changes
  useEffect(() => {
    if (currentChatId) {
      loadImages()
    } else {
      setUploadedImages([])
      setError(null)
    }
  }, [currentChatId])

  const loadImages = async () => {
    if (!currentChatId) return

    try {
      setIsLoadingImages(true)
      setError(null)
      
      console.log('Loading images for chat:', currentChatId)
      
      const response = await fetch(`/api/chats/${currentChatId}/images`)
      
      console.log('Load images response status:', response.status)
      
      if (!response.ok) {
        const errorText = await response.text()
        console.error('Load images error response:', errorText)
        throw new Error(`Failed to load images: ${response.status} ${response.statusText}`)
      }
      
      const data = await response.json()
      console.log('Load images response data:', data)

      if (data.success) {
        setUploadedImages(data.images || [])
      } else {
        throw new Error(data.error || 'Failed to load images')
      }
    } catch (error) {
      console.error("Failed to load images:", error)
      setError(error instanceof Error ? error.message : 'Failed to load images')
      toast({
        title: "Error",
        description: "Failed to load images. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoadingImages(false)
    }
  }

  const uploadImages = async (files: File[]) => {
    if (!currentChatId || files.length === 0) {
      console.error('Upload failed: missing chatId or files', { currentChatId, filesCount: files.length })
      return
    }

    try {
      setIsUploading(true)
      setError(null)
      
      console.log('Starting upload for chat:', currentChatId)
      console.log('Files to upload:', files.map(f => ({ name: f.name, size: f.size, type: f.type })))
      
      const formData = new FormData()
      
      // Validate files before upload
      const maxFileSize = 10 * 1024 * 1024 // 10MB
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp']
      
      for (const file of files) {
        if (file.size > maxFileSize) {
          throw new Error(`File ${file.name} is too large. Maximum size is 10MB.`)
        }
        if (!allowedTypes.includes(file.type)) {
          throw new Error(`File ${file.name} has unsupported format. Only JPEG, PNG, GIF, and WebP are allowed.`)
        }
        formData.append('files', file)
      }

      console.log('FormData created, making request...')

      const response = await fetch(`/api/chats/${currentChatId}/images`, {
        method: 'POST',
        body: formData,
      })

      console.log('Upload response status:', response.status)
      console.log('Upload response headers:', Object.fromEntries(response.headers.entries()))

      if (!response.ok) {
        const errorText = await response.text()
        console.error('Upload error response:', errorText)
        
        try {
          const errorData = JSON.parse(errorText)
          throw new Error(errorData.error || errorData.details || `Upload failed: ${response.status} ${response.statusText}`)
        } catch (parseError) {
          throw new Error(`Upload failed: ${response.status} ${response.statusText}. ${errorText}`)
        }
      }

      const data = await response.json()
      console.log('Upload response data:', data)

      if (data.success) {
        // Add new images to the beginning of the list
        setUploadedImages(prev => [...data.images, ...prev])
        toast({
          title: "Success",
          description: data.message || `Uploaded ${data.images.length} images`,
        })
        
        if (data.errors && data.errors.length > 0) {
          console.warn('Some uploads had errors:', data.errors)
          toast({
            title: "Partial Success",
            description: `Some files failed to upload. Check console for details.`,
            variant: "destructive",
          })
        }
      } else {
        throw new Error(data.error || 'Upload failed')
      }
    } catch (error) {
      console.error("Failed to upload images:", error)
      setError(error instanceof Error ? error.message : "Failed to upload images")
      toast({
        title: "Upload Error",
        description: error instanceof Error ? error.message : "Failed to upload images",
        variant: "destructive",
      })
    } finally {
      setIsUploading(false)
    }
  }

  const handleDrop = useCallback(
    (acceptedFiles: File[]) => {
      console.log('Handle drop called with files:', acceptedFiles.map(f => f.name))
      
      if (onDrop) {
        console.log('Using custom onDrop handler')
        onDrop(acceptedFiles, currentChatId, setIsUploading, setUploadedImages, () => {})
      } else {
        console.log('Using default upload handler')
        uploadImages(acceptedFiles)
      }
    },
    [currentChatId, onDrop]
  )

  const removeImage = async (id: string) => {
    if (!currentChatId) return
    
    try {
      console.log('Removing image:', id)
      
      const response = await fetch(`/api/chats/${currentChatId}/images/${id}`, { 
        method: "DELETE" 
      })

      console.log('Remove image response status:', response.status)

      if (!response.ok) {
        const errorText = await response.text()
        console.error('Remove image error response:', errorText)
        throw new Error(`Failed to delete image: ${response.status} ${response.statusText}`)
      }

      const data = await response.json()
      console.log('Remove image response data:', data)
      
      if (data.success) {
        setUploadedImages((prev) => prev.filter((img) => img.id !== id))
        toast({
          title: "Success",
          description: "Image deleted successfully",
        })
      } else {
        throw new Error(data.error || 'Failed to delete image')
      }
    } catch (error) {
      console.error("Failed to delete image:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete image",
        variant: "destructive",
      })
    }
  }

  const clearAllImages = async () => {
    if (!currentChatId || uploadedImages.length === 0) return

    try {
      console.log('Clearing all images for chat:', currentChatId)
      
      const response = await fetch(`/api/chats/${currentChatId}/images`, { 
        method: "DELETE" 
      })

      console.log('Clear all images response status:', response.status)

      if (!response.ok) {
        const errorText = await response.text()
        console.error('Clear all images error response:', errorText)
        throw new Error(`Failed to clear images: ${response.status} ${response.statusText}`)
      }

      const data = await response.json()
      console.log('Clear all images response data:', data)
      
      if (data.success) {
        setUploadedImages([])
        toast({
          title: "Success",
          description: data.message || "All images cleared successfully",
        })
      } else {
        throw new Error(data.error || 'Failed to clear images')
      }
    } catch (error) {
      console.error("Failed to clear all images:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to clear images",
        variant: "destructive",
      })
    }
  }

  const downloadImage = async (image: ImageFile) => {
    try {
      console.log('Downloading image:', image.originalName)
      
      const response = await fetch(image.url)
      if (!response.ok) throw new Error('Failed to download image')
      
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = image.originalName
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
      
      console.log('Image download completed')
    } catch (error) {
      console.error("Failed to download image:", error)
      toast({
        title: "Error",
        description: "Failed to download image",
        variant: "destructive",
      })
    }
  }

  const viewImage = (image: ImageFile) => {
    console.log('Opening image in new tab:', image.originalName)
    window.open(image.url, '_blank')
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
    if (!currentChatId) {
      console.warn('Upload clicked but no current chat ID')
      toast({
        title: "No Chat Selected",
        description: "Please select a chat first to upload images.",
        variant: "destructive",
      })
      return
    }
    
    if (isUploading) {
      console.warn('Upload clicked but already uploading')
      return
    }

    console.log('Opening file picker for upload')
    
    const fileInput = document.createElement('input')
    fileInput.type = 'file'
    fileInput.multiple = true
    fileInput.accept = 'image/jpeg,image/jpg,image/png,image/gif,image/webp'
    fileInput.onchange = (e) => {
      const files = Array.from((e.target as HTMLInputElement).files || [])
      console.log('Files selected from picker:', files.map(f => f.name))
      if (files.length > 0) {
        handleDrop(files)
      }
    }
    fileInput.click()
  }

  const filteredImages = uploadedImages.filter((img) => 
    img && img.originalName && img.originalName.toLowerCase().includes(searchQuery.toLowerCase())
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
            disabled={isLoadingImages}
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
            (isUploading || !currentChatId) && "opacity-50 cursor-not-allowed",
          )}
          onClick={handleUploadClick}
        >
          <div className="w-10 h-10 bg-muted rounded-full flex items-center justify-center mx-auto mb-2">
            {isUploading ? (
              <Loader2 className="h-5 w-5 text-muted-foreground animate-spin" />
            ) : (
              <Upload className="h-5 w-5 text-muted-foreground" />
            )}
          </div>
          <p className="text-sm font-medium mb-1">
            {isUploading ? "Uploading..." : currentChatId ? "Upload Images" : "Select a chat first"}
          </p>
          <p className="text-xs text-muted-foreground">
            {currentChatId ? "Drag & drop or click to browse" : "Images are linked to specific chats"}
          </p>
          {isUploading && (
            <p className="text-xs text-muted-foreground mt-1">Please wait...</p>
          )}
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="px-4 mb-4">
          <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20">
            <AlertCircle className="h-4 w-4 text-destructive flex-shrink-0" />
            <p className="text-sm text-destructive flex-1">{error}</p>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setError(null)}
              className="ml-auto h-6 w-6 p-0 flex-shrink-0"
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        </div>
      )}

      {/* Images List */}
      <ScrollArea className="flex-1 px-4">
        {isLoadingImages ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            <span className="ml-2 text-sm text-muted-foreground">Loading images...</span>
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
            {searchQuery && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSearchQuery("")}
                className="mt-2"
              >
                Clear search
              </Button>
            )}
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
                    src={image.url}
                    alt={image.originalName}
                    className="w-full h-full object-contain cursor-pointer hover:scale-105 transition-transform duration-200"
                    onClick={() => viewImage(image)}
                    onError={(e) => {
                      const target = e.target as HTMLImageElement
                      console.error('Image load error for:', image.originalName, image.url)
                      target.src = "/placeholder.svg"
                    }}
                    onLoad={() => {
                      console.log('Image loaded successfully:', image.originalName)
                    }}
                  />
                </div>

                {/* Image Info */}
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate" title={image.originalName}>
                        {image.originalName}
                      </p>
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
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-7 px-2 flex-1 text-xs"
                      onClick={() => viewImage(image)}
                    >
                      <Eye className="h-3 w-3 mr-1" />
                      View
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-7 px-2 flex-1 text-xs"
                      onClick={() => downloadImage(image)}
                    >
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
            disabled={isUploading}
          >
            Clear All Images ({uploadedImages.length})
          </Button>
        </div>
      )}
    </div>
  )
}