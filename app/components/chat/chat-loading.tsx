import { Skeleton } from "@/components/ui/skeleton"

export function ChatLoading() {
  return (
    <div className="flex flex-col gap-2 px-4 py-3">
      <Skeleton className="h-10 w-48 rounded-2xl" />
      <Skeleton className="h-10 w-64 rounded-2xl" />
      <Skeleton className="ml-auto h-10 w-40 rounded-2xl" />
    </div>
  )
}
