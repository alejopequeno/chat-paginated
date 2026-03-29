import { Card } from "@/components/ui/card";
import { Chat } from "./components/chat/chat";

export default function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <Chat.Provider currentUserId="user-1">
        <Card className="mx-auto flex h-150 w-full max-w-2xl flex-col overflow-hidden p-0 gap-0">
          <Chat.Header />
          <Chat.ScrollArea />
          <Chat.Input />
        </Card>
      </Chat.Provider>
    </div>
  );
}
