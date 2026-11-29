import { useCallback, useEffect, useState } from "react"
import { SearchIcon } from "lucide-react"
import { toast } from "sonner"
import { Empty } from "@/components/empty"
import { ErrorNote } from "@/components/error-note"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { useApi } from "@/hooks/use-api"
import { api } from "@/lib/api"
import { humanize, timeAgo, type Entry } from "@/lib/types"
import { cn } from "@/lib/utils"

export function KnowledgeBasePage() {
  const { data: entries, setData: setEntries, error, loading } = useApi<Entry[]>("/knowledge-base")
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [title, setTitle] = useState("")
  const [content, setContent] = useState("")
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState("")

  const selected = entries?.find((entry) => entry.id === selectedId) ?? null
  const dirty = selected !== null && (title !== selected.title || content !== selected.content)

  const query = search.trim().toLowerCase()
  const visible = (entries ?? []).filter(
    (entry) =>
      !query || entry.title.toLowerCase().includes(query) || entry.content.toLowerCase().includes(query),
  )
  const sections = [...new Set(visible.map((entry) => entry.section))]

  function select(entry: Entry) {
    if (dirty && !confirm("You have unsaved changes. Discard them?")) return
    setSelectedId(entry.id)
    setTitle(entry.title)
    setContent(entry.content)
  }

  const save = useCallback(async () => {
    if (!dirty || selectedId === null) return
    setSaving(true)
    try {
      const updated = await api<Entry>(`/knowledge-base/${selectedId}`, {
        method: "PUT",
        body: JSON.stringify({ title, content }),
      })
      setEntries((current) => current?.map((e) => (e.id === updated.id ? updated : e)) ?? null)
      toast.success("Saved. The bot uses the new text from the next email.")
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save")
    } finally {
      setSaving(false)
    }
  }, [dirty, selectedId, title, content, setEntries])

  // Cmd+S / Ctrl+S saves.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key === "s") {
        event.preventDefault()
        save()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [save])

  if (error) return <ErrorNote message={error} />

  return (
    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
      <nav className="flex flex-col gap-4">
        <div className="relative">
          <SearchIcon className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search entries"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8"
          />
        </div>
        {loading && !entries
          ? [...Array(8)].map((_, i) => <Skeleton key={i} className="h-7 w-full" />)
          : sections.map((section) => (
              <div key={section}>
                <p className="mb-1 px-2 text-xs font-medium text-muted-foreground">{humanize(section)}</p>
                {visible
                  .filter((entry) => entry.section === section)
                  .map((entry) => (
                    <button
                      key={entry.id}
                      onClick={() => select(entry)}
                      className={cn(
                        "block w-full truncate rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted",
                        entry.id === selectedId && "bg-muted font-medium",
                      )}
                    >
                      {entry.title}
                    </button>
                  ))}
              </div>
            ))}
        {entries && sections.length === 0 && (
          <p className="px-2 text-sm text-muted-foreground">No entries match.</p>
        )}
      </nav>

      {selected === null ? (
        <Empty>Select an entry to read or edit it.</Empty>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{humanize(selected.section)}</span>
            <span>Last updated {timeAgo(selected.updated_at)}</span>
          </div>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} className="font-medium" />
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="min-h-96 font-mono text-sm leading-relaxed"
          />
          <div className="flex items-center gap-3">
            <Button onClick={save} disabled={!dirty || saving}>
              {saving ? "Saving..." : "Save changes"}
            </Button>
            {dirty && (
              <Button
                variant="ghost"
                onClick={() => {
                  setTitle(selected.title)
                  setContent(selected.content)
                }}
              >
                Discard
              </Button>
            )}
            <span className="text-xs text-muted-foreground">
              {dirty ? "Unsaved changes · ⌘S to save" : "No changes"}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
