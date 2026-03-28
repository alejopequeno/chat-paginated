"use client"

import { useEffect, useLayoutEffect, useRef, useCallback } from "react"
import { useChatContext } from "@/app/hooks/use-chat-context"
import { groupMessages } from "@/app/lib/group-messages"
import { ChatLoading } from "./chat-loading"
import { ChatBubble } from "./chat-bubble"
import { ChatDateSeparator } from "./chat-date-separator"

export function ChatMessages() {
  const { state, actions, meta } = useChatContext()
  const sentinelRef = useRef<HTMLDivElement | null>(null)
  const observerRef = useRef<IntersectionObserver | null>(null)
  const prevScrollHeightRef = useRef<number>(0)
  const isLoadingOlderRef = useRef(false)
  const hasInitializedRef = useRef(false)

  const items = groupMessages(state.messages)

  // Track when loadOlder is triggered (not initial load)
  useLayoutEffect(() => {
    const container = meta.containerRef.current
    if (!container) return

    // Skip compensation on initial load — we want column-reverse to
    // naturally position scroll at the bottom
    if (!hasInitializedRef.current) {
      if (!state.isLoadingOlder && state.messages.length > 0) {
        hasInitializedRef.current = true
      }
      return
    }

    // Compensate scroll after older messages finish loading
    if (isLoadingOlderRef.current && !state.isLoadingOlder) {
      const newScrollHeight = container.scrollHeight
      const delta = newScrollHeight - prevScrollHeightRef.current
      if (delta > 0) {
        container.scrollTop = container.scrollTop - delta
      }
    }

    isLoadingOlderRef.current = state.isLoadingOlder
  }, [state.isLoadingOlder, state.messages, meta])

  // Set up IntersectionObserver for infinite scroll
  const setupObserver = useCallback(() => {
    if (observerRef.current) {
      observerRef.current.disconnect()
    }

    if (!state.hasOlderMessages || state.isLoadingOlder) return

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          const container = meta.containerRef.current
          if (container) {
            prevScrollHeightRef.current = container.scrollHeight
            isLoadingOlderRef.current = true
          }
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
    <div
      ref={meta.containerRef}
      className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto px-4 pb-4"
    >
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
  )
}
