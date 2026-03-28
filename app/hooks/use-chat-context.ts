"use client"

import { use } from "react"
import { ChatContext, type ChatContextValue } from "@/app/components/chat/chat-context"

export function useChatContext(): ChatContextValue {
  const context = use(ChatContext)
  if (!context) {
    throw new Error("useChatContext must be used within a ChatProvider")
  }
  return context
}
