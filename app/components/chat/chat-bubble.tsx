"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";
import { useChatContext } from "@/app/hooks/use-chat-context";
import type { Message, BubblePosition } from "@/app/lib/types";

interface ChatBubbleProps {
  message: Message;
  position: BubblePosition;
}

const RADIUS_OWN: Record<BubblePosition, string> = {
  single: "rounded-[16px_0px_16px_16px]",
  first: "rounded-[16px_0px_4px_16px]",
  middle: "rounded-[16px_4px_4px_16px]",
  last: "rounded-[16px_4px_16px_16px]",
};

const RADIUS_OTHER: Record<BubblePosition, string> = {
  single: "rounded-[0px_16px_16px_16px]",
  first: "rounded-[0px_16px_16px_4px]",
  middle: "rounded-[4px_16px_16px_4px]",
  last: "rounded-[4px_16px_16px_16px]",
};

function formatTime(timestamp: string): string {
  return new Date(timestamp).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: false,
  });
}

export function ChatBubble({ message, position }: ChatBubbleProps) {
  const { meta } = useChatContext();
  const isOwn = message.userId === meta.currentUserId;
  const showName = !isOwn && (position === "first" || position === "single");
  const showAvatar = !isOwn && (position === "last" || position === "single");
  const isGroupStart = position === "first" || position === "single";

  return (
    <div
      className={cn(
        "max-w-[72%]",
        isOwn ? "self-end" : "self-start",
        isGroupStart ? "mt-3" : "mt-0.5",
        !isOwn && "grid items-end gap-x-2",
      )}
      style={!isOwn ? { gridTemplateColumns: "28px 1fr" } : undefined}
      data-msg-id={message.id}
    >
      {!isOwn && (
        <div className="row-span-2 self-end pb-1">
          {showAvatar && (
            <Image
              src={message.avatarUrl}
              alt={message.userName}
              width={28}
              height={28}
              className="rounded-full"
              unoptimized
            />
          )}
        </div>
      )}
      <div className={cn("flex flex-col", !isOwn && "col-start-2")}>
        {showName && (
          <p className="mb-0.5 ml-1 text-[10px] text-muted-foreground">
            {message.userName}
          </p>
        )}
        <div
          className={cn(
            "px-3 py-2 text-[13px]",
            isOwn
              ? cn("bg-blue-600 text-white", RADIUS_OWN[position])
              : cn("bg-muted text-foreground", RADIUS_OTHER[position]),
          )}
        >
          {message.text}
          <span
            className={cn(
              "ml-4 inline-block align-bottom text-[9px] leading-5",
              isOwn ? "text-white/55" : "text-muted-foreground",
            )}
          >
            {formatTime(message.timestamp)}
          </span>
        </div>
      </div>
    </div>
  );
}
