interface ChatDateSeparatorProps {
  label: string
}

export function ChatDateSeparator({ label }: ChatDateSeparatorProps) {
  return (
    <div className="py-3 text-center">
      <span className="rounded-xl bg-muted px-3.5 py-1 text-[11px] font-medium text-muted-foreground">
        {label}
      </span>
    </div>
  )
}
