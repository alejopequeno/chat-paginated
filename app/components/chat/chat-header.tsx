import { MessageCount } from "./message-count"

export function ChatHeader() {
  return (
    <div className="flex shrink-0 items-center justify-between border-b px-5 py-3.5">
      <MessageCount />
    </div>
  )
}
