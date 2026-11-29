import { useState } from "react"
import { LifeBuoyIcon, LogOutIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Toaster } from "@/components/ui/sonner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useApi } from "@/hooks/use-api"
import { isLoggedIn, logout } from "@/lib/api"
import type { Stats } from "@/lib/types"
import { EventsPage } from "@/pages/events"
import { KnowledgeBasePage } from "@/pages/knowledge-base"
import { LoginPage } from "@/pages/login"
import { TicketsPage } from "@/pages/tickets"

const STAT_CARDS: { key: keyof Stats; label: string; hint: string }[] = [
  { key: "escalated", label: "Needs human", hint: "Escalated tickets" },
  { key: "open", label: "Open", hint: "Not answered yet" },
  { key: "answered", label: "Answered", hint: "Replied by the bot" },
  { key: "failed", label: "Failed", hint: "Emails that errored" },
]

function StatsRow({ stats }: { stats: Stats | null }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {STAT_CARDS.map(({ key, label, hint }) => (
        <Card key={key} className="py-4">
          <CardContent className="px-4">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{stats ? stats[key] : "–"}</p>
            <p className="text-xs text-muted-foreground">{hint}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function Dashboard({ onLogout }: { onLogout: () => void }) {
  const [tab, setTab] = useState("events")
  const [ticketId, setTicketId] = useState<number | null>(null)
  const { data: stats, reload: reloadStats } = useApi<Stats>("/stats")

  function openTicket(id: number) {
    setTicketId(id)
    setTab("tickets")
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 p-4 sm:p-6">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <LifeBuoyIcon className="size-5" />
          </div>
          <div>
            <h1 className="leading-tight font-semibold">Harbor &amp; Pine support</h1>
            <p className="text-xs text-muted-foreground">AI support inbox</p>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={onLogout}>
          <LogOutIcon />
          Log out
        </Button>
      </header>

      <StatsRow stats={stats} />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="events">Events</TabsTrigger>
          <TabsTrigger value="tickets">Tickets</TabsTrigger>
          <TabsTrigger value="knowledge-base">Knowledge base</TabsTrigger>
        </TabsList>
        <TabsContent value="events" className="mt-4">
          <EventsPage onOpenTicket={openTicket} onChange={reloadStats} />
        </TabsContent>
        <TabsContent value="tickets" className="mt-4">
          <TicketsPage selectedId={ticketId} onSelect={setTicketId} />
        </TabsContent>
        <TabsContent value="knowledge-base" className="mt-4">
          <KnowledgeBasePage />
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default function App() {
  const [loggedIn, setLoggedIn] = useState(isLoggedIn())

  return (
    <>
      {loggedIn ? (
        <Dashboard
          onLogout={() => {
            logout()
            setLoggedIn(false)
          }}
        />
      ) : (
        <LoginPage onLogin={() => setLoggedIn(true)} />
      )}
      <Toaster position="bottom-right" richColors />
    </>
  )
}
