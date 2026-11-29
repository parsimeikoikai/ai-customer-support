import { useEffect, useState } from "react"
import { BotIcon, SearchIcon, UserIcon } from "lucide-react"
import { Empty } from "@/components/empty"
import { ErrorNote } from "@/components/error-note"
import { StatusBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { useApi } from "@/hooks/use-api"
import { api } from "@/lib/api"
import { formatDate, humanize, timeAgo, type Message, type Ticket } from "@/lib/types"
import { cn } from "@/lib/utils"

const FILTERS = [
  { value: "all", label: "All" },
  { value: "escalated", label: "Needs human" },
  { value: "answered", label: "Answered" },
  { value: "open", label: "Open" },
]

export function TicketsPage({
  selectedId,
  onSelect,
}: {
  selectedId: number | null
  onSelect: (ticketId: number) => void
}) {
  const { data: tickets, error, loading } = useApi<Ticket[]>("/tickets")
  const [filter, setFilter] = useState("all")
  const [search, setSearch] = useState("")
  const [messages, setMessages] = useState<Message[] | null>(null)

  const selected = tickets?.find((ticket) => ticket.id === selectedId) ?? null

  useEffect(() => {
    if (selectedId === null) return
    setMessages(null)
    api<Message[]>(`/tickets/${selectedId}/messages`).then(setMessages)
  }, [selectedId])

  const query = search.trim().toLowerCase()
  const visible = (tickets ?? []).filter(
    (ticket) =>
      (filter === "all" || ticket.status === filter) &&
      (!query ||
        ticket.subject.toLowerCase().includes(query) ||
        ticket.customer_email.toLowerCase().includes(query)),
  )
  const count = (status: string) =>
    status === "all" ? tickets?.length ?? 0 : tickets?.filter((t) => t.status === status).length ?? 0

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="flex flex-col gap-3">
        <div className="relative">
          <SearchIcon className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search subject or customer"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <Button
              key={f.value}
              size="sm"
              variant={filter === f.value ? "default" : "outline"}
              onClick={() => setFilter(f.value)}
            >
              {f.label}
              <span className="opacity-60">{count(f.value)}</span>
            </Button>
          ))}
        </div>

        {error && <ErrorNote message={error} />}

        {loading && !tickets ? (
          [...Array(6)].map((_, i) => <Skeleton key={i} className="h-14 w-full" />)
        ) : visible.length === 0 ? (
          <Empty>No tickets match.</Empty>
        ) : (
          <div className="flex max-h-[70vh] flex-col overflow-y-auto rounded-lg border">
            {visible.map((ticket) => (
              <button
                key={ticket.id}
                onClick={() => onSelect(ticket.id)}
                className={cn(
                  "flex flex-col gap-1 border-b px-3 py-2.5 text-left last:border-b-0 hover:bg-muted/60",
                  ticket.id === selectedId && "bg-muted",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-medium">{ticket.subject || "(no subject)"}</span>
                  <StatusBadge status={ticket.status} />
                </div>
                <div className="flex justify-between gap-2 text-xs text-muted-foreground">
                  <span className="truncate">{ticket.customer_email}</span>
                  <span className="shrink-0">{timeAgo(ticket.updated_at)}</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {selected ? (
        <Card className="h-fit lg:sticky lg:top-6">
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <CardTitle className="truncate">{selected.subject || "(no subject)"}</CardTitle>
                <CardDescription>
                  {selected.customer_email}
                  {selected.category && ` · ${humanize(selected.category)}`}
                </CardDescription>
              </div>
              <StatusBadge status={selected.status} />
            </div>
            {selected.proposed_action && (
              <div className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
                Suggested next step: <span className="font-medium">{humanize(selected.proposed_action)}</span>
              </div>
            )}
          </CardHeader>
          <CardContent className="flex max-h-[60vh] flex-col gap-3 overflow-y-auto">
            {!messages
              ? [...Array(2)].map((_, i) => <Skeleton key={i} className="h-24 w-full" />)
              : messages.map((message) => {
                  const fromBot = message.direction === "out"
                  return (
                    <div key={message.id} className={cn("flex gap-2", fromBot && "flex-row-reverse")}>
                      <div className="mt-1 flex size-7 shrink-0 items-center justify-center rounded-full border bg-background">
                        {fromBot ? <BotIcon className="size-3.5" /> : <UserIcon className="size-3.5" />}
                      </div>
                      <div
                        className={cn(
                          "max-w-[85%] rounded-lg p-3",
                          fromBot ? "bg-primary text-primary-foreground" : "border bg-muted/40",
                        )}
                      >
                        <p className="mb-1 text-xs opacity-70" title={formatDate(message.created_at)}>
                          {fromBot ? "Support bot" : message.from_address} · {timeAgo(message.created_at)}
                        </p>
                        <p className="text-sm whitespace-pre-wrap">{message.body}</p>
                      </div>
                    </div>
                  )
                })}
          </CardContent>
        </Card>
      ) : (
        <Empty>Select a ticket to read the conversation.</Empty>
      )}
    </div>
  )
}
