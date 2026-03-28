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
  const isCompensatingRef = useRef(false)
  const pageCountRef = useRef(0)

  const items = groupMessages(state.messages)

  // Track page loads for distinguishing initial vs subsequent
  useEffect(() => {
    if (!state.isLoadingOlder) {
      pageCountRef.current += 1
    }
  }, [state.isLoadingOlder])

  // Scroll compensation after older messages are prepended
  useLayoutEffect(() => {
    const container = meta.containerRef.current
    if (!container) return

    // Only compensate after page 1 (not initial load)
    if (
      !state.isLoadingOlder &&
      prevScrollHeightRef.current > 0 &&
      pageCountRef.current > 1
    ) {
      const delta = container.scrollHeight - prevScrollHeightRef.current
      if (delta > 0) {
        isCompensatingRef.current = true
        container.scrollTop = container.scrollTop - delta
        prevScrollHeightRef.current = 0

        // Re-enable observer after browser paints the compensated position
        requestAnimationFrame(() => {
          isCompensatingRef.current = false
        })
      }
    }
  }, [state.messages, state.isLoadingOlder, meta])

  const connectObserver = useCallback(() => {
    if (observerRef.current) {
      observerRef.current.disconnect()
    }

    const container = meta.containerRef.current
    const sentinel = sentinelRef.current
    if (!container || !sentinel || !state.hasOlderMessages) return

    observerRef.current = new IntersectionObserver(
      (entries) => {
        // Don't trigger while loading or compensating scroll
        if (state.isLoadingOlder || isCompensatingRef.current) return
        if (!entries[0].isIntersecting) return

        const el = meta.containerRef.current
        if (el) {
          prevScrollHeightRef.current = el.scrollHeight
        }
        actions.loadOlder()
      },
      {
        root: container,
        rootMargin: "200px",
      }
    )

    observerRef.current.observe(sentinel)
  }, [state.hasOlderMessages, state.isLoadingOlder, actions, meta])

  // Reconnect observer only when not loading
  useEffect(() => {
    if (state.isLoadingOlder || isCompensatingRef.current) {
      // Disconnect while loading to prevent re-triggers
      observerRef.current?.disconnect()
      return
    }

    // Small delay to let scroll compensation settle before reconnecting
    const timer = setTimeout(connectObserver, 100)
    return () => {
      clearTimeout(timer)
      observerRef.current?.disconnect()
    }
  }, [state.isLoadingOlder, connectObserver])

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
