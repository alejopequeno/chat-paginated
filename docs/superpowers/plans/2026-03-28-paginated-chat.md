# Paginated Chat Component — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a paginated chat component with WhatsApp-style message grouping, cursor-based pagination, and reverse infinite scroll using compound component architecture.

**Architecture:** Compound component (Chat.Frame, Chat.Messages, Chat.Bubble, etc.) with a context-based Provider that isolates state management from UI. API route serves 200 seeded messages with cursor pagination. Message grouping and date separators are computed as pure functions on the frontend.

**Tech Stack:** Next.js 16, React 19, Tailwind CSS 4, shadcn/ui, TypeScript (strict, no `any`)

---

### Task 0: Initialize shadcn/ui

**Files:**
- Create: `components.json`
- Create: `lib/utils.ts`
- Modify: `app/globals.css`
- Modify: `package.json` (new deps: `tailwind-merge`, `clsx`)

- [ ] **Step 1: Initialize shadcn**

Run: `npx shadcn@latest init`

Select defaults (New York style, neutral color). This creates `components.json`, `lib/utils.ts`, and updates `globals.css` with theming CSS variables.

- [ ] **Step 2: Add required components**

Run: `npx shadcn@latest add card scroll-area input button skeleton`

This creates files in `components/ui/`.

- [ ] **Step 3: Verify setup**

Run: `pnpm dev`

Expected: dev server starts with no errors.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: initialize shadcn/ui with card, scroll-area, input, button, skeleton"
```

---

### Task 1: Types and Seed Data

**Files:**
- Create: `app/lib/types.ts`
- Create: `app/lib/seed-messages.ts`

- [ ] **Step 1: Create shared types**

```ts
// app/lib/types.ts

export interface Message {
  id: string
  userId: string
  userName: string
  text: string
  timestamp: string // ISO 8601
}

export interface MessagesResponse {
  messages: Message[]
  nextCursor: string | null
}

export type BubblePosition = "single" | "first" | "middle" | "last"

export type ChatRenderItem =
  | { type: "message"; message: Message; position: BubblePosition }
  | { type: "separator"; label: string }
```

- [ ] **Step 2: Create seed data generator**

```ts
// app/lib/seed-messages.ts

import type { Message } from "./types"

const USERS = [
  { id: "user-1", name: "Vos" },
  { id: "user-2", name: "Eliseo" },
  { id: "user-3", name: "Jayne" },
  { id: "user-4", name: "Nikita" },
  { id: "user-5", name: "Lew" },
]

const TEXTS = [
  "Che, cómo va todo?",
  "Bien bien, acá laburando",
  "Alguien vio el PR que mandé?",
  "Sí, lo estoy revisando ahora",
  "Tiene buena pinta, solo un par de comments",
  "Dale, los miro en un rato",
  "Alguno tiene el link del Figma?",
  "Sí, te lo paso por acá",
  "Gracias!",
  "De nada",
  "Ojo que el build está roto en main",
  "Ah sí? Qué error tira?",
  "Un type error en el componente de auth",
  "Lo fixeo yo, dame 5 min",
  "Genial, gracias",
  "Listo, ya pusheé el fix",
  "Tremendo, gracias crack",
  "Alguno quiere hacer pair programming?",
  "Yo puedo en un rato",
  "Dale, te mando el meet",
  "Arrancamos con el sprint nuevo mañana",
  "Qué tasks tenemos?",
  "Te paso el board de Linear",
  "Perfecto",
  "Alguien probó la nueva lib de animaciones?",
  "Sí, framer motion v11 está muy buena",
  "La estoy usando en el proyecto de la landing",
  "Queda tremendo el scroll parallax",
  "Buenísimo, después lo miro",
  "El deploy de staging está andando?",
  "Sí, lo acabo de verificar",
  "Joya",
  "Me voy a almorzar, vuelvo en 1h",
  "Buen provecho!",
  "Gracias che",
  "Alguno tiene experiencia con WebSockets?",
  "Yo usé Socket.io en un proyecto anterior",
  "Y qué onda? Escala bien?",
  "Con Redis pub/sub sí, sin eso se complica",
  "Buena data, gracias",
]

function seededRandom(seed: number): () => number {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) & 0xffffffff
    return (state >>> 0) / 0xffffffff
  }
}

function generateMessages(): Message[] {
  const random = seededRandom(42)
  const messages: Message[] = []
  const now = new Date("2026-03-28T12:00:00Z")
  let currentTime = new Date(now.getTime() - 200 * 5 * 60 * 1000) // ~16 hours back

  for (let i = 0; i < 200; i++) {
    // ~30% chance of being user-1
    const isOwnMessage = random() < 0.3
    const user = isOwnMessage
      ? USERS[0]
      : USERS[1 + Math.floor(random() * (USERS.length - 1))]

    // Random interval: 1-15 min between messages
    const intervalMs = (1 + Math.floor(random() * 14)) * 60 * 1000
    currentTime = new Date(currentTime.getTime() + intervalMs)

    messages.push({
      id: `msg-${String(i + 1).padStart(3, "0")}`,
      userId: user.id,
      userName: user.name,
      text: TEXTS[Math.floor(random() * TEXTS.length)],
      timestamp: currentTime.toISOString(),
    })
  }

  return messages
}

export const SEED_MESSAGES = generateMessages()
```

- [ ] **Step 3: Commit**

```bash
git add app/lib/types.ts app/lib/seed-messages.ts
git commit -m "feat: add message types and seed data generator"
```

---

### Task 2: API Route

**Files:**
- Create: `app/api/messages/route.ts`

- [ ] **Step 1: Implement the cursor-based API route**

```ts
// app/api/messages/route.ts

import type { NextRequest } from "next/server"
import { SEED_MESSAGES } from "@/app/lib/seed-messages"
import type { MessagesResponse } from "@/app/lib/types"

const PAGE_SIZE = 20

// Messages sorted newest first
const sortedMessages = [...SEED_MESSAGES].sort(
  (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
)

export async function GET(request: NextRequest): Promise<Response> {
  const searchParams = request.nextUrl.searchParams
  const cursor = searchParams.get("cursor")
  const limit = Math.min(
    parseInt(searchParams.get("limit") ?? String(PAGE_SIZE), 10),
    50
  )

  // Simulate network latency
  await new Promise((resolve) => setTimeout(resolve, 300))

  let startIndex = 0

  if (cursor) {
    const cursorIndex = sortedMessages.findIndex((m) => m.id === cursor)
    if (cursorIndex === -1) {
      return Response.json(
        { error: "Invalid cursor" },
        { status: 400 }
      )
    }
    startIndex = cursorIndex + 1
  }

  const pageMessages = sortedMessages.slice(startIndex, startIndex + limit)
  const hasMore = startIndex + limit < sortedMessages.length

  const response: MessagesResponse = {
    messages: pageMessages,
    nextCursor: hasMore ? pageMessages[pageMessages.length - 1].id : null,
  }

  return Response.json(response)
}
```

- [ ] **Step 2: Verify the route works**

Run: `pnpm dev`

Then in another terminal:

```bash
curl "http://localhost:3000/api/messages" | jq '.messages | length'
```

Expected: `20`

```bash
curl "http://localhost:3000/api/messages" | jq '.nextCursor'
```

Expected: a message ID string (not null)

- [ ] **Step 3: Commit**

```bash
git add app/api/messages/route.ts
git commit -m "feat: add cursor-based messages API route with 200 seeded messages"
```

---

### Task 3: Pure Utility Functions

**Files:**
- Create: `app/lib/format-date-separator.ts`
- Create: `app/lib/group-messages.ts`

- [ ] **Step 1: Create date formatter**

```ts
// app/lib/format-date-separator.ts

export function formatDateSeparator(timestamp: string): string {
  const date = new Date(timestamp)
  const now = new Date()

  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const startOfYesterday = new Date(startOfToday.getTime() - 86_400_000)
  const msgDate = new Date(date.getFullYear(), date.getMonth(), date.getDate())

  if (msgDate.getTime() === startOfToday.getTime()) return "Today"
  if (msgDate.getTime() === startOfYesterday.getTime()) return "Yesterday"

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}
```

- [ ] **Step 2: Create message grouping function**

```ts
// app/lib/group-messages.ts

import type { Message, ChatRenderItem, BubblePosition } from "./types"
import { formatDateSeparator } from "./format-date-separator"

const ONE_MINUTE_MS = 60_000

function getDateKey(timestamp: string): string {
  const d = new Date(timestamp)
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

export function groupMessages(messages: Message[]): ChatRenderItem[] {
  if (messages.length === 0) return []

  // Messages should be sorted oldest first for rendering
  const sorted = [...messages].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  )

  const items: ChatRenderItem[] = []
  let currentDateKey = ""

  for (let i = 0; i < sorted.length; i++) {
    const msg = sorted[i]
    const prev = sorted[i - 1]
    const next = sorted[i + 1]

    // Insert date separator when day changes
    const msgDateKey = getDateKey(msg.timestamp)
    if (msgDateKey !== currentDateKey) {
      currentDateKey = msgDateKey
      items.push({ type: "separator", label: formatDateSeparator(msg.timestamp) })
    }

    // Determine grouping with previous message
    const groupedWithPrev =
      prev !== undefined &&
      prev.userId === msg.userId &&
      getDateKey(prev.timestamp) === msgDateKey &&
      new Date(msg.timestamp).getTime() - new Date(prev.timestamp).getTime() <
        ONE_MINUTE_MS

    // Determine grouping with next message
    const groupedWithNext =
      next !== undefined &&
      next.userId === msg.userId &&
      getDateKey(next.timestamp) === getDateKey(msg.timestamp) &&
      new Date(next.timestamp).getTime() - new Date(msg.timestamp).getTime() <
        ONE_MINUTE_MS

    let position: BubblePosition
    if (!groupedWithPrev && !groupedWithNext) position = "single"
    else if (!groupedWithPrev && groupedWithNext) position = "first"
    else if (groupedWithPrev && groupedWithNext) position = "middle"
    else position = "last"

    items.push({ type: "message", message: msg, position })
  }

  return items
}
```

- [ ] **Step 3: Commit**

```bash
git add app/lib/format-date-separator.ts app/lib/group-messages.ts
git commit -m "feat: add message grouping and date separator utilities"
```

---

### Task 4: Chat Context and Provider

**Files:**
- Create: `app/components/chat/chat-context.ts`
- Create: `app/hooks/use-chat-context.ts`
- Create: `app/components/chat/chat-provider.tsx`

- [ ] **Step 1: Create the context interface**

```ts
// app/components/chat/chat-context.ts

import { createContext } from "react"
import type { Message } from "@/app/lib/types"

export interface ChatState {
  messages: Message[]
  isLoadingOlder: boolean
  hasOlderMessages: boolean
}

export interface ChatActions {
  loadOlder: () => void
  sendMessage: (text: string) => void
}

export interface ChatMeta {
  currentUserId: string
  containerRef: React.RefObject<HTMLDivElement | null>
}

export interface ChatContextValue {
  state: ChatState
  actions: ChatActions
  meta: ChatMeta
}

export const ChatContext = createContext<ChatContextValue | null>(null)
```

- [ ] **Step 2: Create the context hook**

```ts
// app/hooks/use-chat-context.ts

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
```

- [ ] **Step 3: Create the Provider**

```tsx
// app/components/chat/chat-provider.tsx

"use client"

import { useState, useCallback, useRef, useEffect } from "react"
import type { Message, MessagesResponse } from "@/app/lib/types"
import { ChatContext } from "./chat-context"

interface ChatProviderProps {
  currentUserId: string
  children: React.ReactNode
}

export function ChatProvider({ currentUserId, children }: ChatProviderProps) {
  const [serverMessages, setServerMessages] = useState<Message[]>([])
  const [localMessages, setLocalMessages] = useState<Message[]>([])
  const [isLoadingOlder, setIsLoadingOlder] = useState(false)
  const [hasOlderMessages, setHasOlderMessages] = useState(true)
  const cursorRef = useRef<string | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const hasFetchedRef = useRef(false)

  const fetchMessages = useCallback(async (cursor: string | null) => {
    const url = cursor
      ? `/api/messages?cursor=${cursor}&limit=20`
      : "/api/messages?limit=20"

    const res = await fetch(url)
    const data: MessagesResponse = await res.json()
    return data
  }, [])

  // Initial fetch
  useEffect(() => {
    if (hasFetchedRef.current) return
    hasFetchedRef.current = true

    async function init() {
      setIsLoadingOlder(true)
      const data = await fetchMessages(null)
      setServerMessages(data.messages)
      cursorRef.current = data.nextCursor
      setHasOlderMessages(data.nextCursor !== null)
      setIsLoadingOlder(false)
    }

    init()
  }, [fetchMessages])

  const loadOlder = useCallback(async () => {
    if (isLoadingOlder || !hasOlderMessages) return

    setIsLoadingOlder(true)
    const data = await fetchMessages(cursorRef.current)
    setServerMessages((prev) => [...prev, ...data.messages])
    cursorRef.current = data.nextCursor
    setHasOlderMessages(data.nextCursor !== null)
    setIsLoadingOlder(false)
  }, [isLoadingOlder, hasOlderMessages, fetchMessages])

  const sendMessage = useCallback(
    (text: string) => {
      const newMessage: Message = {
        id: `local-${Date.now()}`,
        userId: currentUserId,
        userName: "Vos",
        text,
        timestamp: new Date().toISOString(),
      }
      setLocalMessages((prev) => [...prev, newMessage])
    },
    [currentUserId]
  )

  const allMessages = [...serverMessages, ...localMessages].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  )

  return (
    <ChatContext value={{
      state: {
        messages: allMessages,
        isLoadingOlder,
        hasOlderMessages,
      },
      actions: { loadOlder, sendMessage },
      meta: { currentUserId, containerRef },
    }}>
      {children}
    </ChatContext>
  )
}
```

- [ ] **Step 4: Commit**

```bash
git add app/components/chat/chat-context.ts app/hooks/use-chat-context.ts app/components/chat/chat-provider.tsx
git commit -m "feat: add chat context, hook, and provider with cursor pagination"
```

---

### Task 5: UI Components — Frame, Header, Loading, DateSeparator

**Files:**
- Create: `app/components/chat/chat-frame.tsx`
- Create: `app/components/chat/chat-header.tsx`
- Create: `app/components/chat/chat-loading.tsx`
- Create: `app/components/chat/chat-date-separator.tsx`

- [ ] **Step 1: Create Chat.Frame**

```tsx
// app/components/chat/chat-frame.tsx

import { Card } from "@/components/ui/card"

interface ChatFrameProps {
  children: React.ReactNode
}

export function ChatFrame({ children }: ChatFrameProps) {
  return (
    <Card className="mx-auto flex h-[600px] w-full max-w-2xl flex-col overflow-hidden">
      {children}
    </Card>
  )
}
```

- [ ] **Step 2: Create Chat.Header**

```tsx
// app/components/chat/chat-header.tsx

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
```

- [ ] **Step 3: Create Chat.Loading**

```tsx
// app/components/chat/chat-loading.tsx

import { Skeleton } from "@/components/ui/skeleton"

export function ChatLoading() {
  return (
    <div className="flex flex-col gap-2 px-4 py-3">
      <Skeleton className="h-10 w-48 rounded-2xl" />
      <Skeleton className="h-10 w-64 rounded-2xl" />
      <Skeleton className="ml-auto h-10 w-40 rounded-2xl" />
    </div>
  )
}
```

- [ ] **Step 4: Create Chat.DateSeparator**

```tsx
// app/components/chat/chat-date-separator.tsx

interface ChatDateSeparatorProps {
  label: string
}

export function ChatDateSeparator({ label }: ChatDateSeparatorProps) {
  return (
    <div className="py-3 text-center">
      <span className="rounded-xl bg-muted px-3.5 py-1 text-[11px] font-medium text-muted-foreground">
        {label}
      </span>
    </div>
  )
}
```

- [ ] **Step 5: Commit**

```bash
git add app/components/chat/chat-frame.tsx app/components/chat/chat-header.tsx app/components/chat/chat-loading.tsx app/components/chat/chat-date-separator.tsx
git commit -m "feat: add chat frame, header, loading, and date separator components"
```

---

### Task 6: Chat.Bubble

**Files:**
- Create: `app/components/chat/chat-bubble.tsx`

- [ ] **Step 1: Implement the bubble with grouping support**

```tsx
// app/components/chat/chat-bubble.tsx

"use client"

import { cn } from "@/lib/utils"
import { useChatContext } from "@/app/hooks/use-chat-context"
import type { Message, BubblePosition } from "@/app/lib/types"

interface ChatBubbleProps {
  message: Message
  position: BubblePosition
}

const RADIUS_OWN: Record<BubblePosition, string> = {
  single: "rounded-[16px_0px_16px_16px]",
  first: "rounded-[16px_0px_4px_16px]",
  middle: "rounded-[16px_4px_4px_16px]",
  last: "rounded-[16px_4px_16px_16px]",
}

const RADIUS_OTHER: Record<BubblePosition, string> = {
  single: "rounded-[0px_16px_16px_16px]",
  first: "rounded-[0px_16px_16px_4px]",
  middle: "rounded-[4px_16px_16px_4px]",
  last: "rounded-[4px_16px_16px_16px]",
}

function formatTime(timestamp: string): string {
  return new Date(timestamp).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: false,
  })
}

export function ChatBubble({ message, position }: ChatBubbleProps) {
  const { meta } = useChatContext()
  const isOwn = message.userId === meta.currentUserId
  const showName = !isOwn && (position === "first" || position === "single")
  const isGroupStart = position === "first" || position === "single"

  return (
    <div
      className={cn("max-w-[72%]", isOwn ? "self-end" : "self-start", {
        "mt-3": isGroupStart,
        "mt-0.5": !isGroupStart,
      })}
      data-msg-id={message.id}
    >
      {showName && (
        <p className="mb-0.5 ml-1 text-[10px] text-muted-foreground">
          {message.userName}
        </p>
      )}
      <div
        className={cn(
          "px-3 py-2 text-[13px]",
          isOwn
            ? cn("bg-blue-600 text-white", RADIUS_OWN[position])
            : cn("bg-muted text-foreground", RADIUS_OTHER[position])
        )}
      >
        {message.text}
        <span
          className={cn(
            "ml-4 inline-block align-bottom text-[9px] leading-5",
            isOwn ? "text-white/55" : "text-muted-foreground"
          )}
        >
          {formatTime(message.timestamp)}
        </span>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add app/components/chat/chat-bubble.tsx
git commit -m "feat: add chat bubble with WhatsApp-style grouping radius"
```

---

### Task 7: Chat.Messages (Scroll + IntersectionObserver)

**Files:**
- Create: `app/components/chat/chat-messages.tsx`

- [ ] **Step 1: Implement message list with reverse scroll and infinite loading**

```tsx
// app/components/chat/chat-messages.tsx

"use client"

import { useEffect, useRef, useCallback } from "react"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useChatContext } from "@/app/hooks/use-chat-context"
import { groupMessages } from "@/app/lib/group-messages"
import type { ChatRenderItem } from "@/app/lib/types"
import { ChatLoading } from "./chat-loading"

interface ChatMessagesProps {
  children: (item: ChatRenderItem) => React.ReactNode
}

export function ChatMessages({ children }: ChatMessagesProps) {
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
    <ScrollArea className="flex-1" ref={meta.containerRef}>
      <div className="flex flex-col-reverse px-4 pb-4">
        <div className="flex flex-col">
          {/* Sentinel for loading older messages */}
          <div ref={sentinelRef} className="h-px" />

          {state.isLoadingOlder && <ChatLoading />}

          {items.map((item, index) => (
            <div key={item.type === "message" ? item.message.id : `sep-${index}`}>
              {children(item)}
            </div>
          ))}
        </div>
      </div>
    </ScrollArea>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add app/components/chat/chat-messages.tsx
git commit -m "feat: add chat messages with reverse scroll and intersection observer"
```

---

### Task 8: Chat.Input

**Files:**
- Create: `app/components/chat/chat-input.tsx`

- [ ] **Step 1: Implement the input with send on Enter**

```tsx
// app/components/chat/chat-input.tsx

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
```

- [ ] **Step 2: Commit**

```bash
git add app/components/chat/chat-input.tsx
git commit -m "feat: add chat input with enter-to-send"
```

---

### Task 9: Compound Component Export

**Files:**
- Create: `app/components/chat/chat.tsx`

- [ ] **Step 1: Create the compound component barrel**

```ts
// app/components/chat/chat.tsx

import { ChatFrame } from "./chat-frame"
import { ChatHeader } from "./chat-header"
import { ChatMessages } from "./chat-messages"
import { ChatBubble } from "./chat-bubble"
import { ChatDateSeparator } from "./chat-date-separator"
import { ChatInput } from "./chat-input"
import { ChatLoading } from "./chat-loading"

export const Chat = {
  Frame: ChatFrame,
  Header: ChatHeader,
  Messages: ChatMessages,
  Bubble: ChatBubble,
  DateSeparator: ChatDateSeparator,
  Input: ChatInput,
  Loading: ChatLoading,
}
```

- [ ] **Step 2: Commit**

```bash
git add app/components/chat/chat.tsx
git commit -m "feat: add compound component barrel export"
```

---

### Task 10: Wire Everything in page.tsx

**Files:**
- Modify: `app/page.tsx`

- [ ] **Step 1: Replace the default page with the chat**

```tsx
// app/page.tsx

import { ChatProvider } from "./components/chat/chat-provider"
import { Chat } from "./components/chat/chat"

export default function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <ChatProvider currentUserId="user-1">
        <Chat.Frame>
          <Chat.Header />
          <Chat.Messages>
            {(item) => {
              if (item.type === "separator") {
                return <Chat.DateSeparator label={item.label} />
              }
              return (
                <Chat.Bubble message={item.message} position={item.position} />
              )
            }}
          </Chat.Messages>
          <Chat.Input />
        </Chat.Frame>
      </ChatProvider>
    </div>
  )
}
```

- [ ] **Step 2: Verify it works**

Run: `pnpm dev`

Open http://localhost:3000 in browser. Expected:
- Chat loads with most recent 20 messages
- Messages are grouped with WhatsApp-style radius
- Date separators appear between different days
- Own messages appear on the right in blue
- Other messages appear on the left in gray
- Scrolling up triggers loading of older messages
- Typing a message and pressing Enter adds it to the bottom

- [ ] **Step 3: Commit**

```bash
git add app/page.tsx
git commit -m "feat: wire up paginated chat on home page"
```

---

### Task 11: Polish and Edge Cases

**Files:**
- Modify: `app/components/chat/chat-messages.tsx` (anchor scroll compensation)
- Modify: `app/components/chat/chat-provider.tsx` (if needed)

- [ ] **Step 1: Test scroll behavior manually**

Open http://localhost:3000 and test:
1. Load the page — should start at the bottom with newest messages
2. Scroll up slowly — should trigger loading older messages without jumping
3. Send a message — should auto-scroll to bottom
4. Scroll up, then send a message — should scroll back to bottom
5. Scroll up while a page is loading — should not jump

- [ ] **Step 2: Fix any scroll issues found**

If the scroll jumps when older messages load, add anchor-based scroll compensation to `chat-messages.tsx`. The approach: before loading, save the first visible message's element reference. After DOM update, use `scrollIntoView` on that element.

If `column-reverse` causes issues with the sentinel observer, adjust the DOM structure: the sentinel should be at the logical top (earliest messages), which in `column-reverse` is the visual top.

- [ ] **Step 3: Final commit**

```bash
git add -A
git commit -m "fix: polish scroll behavior and edge cases"
```
