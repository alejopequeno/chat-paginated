"use client"

import { useState, useCallback, useRef, useEffect } from "react"
import type { Message, MessagesResponse } from "@/app/lib/types"
import { ChatContext } from "./chat-context"

interface ChatProviderProps {
  currentUserId: string
  children: React.ReactNode
}

export function ChatProvider({ currentUserId, children }: ChatProviderProps) {
  const [serverMessages, setServerMessages] = useState<Message[]>([])
  const [localMessages, setLocalMessages] = useState<Message[]>([])
  const [isLoadingOlder, setIsLoadingOlder] = useState(false)
  const [hasOlderMessages, setHasOlderMessages] = useState(true)
  const cursorRef = useRef<string | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const hasFetchedRef = useRef(false)

  const fetchMessages = useCallback(async (cursor: string | null) => {
    const url = cursor
      ? `/api/messages?cursor=${cursor}&limit=30`
      : "/api/messages?limit=30"

    const res = await fetch(url)
    const data: MessagesResponse = await res.json()
    return data
  }, [])

  // Initial fetch
  useEffect(() => {
    if (hasFetchedRef.current) return
    hasFetchedRef.current = true

    async function init() {
      setIsLoadingOlder(true)
      const data = await fetchMessages(null)
      setServerMessages(data.messages)
      cursorRef.current = data.nextCursor
      setHasOlderMessages(data.nextCursor !== null)
      setIsLoadingOlder(false)
    }

    init()
  }, [fetchMessages])

  const loadOlder = useCallback(async () => {
    if (isLoadingOlder || !hasOlderMessages) return

    setIsLoadingOlder(true)
    const data = await fetchMessages(cursorRef.current)
    setServerMessages((prev) => [...prev, ...data.messages])
    cursorRef.current = data.nextCursor
    setHasOlderMessages(data.nextCursor !== null)
    setIsLoadingOlder(false)
  }, [isLoadingOlder, hasOlderMessages, fetchMessages])

  const sendMessage = useCallback(
    (text: string) => {
      const newMessage: Message = {
        id: `local-${Date.now()}`,
        userId: currentUserId,
        userName: "Vos",
        avatarUrl: "https://i.pravatar.cc/150?u=user-1",
        text,
        timestamp: new Date().toISOString(),
      }
      setLocalMessages((prev) => [...prev, newMessage])
    },
    [currentUserId]
  )

  const allMessages = [...serverMessages, ...localMessages].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  )

  return (
    <ChatContext value={{
      state: {
        messages: allMessages,
        isLoadingOlder,
        hasOlderMessages,
      },
      actions: { loadOlder, sendMessage },
      meta: { currentUserId, containerRef },
    }}>
      {children}
    </ChatContext>
  )
}
