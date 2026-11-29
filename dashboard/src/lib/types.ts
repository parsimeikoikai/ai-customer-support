export type SupportEvent = {
  id: number
  gmail_message_id: string
  status: string
  attempts: number
  error: string | null
  result: { action?: string; reason?: string; section?: string } | null
  created_at: string
  from_address: string | null
  subject: string | null
  ticket_id: number | null
}

export type Ticket = {
  id: number
  subject: string
  customer_email: string
  category: string | null
  status: string
  proposed_action: string | null
  updated_at: string
}

export type Message = {
  id: number
  direction: "in" | "out"
  from_address: string
  body: string
  created_at: string
}

export type Entry = {
  id: number
  section: string
  title: string
  content: string
  updated_at: string
}

export type Stats = {
  open: number
  escalated: number
  answered: number
  failed: number
}

export function formatDate(value: string) {
  return new Date(value).toLocaleString()
}

// "just now", "5 min ago", "3 h ago", "2 d ago", then the date.
export function timeAgo(value: string) {
  const seconds = (Date.now() - new Date(value).getTime()) / 1000
  if (seconds < 60) return "just now"
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} h ago`
  if (seconds < 7 * 86400) return `${Math.floor(seconds / 86400)} d ago`
  return new Date(value).toLocaleDateString()
}

// "paddle-boards" -> "Paddle boards"
export function humanize(value: string) {
  const text = value.replaceAll("-", " ")
  return text.charAt(0).toUpperCase() + text.slice(1)
}
