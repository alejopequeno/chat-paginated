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

  // Scroll position tracking
  const savedScrollTopRef = useRef<number | null>(null)
  const savedScrollHeightRef = useRef<number>(0)
  const rafIdRef = useRef<number>(0)
  const isTrackingRef = useRef(false)
  const hasLoadedFirstPageRef = useRef(false)

  const items = groupMessages(state.messages)

  // Continuously track scroll position while loading
  const startTracking = useCallback(() => {
    if (isTrackingRef.current) return
    isTrackingRef.current = true

    const track = () => {
      const container = meta.containerRef.current
      if (container && isTrackingRef.current) {
        savedScrollTopRef.current = container.scrollTop
        rafIdRef.current = requestAnimationFrame(track)
      }
    }

    // Save initial scroll height before new content arrives
    const container = meta.containerRef.current
    if (container) {
      savedScrollHeightRef.current = container.scrollHeight
      savedScrollTopRef.current = container.scrollTop
    }

    rafIdRef.current = requestAnimationFrame(track)
  }, [meta])

  const stopTracking = useCallback(() => {
    isTrackingRef.current = false
    cancelAnimationFrame(rafIdRef.current)
  }, [])

  // Start/stop tracking when loading state changes
  useEffect(() => {
    if (state.isLoadingOlder && hasLoadedFirstPageRef.current) {
      startTracking()
    }
    return () => stopTracking()
  }, [state.isLoadingOlder, startTracking, stopTracking])

  // After new messages render, restore scroll position
  useLayoutEffect(() => {
    if (!hasLoadedFirstPageRef.current) {
      // First page just loaded — let column-reverse handle positioning
      if (!state.isLoadingOlder && state.messages.length > 0) {
        hasLoadedFirstPageRef.current = true
      }
      return
    }

    if (
      !state.isLoadingOlder &&
      savedScrollTopRef.current !== null &&
      savedScrollHeightRef.current > 0
    ) {
      const container = meta.containerRef.current
      if (container) {
        const delta = container.scrollHeight - savedScrollHeightRef.current
        container.scrollTop = savedScrollTopRef.current - delta
      }

      // Reset
      stopTracking()
      savedScrollTopRef.current = null
      savedScrollHeightRef.current = 0
    }
  }, [state.isLoadingOlder, state.messages, meta, stopTracking])

  // IntersectionObserver for triggering load
  const connectObserver = useCallback(() => {
    observerRef.current?.disconnect()

    const container = meta.containerRef.current
    const sentinel = sentinelRef.current
    if (!container || !sentinel || !state.hasOlderMessages) return

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (state.isLoadingOlder) return
        if (entries[0].isIntersecting) {
          actions.loadOlder()
        }
      },
      { root: container, rootMargin: "200px" }
    )

    observerRef.current.observe(sentinel)
  }, [state.hasOlderMessages, state.isLoadingOlder, actions, meta])

  useEffect(() => {
    if (state.isLoadingOlder) {
      observerRef.current?.disconnect()
      return
    }

    // Delay reconnect so scroll compensation settles first
    const timer = setTimeout(connectObserver, 150)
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
