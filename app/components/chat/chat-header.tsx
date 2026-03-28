"use client"

import { useChatContext } from "@/app/hooks/use-chat-context"

export function ChatHeader() {
  const { state } = useChatContext()

  return (
    <div className="flex shrink-0 items-center justify-between border-b px-5 py-3.5">
      <div className="flex items-center gap-2">
        <div className="h-2.5 w-2.5 rounded-full bg-green-500" />
        <span className="text-[15px] font-semibold">Chat Room</span>
      </div>
      <span className="text-xs text-muted-foreground">
        {state.messages.length} messages
      </span>
    </div>
  )
}
