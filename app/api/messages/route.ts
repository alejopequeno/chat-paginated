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
