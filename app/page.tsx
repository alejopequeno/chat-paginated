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
