"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  Search,
  History,
  Clock,
  MoreHorizontal,
  Loader2,
  Edit2,
  Trash2,
  Check,
  X,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { cn } from "@/lib/utils"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { toast } from "sonner"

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

interface ChatsComponentProps {
  currentChatId: string | null
}

const CHATS_PER_PAGE = 5

export function ChatsComponent({ currentChatId }: ChatsComponentProps) {
  const router = useRouter()
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const scrollViewportRef = useRef<HTMLDivElement>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [conversations, setConversations] = useState<Chat[]>([])
  const [isLoadingChats, setIsLoadingChats] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [hasMoreChats, setHasMoreChats] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)
  const [editingChatId, setEditingChatId] = useState<string | null>(null)
  const [editingTitle, setEditingTitle] = useState("")
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [chatToDelete, setChatToDelete] = useState<Chat | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isUpdating, setIsUpdating] = useState(false)

  // Load user's chats with pagination
  const loadChats = async (page: number = 1, reset: boolean = false) => {
    try {
      if (page === 1) {
        setIsLoadingChats(true)
      } else {
        setIsLoadingMore(true)
      }

      const params = new URLSearchParams({
        page: page.toString(),
        limit: CHATS_PER_PAGE.toString(),
        ...(searchQuery && { search: searchQuery })
      })

      const response = await fetch(`/api/chats?${params}`)
      const data = await response.json()

      if (data.success) {
        const newChats = data.chats || []
        
        if (reset || page === 1) {
          setConversations(newChats)
        } else {
          setConversations(prev => [...prev, ...newChats])
        }

        // Check if there are more chats to load
        setHasMoreChats(newChats.length === CHATS_PER_PAGE)
        setCurrentPage(page)
      } else {
        toast.error(data.error || "Failed to load conversations")
      }
    } catch (error) {
      console.error("Failed to load chats:", error)
      toast.error("Failed to load conversations")
    } finally {
      setIsLoadingChats(false)
      setIsLoadingMore(false)
    }
  }

  // Initial load
  useEffect(() => {
    loadChats(1, true)
  }, [])

  // Handle search with debouncing
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchQuery !== "") {
        setCurrentPage(1)
        loadChats(1, true)
      } else if (searchQuery === "" && conversations.length === 0) {
        loadChats(1, true)
      }
    }, 300)

    return () => clearTimeout(timeoutId)
  }, [searchQuery])

  // Infinite scroll handler
  const handleScroll = useCallback(() => {
    const viewport = scrollViewportRef.current
    if (!viewport) return

    const { scrollTop, scrollHeight, clientHeight } = viewport
    const isNearBottom = scrollHeight - scrollTop <= clientHeight + 50
    
    console.log('Scroll event:', {
      scrollTop,
      scrollHeight,
      clientHeight,
      isNearBottom,
      isLoadingMore,
      isLoadingChats,
      hasMoreChats,
      currentPage
    })
    
    if (
      isNearBottom &&
      !isLoadingMore &&
      !isLoadingChats &&
      hasMoreChats &&
      !searchQuery // Don't paginate during search
    ) {
      console.log('Loading next page:', currentPage + 1)
      const nextPage = currentPage + 1
      loadChats(nextPage, false)
    }
  }, [currentPage, isLoadingMore, isLoadingChats, hasMoreChats, searchQuery])

  // Set up scroll listener
  useEffect(() => {
    const viewport = scrollViewportRef.current
    if (!viewport) return

    viewport.addEventListener('scroll', handleScroll)
    return () => viewport.removeEventListener('scroll', handleScroll)
  }, [handleScroll])

  const handleEditStart = (chat: Chat, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setEditingChatId(chat.id)
    setEditingTitle(chat.title)
  }

  const handleEditSave = async (chatId: string, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
    if (!editingTitle.trim()) {
      toast.error("Title cannot be empty")
      return
    }

    try {
      setIsUpdating(true)
      const response = await fetch(`/api/chats/${chatId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ title: editingTitle.trim() }),
      })

      const data = await response.json()

      if (data.success) {
        setConversations(prev => 
          prev.map(chat => 
            chat.id === chatId 
              ? { ...chat, title: editingTitle.trim() }
              : chat
          )
        )
        setEditingChatId(null)
        setEditingTitle("")
        toast.success("Chat title updated")
      } else {
        toast.error(data.error || "Failed to update chat title")
      }
    } catch (error) {
      console.error("Failed to update chat:", error)
      toast.error("Failed to update chat title")
    } finally {
      setIsUpdating(false)
    }
  }

  const handleEditCancel = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setEditingChatId(null)
    setEditingTitle("")
  }

  const handleDeleteStart = (chat: Chat, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setChatToDelete(chat)
    setDeleteDialogOpen(true)
  }

  const handleDeleteConfirm = async () => {
    if (!chatToDelete) return

    try {
      setIsDeleting(true)
      const response = await fetch(`/api/chats/${chatToDelete.id}`, {
        method: "DELETE",
      })

      const data = await response.json()

      if (data.success) {
        setConversations(prev => prev.filter(chat => chat.id !== chatToDelete.id))
        
        // If we're deleting the current chat, redirect to home
        if (currentChatId === chatToDelete.id) {
          router.push("/")
        }
        
        toast.success("Chat deleted successfully")
      } else {
        toast.error(data.error || "Failed to delete chat")
      }
    } catch (error) {
      console.error("Failed to delete chat:", error)
      toast.error("Failed to delete chat")
    } finally {
      setIsDeleting(false)
      setDeleteDialogOpen(false)
      setChatToDelete(null)
    }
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

  const getConversationPreview = (chat: Chat) => {
    if (chat.lastMessage) {
      const content = chat.lastMessage.content
      return content.length > 100 ? content.substring(0, 100) + "..." : content
    }
    return "No messages yet"
  }

  const getConversationType = (chat: Chat) => {
    if (chat.hasTemplate) return "Template"
    if (chat.messageCount > 0) return "Active"
    return "New"
  }

  // For search results, we show filtered conversations
  // For normal browsing, we show all loaded conversations
  const displayedConversations = searchQuery 
    ? conversations.filter(
        (conv) =>
          conv.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          getConversationType(conv).toLowerCase().includes(searchQuery.toLowerCase())
      )
    : conversations

  return (
    <>
      <div className="h-full flex flex-col">
        {/* Search */}
        <div className="px-4 mt-2 mb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9 bg-muted/50 border-0 focus-visible:ring-1"
            />
          </div>
        </div>

        {/* Conversations List */}
        <div className="flex-1 relative">
          <div 
            ref={scrollViewportRef}
            className="absolute inset-0 overflow-y-auto px-4"
            style={{ scrollbarWidth: 'thin' }}
          >
            {isLoadingChats ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : displayedConversations.length === 0 ? (
              <div className="text-center py-8 px-2">
                <div className="w-16 h-16 bg-muted/50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <History className="h-8 w-8 text-muted-foreground/50" />
                </div>
                <p className="text-sm font-medium mb-1 break-words">
                  {searchQuery ? "No matching conversations" : "No conversations yet"}
                </p>
                <p className="text-xs text-muted-foreground break-words">
                  {searchQuery ? "Try a different search term" : "Create your first email template"}
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-2 pb-4 w-full">
                {displayedConversations.map((conv) => (
                  <div key={conv.id} className="block w-full">
                    <div
                      className={cn(
                        "group p-3 rounded-lg border border-border/40 bg-card/50 hover:bg-card hover:border-border/60 cursor-pointer transition-all duration-200 w-full max-w-full overflow-hidden",
                        currentChatId === conv.id && "bg-primary/10 border-primary/30",
                      )}
                    >
                      {/* Header with title and actions */}
                      <div className="flex items-start gap-2 mb-2 w-full min-w-0">
                        {editingChatId === conv.id ? (
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            <Input
                              value={editingTitle}
                              onChange={(e) => setEditingTitle(e.target.value)}
                              className="h-7 text-sm flex-1 min-w-0"
                              autoFocus
                              onKeyDown={(e) => {
                                e.stopPropagation()
                                if (e.key === "Enter") {
                                  handleEditSave(conv.id, e as any)
                                } else if (e.key === "Escape") {
                                  handleEditCancel(e as any)
                                }
                              }}
                              onClick={(e) => e.stopPropagation()}
                            />
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0 flex-shrink-0"
                              onClick={(e) => handleEditSave(conv.id, e)}
                              disabled={isUpdating}
                            >
                              {isUpdating ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Check className="h-3 w-3" />
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0 flex-shrink-0"
                              onClick={handleEditCancel}
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        ) : (
                          <>
                            <Link href={`/chat/${conv.id}`} className="flex-1 min-w-0">
                              <h3 className="font-medium text-sm flex-1 min-w-0 break-words hyphens-auto leading-tight">
                                {conv.title}
                              </h3>
                            </Link>
                            <div className="flex items-center gap-1 flex-shrink-0 ml-auto">
                              <Badge variant="outline" className="text-xs px-1.5 py-0.5 whitespace-nowrap text-[10px] leading-none">
                                {getConversationType(conv)}
                              </Badge>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-5 w-5 p-0 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                                    onClick={(e) => e.preventDefault()}
                                  >
                                    <MoreHorizontal className="h-3 w-3" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-40">
                                  <DropdownMenuItem onClick={(e) => handleEditStart(conv, e)}>
                                    <Edit2 className="h-4 w-4 mr-2" />
                                    Edit title
                                  </DropdownMenuItem>
                                  <DropdownMenuItem 
                                    onClick={(e) => handleDeleteStart(conv, e)}
                                    className="text-destructive focus:text-destructive"
                                  >
                                    <Trash2 className="h-4 w-4 mr-2" />
                                    Delete chat
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </>
                        )}
                      </div>
                      
                      {/* Preview text */}
                      {editingChatId !== conv.id && (
                        <Link href={`/chat/${conv.id}`} className="block">
                          <div className="mb-2 w-full overflow-hidden">
                            <p className="text-xs text-muted-foreground break-words overflow-hidden leading-relaxed">
                              <span className="line-clamp-2 display-block">
                                {getConversationPreview(conv)}
                              </span>
                            </p>
                          </div>
                          
                          {/* Footer with timestamp and stats */}
                          <div className="flex items-center justify-between w-full min-w-0 gap-2">
                            <div className="flex items-center gap-1 text-xs text-muted-foreground flex-1 min-w-0">
                              <Clock className="h-3 w-3 flex-shrink-0" />
                              <span className="truncate text-[10px]">
                                {formatTimeAgo(conv.updatedAt)}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground flex-shrink-0">
                              {conv.messageCount > 0 && (
                                <span className="whitespace-nowrap text-[10px]">
                                  {conv.messageCount}m
                                </span>
                              )}
                              {conv.imageCount > 0 && (
                                <span className="whitespace-nowrap text-[10px]">
                                  {conv.imageCount}i
                                </span>
                              )}
                            </div>
                          </div>
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
                
                {/* Loading more indicator */}
                {isLoadingMore && (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                    <span className="ml-2 text-sm text-muted-foreground">Loading more...</span>
                  </div>
                )}
                
                {/* End of results indicator */}
                {!hasMoreChats && conversations.length > 0 && !searchQuery && (
                  <div className="text-center py-4">
                    <p className="text-xs text-muted-foreground">
                      You've reached the end of your conversations
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Chat</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{chatToDelete?.title}"? This action cannot be undone and will permanently delete all messages and images in this conversation.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete Chat"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}