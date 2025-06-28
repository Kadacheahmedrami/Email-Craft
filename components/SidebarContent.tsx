"use client"

import Image from "next/image"
import { useState, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import {
  Plus,
  Mail,
  History,
  Settings,
  Moon,
  Sun,
  ImageIcon,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
} from "lucide-react"
import { useTheme } from "next-themes"
import { useRouter, usePathname } from "next/navigation"
import Link from "next/link"
import { signOut } from "next-auth/react"
import { ChatsComponent } from "./ChatsComponent"
import { ImagesComponent } from "./ImagesComponent"

interface SidebarContentProps {
  session: { user: { name?: string; email?: string } }
  conversation: any[]
  onNewChat: () => void
  images: any[]
  onImagesChange: (images: any[]) => void
  isOpen: boolean
  onToggle: () => void
  onDrop: (acceptedFiles: File[], currentChatId: string | null, setIsUploading: (loading: boolean) => void, setUploadedImages: any, setActiveView: any) => void
  isDragActive: boolean
}

export function SidebarContent({
  session,
  conversation,
  onNewChat,
  images: propsImages,
  onImagesChange,
  isOpen,
  onToggle,
  onDrop,
  isDragActive
}: SidebarContentProps) {
  const { theme, setTheme } = useTheme()
  const router = useRouter()
  const pathname = usePathname()
  
  // Extract chat ID from pathname
  const getCurrentChatId = (): string | null => {
    const pathSegments = pathname.split('/')
    // Check if we're on a chat route with an ID: /chat/[id]
    if (pathSegments.length >= 3 && pathSegments[1] === 'chat' && pathSegments[2]) {
      return pathSegments[2]
    }
    return null
  }

  const currentChatId = getCurrentChatId()
  const [activeView, setActiveView] = useState<"conversations" | "images">("conversations")

  const createNewChat = async () => {
    try {
      const response = await fetch("/api/chats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "New Template" }),
      })

      const data = await response.json()

      if (data.success) {
        router.push(`/chat/${data.chat.id}`)
        // Note: loadChats will be handled inside ChatsComponent
      }
    } catch (error) {
      console.error("Failed to create chat:", error)
    }
  }

  const handleLogout = async () => {
    try {
      await signOut({ callbackUrl: "/" })
    } catch (error) {
      console.error("Failed to logout:", error)
    }
  }

  const navigateToProfile = () => {
    router.push("/profile")
  }

  return (
    <>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border/40 min-h-[73px]">
        {isOpen ? (
          <>
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <Link href="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
                <div className="h-12 w-12 bg-gradient-to-br from-primary to-primary/80 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Image 
                               src="/email-craft-min.png" 
                               alt="EmailCraft Logo" 
                               width={40} 
                               height={40} 
                               className="h-12 w-12 rounded-xl " 
                               />
                </div>
                <div className="min-w-0 flex-1">
                  <h1 className="font-semibold text-lg tracking-tight truncate">EmailCraft</h1>
                  <p className="text-xs text-muted-foreground truncate">AI Email Designer</p>
                </div>
              </Link>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={onToggle}
                className="h-8 w-8 p-0 hover:bg-muted/50 flex-shrink-0"
              >
                <PanelLeftClose className="h-8 w-8" />
              </Button>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-2 w-full">
            <Button variant="ghost" size="sm" onClick={onToggle} className="h-8 w-8 p-0 hover:bg-muted/50">
              <PanelLeftOpen className="h-8 w-8" />
            </Button>
          </div>
        )}
      </div>

      {/* Content when open */}
      {isOpen && (
        <>
          {/* New Chat Button */}
          <div className="p-4">
            <Button
              onClick={createNewChat}
              className="w-full justify-start gap-3 h-11 bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm"
            >
              <Plus className="h-4 w-4" />
              New Template
            </Button>
          </div>

          {/* Navigation Tabs */}
          <div className="px-4 mb-4">
            <div className="flex bg-muted/50 rounded-lg p-1">
              <Button
                variant={activeView === "conversations" ? "default" : "ghost"}
                size="sm"
                onClick={() => setActiveView("conversations")}
                className="flex-1 h-8 text-xs font-medium"
              >
                <History className="h-3 w-3 mr-2" />
                Chats
              </Button>
              <Button
                variant={activeView === "images" ? "default" : "ghost"}
                size="sm"
                onClick={() => setActiveView("images")}
                className="flex-1 h-8 text-xs font-medium relative"
              >
                <ImageIcon className="h-3 w-3 mr-2" />
                Images
                {propsImages.length > 0 && (
                  <Badge variant="secondary" className="ml-1 h-4 px-1 text-xs">
                    {propsImages.length}
                  </Badge>
                )}
              </Button>
            </div>
          </div>

          {/* Content Area */}
          <div className="flex-1 min-h-0 overflow-hidden">
            {activeView === "conversations" ? (
              <ChatsComponent currentChatId={currentChatId} />
            ) : (
              <ImagesComponent 
                currentChatId={currentChatId}
                onDrop={onDrop}
                isDragActive={isDragActive}
              />
            )}
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-border/40">
            <div className="flex items-center justify-between mb-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                className="h-8 px-2 text-xs"
              >
                {theme === "dark" ? <Sun className="h-4 w-4 mr-2" /> : <Moon className="h-4 w-4 mr-2" />}
                {theme === "dark" ? "Light" : "Dark"}
              </Button>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={navigateToProfile}
                className="h-8 px-2 text-xs"
              >
                <Settings className="h-4 w-4 mr-2" />
                Profile
              </Button>
            </div>
            
            {/* User Info and Logout */}
            <div className="space-y-2">
              {session?.user && (
                <div className="text-xs text-muted-foreground text-center truncate px-2">
                  {session.user.email || session.user.name}
                </div>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                className="w-full h-8 text-xs text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 hover:border-red-300"
              >
                <LogOut className="h-3 w-3 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </>
      )}

      {/* Collapsed State */}
      {!isOpen && (
        <div className="flex-1 flex flex-col items-center py-4 space-y-3">
          <Separator className="w-6" />

          <Button variant="ghost" size="sm" onClick={createNewChat} className="w-10 h-10 p-0 rounded-lg">
            <Plus className="h-5 w-5" />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            className="w-10 h-10 p-0 rounded-lg"
            onClick={() => setActiveView("conversations")}
          >
            <History className="h-5 w-5" />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            className="w-10 h-10 p-0 rounded-lg relative"
            onClick={() => setActiveView("images")}
          >
            <ImageIcon className="h-5 w-5" />
            {propsImages.length > 0 && (
              <Badge variant="secondary" className="absolute -top-1 -right-1 h-5 w-5 p-0 text-xs">
                {propsImages.length}
              </Badge>
            )}
          </Button>

          <div className="flex-1" />

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="w-10 h-10 p-0 rounded-lg"
          >
            {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </Button>

          <Button 
            variant="ghost" 
            size="sm" 
            onClick={navigateToProfile}
            className="w-10 h-10 p-0 rounded-lg"
          >
            <Settings className="h-5 w-5" />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="w-10 h-10 p-0 rounded-lg text-red-600 hover:bg-red-50 hover:text-red-700"
          >
            <LogOut className="h-5 w-5" />
          </Button>
        </div>
      )}
    </>
  )
}