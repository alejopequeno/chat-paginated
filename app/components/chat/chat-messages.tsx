"use client"

import { useEffect, useRef, useCallback } from "react"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useChatContext } from "@/app/hooks/use-chat-context"
import { groupMessages } from "@/app/lib/group-messages"
import { ChatLoading } from "./chat-loading"
import { ChatBubble } from "./chat-bubble"
import { ChatDateSeparator } from "./chat-date-separator"

export function ChatMessages() {
  const { state, actions, meta } = useChatContext()
  const sentinelRef = useRef<HTMLDivElement | null>(null)
  const observerRef = useRef<IntersectionObserver | null>(null)

  const items = groupMessages(state.messages)

  // Set up IntersectionObserver for infinite scroll
  const setupObserver = useCallback(() => {
    if (observerRef.current) {
      observerRef.current.disconnect()
    }

    if (!state.hasOlderMessages || state.isLoadingOlder) return

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          actions.loadOlder()
        }
      },
      {
        root: meta.containerRef.current,
        rootMargin: "200px",
      }
    )

    if (sentinelRef.current) {
      observerRef.current.observe(sentinelRef.current)
    }
  }, [state.hasOlderMessages, state.isLoadingOlder, actions, meta])

  useEffect(() => {
    setupObserver()
    return () => observerRef.current?.disconnect()
  }, [setupObserver])

  return (
    <ScrollArea className="flex-1" viewportRef={meta.containerRef}>
      <div className="flex flex-col-reverse px-4 pb-4">
        <div className="flex flex-col">
          {/* Sentinel for loading older messages */}
          <div ref={sentinelRef} className="h-px" />

          {state.isLoadingOlder && <ChatLoading />}

          {items.map((item, index) =>
            item.type === "separator" ? (
              <ChatDateSeparator key={`sep-${index}`} label={item.label} />
            ) : (
              <ChatBubble
                key={item.message.id}
                message={item.message}
                position={item.position}
              />
            )
          )}
        </div>
      </div>
    </ScrollArea>
  )
}
