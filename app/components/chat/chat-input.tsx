"use client"

import { useState, type KeyboardEvent } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { useChatContext } from "@/app/hooks/use-chat-context"

export function ChatInput() {
  const [text, setText] = useState("")
  const { actions, meta } = useChatContext()

  function handleSend() {
    const trimmed = text.trim()
    if (!trimmed) return

    actions.sendMessage(trimmed)
    setText("")

    // Auto-scroll to bottom (in column-reverse, top = bottom)
    requestAnimationFrame(() => {
      const container = meta.containerRef.current
      if (container) {
        const viewport = container.querySelector("[data-radix-scroll-area-viewport]")
        viewport?.scrollTo({ top: viewport.scrollHeight, behavior: "smooth" })
      }
    })
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="flex shrink-0 items-center gap-2 border-t px-4 py-2.5">
      <Input
        className="rounded-full"
        placeholder="Type a message..."
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
      />
      <Button
        size="icon"
        className="h-9 w-9 shrink-0 rounded-full"
        onClick={handleSend}
        disabled={!text.trim()}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line x1="22" y1="2" x2="11" y2="13" />
          <polygon points="22 2 15 22 11 13 2 9 22 2" />
        </svg>
      </Button>
    </div>
  )
}
