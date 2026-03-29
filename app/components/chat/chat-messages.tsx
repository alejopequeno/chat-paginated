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
  const skeletonRef = useRef<HTMLDivElement | null>(null)

  const distanceFromBottomRef = useRef<number | null>(null)
  const skeletonHeightRef = useRef<number>(0)
  const rafIdRef = useRef<number>(0)
  const isTrackingRef = useRef(false)
  const hasLoadedFirstPageRef = useRef(false)
  const wheelBlockerRef = useRef<((e: WheelEvent) => void) | null>(null)

  const items = groupMessages(state.messages)

  // Measure skeleton once it mounts
  useLayoutEffect(() => {
    if (state.isLoadingOlder && skeletonRef.current) {
      skeletonHeightRef.current = skeletonRef.current.offsetHeight
    }
  }, [state.isLoadingOlder])

  // Continuously track distance from bottom while loading
  const startTracking = useCallback(() => {
    if (isTrackingRef.current) return
    isTrackingRef.current = true

    const track = () => {
      const container = meta.containerRef.current
      if (container && isTrackingRef.current) {
        distanceFromBottomRef.current = -container.scrollTop
        rafIdRef.current = requestAnimationFrame(track)
      }
    }

    const container = meta.containerRef.current
    if (container) {
      distanceFromBottomRef.current = -container.scrollTop
    }

    rafIdRef.current = requestAnimationFrame(track)
  }, [meta])

  const stopTracking = useCallback(() => {
    isTrackingRef.current = false
    cancelAnimationFrame(rafIdRef.current)
  }, [])

  useEffect(() => {
    if (state.isLoadingOlder && hasLoadedFirstPageRef.current) {
      startTracking()
    }
    return () => stopTracking()
  }, [state.isLoadingOlder, startTracking, stopTracking])

  // After new messages render, restore scroll position
  useLayoutEffect(() => {
    const container = meta.containerRef.current

    if (!hasLoadedFirstPageRef.current) {
      if (!state.isLoadingOlder && state.messages.length > 0) {
        hasLoadedFirstPageRef.current = true
      }
      return
    }

    if (!state.isLoadingOlder && distanceFromBottomRef.current !== null) {
      if (container) {
        const target = -distanceFromBottomRef.current

        // overflow:hidden for 1 frame kills the big inertia burst
        // without being long enough to feel like a freeze
        container.style.overflow = "hidden"
        container.scrollTop = target

        requestAnimationFrame(() => {
          container.style.overflow = ""
          container.scrollTop = target
          // Let remaining inertia flow naturally — don't fight the user
        })
      }

      stopTracking()
      distanceFromBottomRef.current = null
      skeletonHeightRef.current = 0
    }
  }, [state.isLoadingOlder, state.messages, meta, stopTracking])

  // IntersectionObserver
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
      { root: container, rootMargin: "1500px" }
    )

    observerRef.current.observe(sentinel)
  }, [state.hasOlderMessages, state.isLoadingOlder, actions, meta])

  useEffect(() => {
    if (state.isLoadingOlder) {
      observerRef.current?.disconnect()
      return
    }

    const timer = setTimeout(connectObserver, 150)
    return () => {
      clearTimeout(timer)
      observerRef.current?.disconnect()
    }
  }, [state.isLoadingOlder, connectObserver])

  const isInitialLoad = state.isLoadingOlder && state.messages.length === 0

  return (
    <div
      ref={meta.containerRef}
      className={
        isInitialLoad
          ? "flex min-h-0 flex-1 items-center justify-center"
          : "flex min-h-0 flex-1 flex-col-reverse overflow-y-auto overscroll-contain px-4 pb-4 [overflow-anchor:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      }
    >
      {isInitialLoad ? (
        <ChatLoading />
      ) : (
        <div className="flex flex-col [overflow-anchor:none]">
          <div ref={sentinelRef} className="h-px" />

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
      )}
    </div>
  )
}
