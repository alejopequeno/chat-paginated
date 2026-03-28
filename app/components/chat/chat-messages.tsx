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
  const wasLoadingRef = useRef(false)

  const items = groupMessages(state.messages)

  // Scroll compensation: after older messages are prepended, restore position
  useLayoutEffect(() => {
    const container = meta.containerRef.current
    if (!container) return

    // If we just finished loading (wasLoading=true, now isLoading=false),
    // compensate the scroll position for the new content height
    if (wasLoadingRef.current && !state.isLoadingOlder) {
      const newScrollHeight = container.scrollHeight
      const delta = newScrollHeight - prevScrollHeightRef.current
      if (delta > 0) {
        // In column-reverse, scrollTop is negative (or 0 at bottom).
        // Adding content at the top increases scrollHeight.
        // We need to adjust scrollTop by the delta to stay in place.
        container.scrollTop = container.scrollTop - delta
      }
    }

    wasLoadingRef.current = state.isLoadingOlder

    // Save scroll height before the next load
    if (state.isLoadingOlder) {
      prevScrollHeightRef.current = container.scrollHeight
    }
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
          // Save scroll height right before triggering load
          const container = meta.containerRef.current
          if (container) {
            prevScrollHeightRef.current = container.scrollHeight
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
