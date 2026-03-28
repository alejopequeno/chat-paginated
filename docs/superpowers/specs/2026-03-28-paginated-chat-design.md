# Paginated Chat Component — Design Spec

## Overview

A paginated chat component built with Next.js 16, Tailwind 4, and shadcn/ui. Uses compound component architecture with Vercel composition patterns for clean separation of state management and UI. Cursor-based pagination with reverse scroll, anchor-based scroll compensation, and a local API route seeded with 200 messages.

## Architecture

### File Structure

```
app/
  api/messages/route.ts           -> Cursor-based API, 200 seeded messages
  page.tsx                        -> Server component entry point

  components/chat/
    chat-context.ts               -> ChatContextValue interface (state/actions/meta)
    chat-provider.tsx             -> Provider: fetch paginado + local messages
    chat.tsx                      -> Compound component export (Chat.Frame, Chat.Messages, etc.)
    chat-frame.tsx                -> Visual container (shadcn Card)
    chat-header.tsx               -> Header with title
    chat-messages.tsx             -> Message list with reverse scroll + IntersectionObserver
    chat-bubble.tsx               -> Individual bubble (own vs other alignment, grouped radius)
    chat-date-separator.tsx       -> Centered date pill (Today, Yesterday, or formatted date)
    chat-input.tsx                -> Input + send button
    chat-loading.tsx              -> Skeleton loading state for older messages

  lib/
    group-messages.ts             -> Pure function: flat messages -> grouped structure
    format-date-separator.ts      -> Pure function: timestamp -> "Today" | "Yesterday" | "Mar 27"

  hooks/
    use-chat-context.ts           -> Hook to consume ChatContext
```

### Compound Component Pattern

The chat is structured as a compound component with a generic context interface following Vercel composition patterns:

```ts
interface ChatState {
  messages: Message[]
  isLoadingOlder: boolean
  hasOlderMessages: boolean
}

interface ChatActions {
  loadOlder: () => void
  sendMessage: (text: string) => void
}

interface ChatMeta {
  currentUserId: string
  containerRef: RefObject<HTMLDivElement>
}

interface ChatContextValue {
  state: ChatState
  actions: ChatActions
  meta: ChatMeta
}
```

**Key principle:** The Provider is the only component that knows how state is managed. UI components consume the context interface only. Swapping from a local API to WebSocket would only require changing the Provider.

### Composition in Use

```tsx
<ChatProvider currentUserId="user-1">
  <Chat.Frame>
    <Chat.Header />
    <Chat.Messages>
      {(message) => <Chat.Bubble message={message} />}
    </Chat.Messages>
    <Chat.Input />
  </Chat.Frame>
</ChatProvider>
```

## API Route

**Endpoint:** `GET /api/messages?cursor=<id>&limit=20`

### Seed Data

- 200 messages generated in-memory at module level (stable across requests)
- 5 fictional users, one of them is `user-1` (the current user)
- ~30% of messages belong to `user-1`, distributed randomly
- Timestamps generated with random intervals (1-15 min between messages)

### Message Shape

```ts
interface Message {
  id: string
  userId: string
  userName: string
  text: string
  timestamp: string  // ISO 8601
}
```

### Pagination

- Cursor-based: cursor is the `id` of the last message received
- Without cursor: returns the 20 most recent messages
- Messages ordered by timestamp descending (newest first)
- Response shape:

```ts
interface MessagesResponse {
  messages: Message[]
  nextCursor: string | null  // null when no more messages
}
```

## UI Components

### Visual Style

Light minimal (WhatsApp/iMessage style). Bubbles with asymmetric border radius, no avatars. Message grouping with WhatsApp-style spacing and radius changes.

### Chat.Frame

- shadcn `Card` as container
- `max-w-2xl`, centered, fixed height `h-[600px]`
- Flex column layout

### Chat.Header

- Chat name + message count indicator
- Subtle bottom border

### Chat.Messages

- shadcn `ScrollArea` with `flex-direction: column-reverse`
- Sentinel element (invisible div) at the top triggers `loadOlder` via `IntersectionObserver`
- `rootMargin: '200px'` to trigger slightly before reaching the top
- Observer disabled while `isLoadingOlder === true` to prevent duplicate fetches
- Renders grouped messages with date separators between days

### Chat.Bubble

Receives a `position` prop (`single` | `first` | `middle` | `last`) that controls border-radius and spacing.

**Border-radius by position:**

| Position | Other (left) | Own (right) |
|----------|-------------|-------------|
| Single   | `0 16 16 16` | `16 0 16 16` |
| First    | `0 16 16 4`  | `16 0 4 16`  |
| Middle   | `4 16 16 4`  | `16 4 4 16`  |
| Last     | `4 16 16 16` | `16 4 16 16` |

**Spacing:**
- 2px gap between messages in the same group
- 12px gap between different groups

**Content rules:**
- Sender name: only on `first` or `single` (other users only)
- Timestamp: on every message, inline bottom-right inside the bubble

### Chat.DateSeparator

- Centered pill with date text
- Shows "Today", "Yesterday", or formatted date (e.g., "Mar 27, 2026")
- Appears between messages from different days
- Also breaks message groups (a date separator always starts a new group)

### Message Grouping Logic (`lib/group-messages.ts`)

Pure function that takes a flat `Message[]` and returns a structured array of render items (either a message with position metadata or a date separator).

A group breaks when:
1. **Sender changes** between consecutive messages
2. **Time gap > 1 minute** between consecutive messages from the same sender
3. **Date boundary crossed** (inserts a date separator, which also breaks the group)

### Chat.Input

- shadcn `Input` + `Button` with send icon
- Enter to send, Shift+Enter for newline
- Clears after sending
- Auto-scrolls to bottom on send

### Chat.Loading

- shadcn `Skeleton` components mimicking bubble shapes
- Shown at the top while `isLoadingOlder === true`

## Pagination and Scroll Logic

### State Management (inside Provider)

1. **State:** server messages (paginated) + local messages (sent by user)
2. **Initial fetch:** loads 20 most recent on mount
3. **Load older:** when sentinel enters viewport, fetches next page with cursor
4. **Merge:** `[...serverMessages, ...localMessages]` sorted by timestamp

### Scroll Behavior

- `column-reverse` makes scroll start at the bottom naturally
- **On prepend of older messages — anchor element pattern:**
  1. Before fetch: save reference to the first visible message element (`data-msg-id`)
  2. After DOM update: `scrollIntoView({ block: 'start' })` on that element
  3. If user scrolled more than 50px during fetch, skip compensation (they moved intentionally)
- **On send message:** `scrollTo({ top: 0, behavior: 'smooth' })` (in column-reverse, top = bottom visually)

### IntersectionObserver

- Observes a sentinel `div` at the top of the message list
- Disabled while `isLoadingOlder === true`
- `rootMargin: '200px'` for pre-fetching before user hits the top

## Dependencies

- `shadcn/ui`: Card, ScrollArea, Input, Button, Skeleton
- No additional npm packages required (no TanStack Query — native fetch is sufficient for this test component)

## Tech Stack

- Next.js 16 (App Router)
- React 19
- Tailwind CSS 4
- TypeScript (strict, no `any`)
