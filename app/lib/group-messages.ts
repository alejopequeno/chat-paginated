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
