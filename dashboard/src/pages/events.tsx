import { useEffect, useState } from "react"
import { InboxIcon, RefreshCwIcon } from "lucide-react"
import { toast } from "sonner"
import { Empty } from "@/components/empty"
import { ErrorNote } from "@/components/error-note"
import { StatusBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useApi } from "@/hooks/use-api"
import { api } from "@/lib/api"
import { formatDate, timeAgo, type SupportEvent } from "@/lib/types"

// What happened to the email, in one word, plus the details.
function outcome(event: SupportEvent): { label: string; detail: string } {
  if (event.status === "failed") return { label: "failed", detail: event.error ?? "" }
  if (event.status === "skipped") return { label: "skipped", detail: event.result?.reason ?? "" }
  if (event.status === "processing") return { label: "processing", detail: "" }
  const escalated = event.result?.action === "escalate"
  return { label: escalated ? "escalated" : "replied", detail: event.result?.reason ?? "" }
}

export function EventsPage({
  onOpenTicket,
  onChange,
}: {
  onOpenTicket: (ticketId: number) => void
  onChange: () => void
}) {
  const { data: events, error, loading, reload } = useApi<SupportEvent[]>("/events")
  const [checking, setChecking] = useState(false)

  // Keep the list fresh while the tab is open.
  useEffect(() => {
    const timer = setInterval(reload, 30_000)
    return () => clearInterval(timer)
  }, [reload])

  async function checkInbox() {
    setChecking(true)
    try {
      const { messages } = await api<{ messages: number }>("/poll", { method: "POST" })
      toast.success(messages ? `Handled ${messages} new email${messages > 1 ? "s" : ""}` : "No new emails")
      await reload()
      onChange()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not check the inbox")
    } finally {
      setChecking(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">Every email the bot picked up, newest first.</p>
        <div className="flex gap-2">
          <Button variant="outline" size="icon" onClick={reload} aria-label="Refresh">
            <RefreshCwIcon className={loading ? "animate-spin" : ""} />
          </Button>
          <Button onClick={checkInbox} disabled={checking}>
            <InboxIcon />
            {checking ? "Checking..." : "Check inbox now"}
          </Button>
        </div>
      </div>

      {error && <ErrorNote message={error} />}

      {!events && loading ? (
        <div className="flex flex-col gap-2">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : events?.length === 0 ? (
        <Empty>No emails yet. New emails show up here after the next check.</Empty>
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-28">When</TableHead>
                <TableHead>Email</TableHead>
                <TableHead className="w-32">Outcome</TableHead>
                <TableHead>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {events?.map((event) => {
                const { label, detail } = outcome(event)
                const ticketId = event.ticket_id
                return (
                  <TableRow
                    key={event.id}
                    onClick={ticketId ? () => onOpenTicket(ticketId) : undefined}
                    className={ticketId ? "cursor-pointer" : ""}
                    title={ticketId ? "Open the conversation" : undefined}
                  >
                    <TableCell className="text-muted-foreground" title={formatDate(event.created_at)}>
                      {timeAgo(event.created_at)}
                    </TableCell>
                    <TableCell className="max-w-64">
                      <div className="truncate font-medium">{event.subject || "(no subject)"}</div>
                      <div className="truncate text-xs text-muted-foreground">
                        {event.from_address ?? "Not stored"}
                      </div>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={label} />
                      {event.attempts > 1 && (
                        <span className="ml-2 text-xs text-muted-foreground">{event.attempts} tries</span>
                      )}
                    </TableCell>
                    <TableCell className="max-w-md truncate text-muted-foreground" title={detail}>
                      {detail}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
