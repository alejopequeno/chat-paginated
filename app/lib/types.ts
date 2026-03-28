export interface Message {
  id: string
  userId: string
  userName: string
  avatarUrl: string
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
