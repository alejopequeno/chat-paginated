import { Card } from "@/components/ui/card";
import { Chat } from "./components/chat/chat";
import { MessageCount } from "./components/chat/message-count";

export default function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <Chat.Provider currentUserId="user-1">
        <Card className="mx-auto flex h-150 w-full max-w-2xl flex-col overflow-hidden p-0 gap-0">
          <div className="flex shrink-0 items-center justify-between border-b px-5 py-3.5">
            <MessageCount />
          </div>
          <Chat.ScrollArea />
          <Chat.Input />
        </Card>
      </Chat.Provider>
    </div>
  );
}
