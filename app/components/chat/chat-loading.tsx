import { Loader } from "lucide-react"

export function ChatLoading() {
  return (
    <div className="flex justify-center py-3">
      <Loader className="h-5 w-5 animate-spin text-muted-foreground" />
    </div>
  )
}
