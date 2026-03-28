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
