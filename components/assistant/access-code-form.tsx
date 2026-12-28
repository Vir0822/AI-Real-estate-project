"use client"

import { useRef, useState, type SubmitEvent } from "react"
import { KeyRound } from "lucide-react"
import { Button } from "@/components/ui/button"

/** Shared by the access-code field and the chat input, so both look the same. */
export const CHAT_INPUT_CLASS =
  "max-lg:min-h-11 min-w-0 h-10 flex-1 rounded-full border border-border bg-background px-4 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"

/** Shown instead of the chat input until the visitor enters the access code (see lib/server/assistant-access.ts). */
export function AccessCodeForm({ onGranted }: { onGranted: () => void }) {
  const [code, setCode] = useState("")
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  /** Locks at once, unlike `sending` (next render): a repeated submit would use up two of the few attempts. */
  const sendingRef = useRef(false)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!code.trim() || sendingRef.current) return
    sendingRef.current = true
    setSending(true)
    setError(null)
    try {
      const response = await fetch("/api/assistant/access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      })
      const data: { status?: unknown; error?: unknown } = await response.json().catch(() => ({}))
      if (response.ok && data.status === "granted") {
        onGranted()
        return
      }
      setError(typeof data.error === "string" ? data.error : "No pudimos comprobar la clave. Inténtalo de nuevo.")
      setCode("")
    } catch {
      setError("No pudimos conectar con el asistente. Revisa tu conexión.")
    } finally {
      sendingRef.current = false
      setSending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2 border-t border-border p-3">
      <p className="flex items-start gap-1.5 px-1 text-xs text-muted-foreground">
        <KeyRound className="mt-px h-3.5 w-3.5 shrink-0 text-gold" strokeWidth={1.75} />
        El asistente usa IA de pago, así que pide una clave de acceso. El resto del sitio es libre.
      </p>
      <div className="flex items-center gap-2">
        <input
          type="password"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          maxLength={200}
          autoComplete="current-password"
          aria-label="Clave de acceso del asistente"
          placeholder="Clave de acceso"
          className={CHAT_INPUT_CLASS}
        />
        <Button type="submit" disabled={sending || !code.trim()}>
          Entrar
        </Button>
      </div>
      {error && (
        <p role="alert" className="px-1 text-xs text-destructive">
          {error}
        </p>
      )}
    </form>
  )
}
