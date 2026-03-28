"use client"

import { useChatContext } from "@/app/hooks/use-chat-context"

export function MessageCount() {
  const { state } = useChatContext()

  return (
    <span className="text-xs text-muted-foreground">
      {state.messages.length} messages
    </span>
  )
}
