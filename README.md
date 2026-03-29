# Paginated Chat Component

A production-ready paginated chat component with WhatsApp-style message grouping, reverse infinite scroll, and scroll position preservation.

Built with Next.js 16, React 19, Tailwind CSS 4, and shadcn/ui.

## Features

- **Reverse infinite scroll** — `flex-direction: column-reverse` makes scroll start at the bottom naturally
- **Cursor-based pagination** — API route serves 200 seeded messages, 30 per page
- **Aggressive prefetch** — `IntersectionObserver` with `rootMargin: 1500px` triggers fetch well before reaching the top, so loading is nearly invisible
- **Scroll position preservation** — A `requestAnimationFrame` loop continuously tracks `distanceFromBottom = -scrollTop` during fetch. When new messages render, a `useLayoutEffect` restores the position before paint. One frame of `overflow: hidden` absorbs trackpad inertia on macOS
- **WhatsApp-style grouping** — Consecutive messages from the same sender are visually connected with asymmetric border-radius. Groups only break on sender change or date change
- **Date separators** — "Today", "Yesterday", or formatted date pills between message groups
- **Message input** — Enter to send, auto-scroll to bottom on send
- **Avatars** — Shown on the last message of each group for other users

## Architecture

Follows [Vercel composition patterns](https://github.com/vercel/react-composition-patterns) — a compound component with a context-based provider that isolates state management from UI:

```tsx
<Chat.Provider currentUserId="user-1">
  <Card>
    <Chat.Header />
    <Chat.ScrollArea />
    <Chat.Input />
  </Card>
</Chat.Provider>
```

The provider is the only component that knows how state is managed. Swap it for a WebSocket-based provider and the UI stays the same.

### File structure

```
app/
  api/messages/route.ts          — Cursor-based API, 200 seeded messages
  components/chat/
    chat.tsx                     — Compound component (Chat.Provider, Header, ScrollArea, Input)
    chat-provider.tsx            — State: fetch, pagination, local messages
    chat-messages.tsx            — Scroll area with rAF tracking + IntersectionObserver
    chat-bubble.tsx              — Bubble with grouped border-radius + avatars
    chat-date-separator.tsx      — Date pill separator
    chat-header.tsx              — Header with message count
    chat-input.tsx               — Input with enter-to-send
    chat-loading.tsx             — Loader icon
    chat-context.ts              — Context interface (state/actions/meta)
    message-count.tsx            — Message counter
  hooks/
    use-chat-context.ts          — Hook to consume chat context
  lib/
    types.ts                     — Message, ChatRenderItem, BubblePosition
    seed-messages.ts             — Deterministic seed data generator
    group-messages.ts            — Groups messages by sender + date
    format-date-separator.ts     — Formats date labels
```

## How the infinite scroll works

1. User scrolls up
2. `IntersectionObserver` (with `root: scrollContainer`, `rootMargin: 1500px`) detects the sentinel approaching the viewport and triggers `loadOlder()`
3. Observer disconnects during fetch to prevent duplicate requests
4. A `requestAnimationFrame` loop starts tracking `distanceFromBottom = -scrollTop` (in `column-reverse`, `scrollTop` is 0 at the bottom and negative going up)
5. User can keep scrolling freely — the tracked distance updates every frame
6. When messages arrive, React renders them and `scrollHeight` changes
7. `useLayoutEffect` fires before paint: sets `overflow: hidden` (kills macOS trackpad inertia), then restores `scrollTop = -distanceFromBottom`
8. Next frame: restores `overflow`, sets `scrollTop` again
9. Observer reconnects after 150ms delay to let scroll settle

## Getting started

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router)
- [React 19](https://react.dev)
- [Tailwind CSS 4](https://tailwindcss.com)
- [shadcn/ui](https://ui.shadcn.com) (Card, Input, Button, Skeleton)
- TypeScript (strict, no `any`)
