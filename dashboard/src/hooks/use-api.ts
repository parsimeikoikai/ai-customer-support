import { useCallback, useEffect, useState } from "react"
import { api } from "@/lib/api"

// Load a GET endpoint, with loading and error state, and a reload function.
export function useApi<T>(path: string) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(true)

  const reload = useCallback(async () => {
    setLoading(true)
    try {
      setData(await api<T>(path))
      setError("")
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }, [path])

  useEffect(() => {
    reload()
  }, [reload])

  return { data, setData, error, loading, reload }
}
