"use client";

import { useChatContext } from "@/app/hooks/use-chat-context";

export function ChatHeader() {
  const { state } = useChatContext();

  return (
    <div className="flex shrink-0 items-center justify-between border-b px-5">
      <span className="text-xs text-muted-foreground">
        {state.messages.length} messages
      </span>
    </div>
  );
}
