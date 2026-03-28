import { Card } from "@/components/ui/card";

interface ChatFrameProps {
  children: React.ReactNode;
}

export function ChatFrame({ children }: ChatFrameProps) {
  return (
    <Card className="mx-auto flex h-[600px] w-full max-w-2xl flex-col overflow-hidden">
      {children}
    </Card>
  );
}
