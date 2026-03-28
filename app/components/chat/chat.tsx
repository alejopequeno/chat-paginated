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
