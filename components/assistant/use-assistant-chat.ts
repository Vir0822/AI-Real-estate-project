import { useRef, useState } from "react"
import type { ChatMessage } from "@/components/assistant/chat-message"
import { isFigureVerification } from "@/components/assistant/verification-seal"
import { MAX_CHAT_TURNS } from "@/lib/config/limits"
import type { AccessStatus } from "@/lib/server/assistant-access"

const GREETING: ChatMessage = {
  role: "assistant",
  local: true,
  content:
    "¡Hola! Soy el Analista Patrimonial de AI Real Estate. Pregúntame sobre cualquier propiedad del catálogo: rentabilidad, comparaciones o recomendaciones.",
}

const HUMAN_HANDOFF: ChatMessage = {
  role: "assistant",
  local: true,
  humanHandoff: true,
  content:
    "Y si en algún momento prefieres hablar con una persona, un asesor te atiende de inmediato: llámanos o escríbenos y te contactamos.",
}

/** "checking" until the server says whether this visitor holds a valid pass (see lib/server/assistant-access.ts). */
type Access = "checking" | AccessStatus

/** The chat's state and its calls to the server; assistant-panel.tsx only draws it. */
export function useAssistantChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING, HUMAN_HANDOFF])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [access, setAccess] = useState<Access>("checking")
  /** For the element that scrolls the messages. */
  const scrollRef = useRef<HTMLDivElement>(null)
  /** Locks at once, unlike `loading`, which only changes on the next render: two submits in the same instant would both pass. */
  const sendingRef = useRef(false)

  // Called when the panel opens; asks only once: the pass lives in an HttpOnly cookie this script can't read.
  async function checkAccess() {
    if (access !== "checking") return
    try {
      const response = await fetch("/api/assistant/access")
      const data: { status?: unknown } = await response.json().catch(() => ({}))
      setAccess(data.status === "granted" || data.status === "required" || data.status === "unavailable" ? data.status : "unavailable")
    } catch {
      setAccess("unavailable")
    }
  }

  function scrollToBottom() {
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" })
    })
  }

  async function sendMessage() {
    const text = input.trim()
    if (!text || sendingRef.current) return
    sendingRef.current = true

    const nextMessages = [...messages, { role: "user" as const, content: text }]
    setMessages(nextMessages)
    setInput("")
    setError(null)
    setLoading(true)
    scrollToBottom()

    // The API only reads the last MAX_CHAT_TURNS turns and caps the body size, so sending the whole
    // conversation would eventually get every request rejected. Keep the window starting on a user turn.
    const history = nextMessages.filter((message) => !message.local).slice(-MAX_CHAT_TURNS)
    while (history.length > 1 && history[0].role !== "user") history.shift()

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.map(({ role, content, sig }) => ({ role, content, sig })) }),
      })
      // A proxy/platform error page isn't JSON; don't let that surface as a "connection" problem.
      const data: {
        reply?: unknown
        sig?: unknown
        error?: unknown
        code?: unknown
        toolResults?: ChatMessage["toolResults"]
        verification?: unknown
      } = await response.json().catch(() => ({}))

      if (data.code === "access_required") {
        // The pass expired (or the code changed): ask for the code again and keep what they typed.
        setMessages((current) => current.slice(0, -1))
        setInput(text)
        setAccess("required")
        return
      }

      if (data.code === "conversation_reset") {
        // The history's signatures no longer verify (e.g. after a deploy): start over, keeping what they typed.
        setMessages([GREETING, HUMAN_HANDOFF])
        setInput(text)
        setError(typeof data.error === "string" ? data.error : "La conversación ya no es válida. Empieza una nueva.")
        return
      }

      if (!response.ok || typeof data.reply !== "string") {
        setError(typeof data.error === "string" ? data.error : "El asistente no está disponible en este momento. Inténtalo de nuevo en un rato.")
        return
      }

      const reply = data.reply
      const sig = typeof data.sig === "string" ? data.sig : undefined
      const toolResults = Array.isArray(data.toolResults) ? data.toolResults : undefined
      const verification = isFigureVerification(data.verification) ? data.verification : undefined
      setMessages((current) => [...current, { role: "assistant", content: reply, sig, toolResults, verification }])
    } catch {
      setError("No pudimos conectar con el asistente. Revisa tu conexión.")
    } finally {
      sendingRef.current = false
      setLoading(false)
      scrollToBottom()
    }
  }

  return { messages, input, setInput, loading, error, access, setAccess, scrollRef, checkAccess, sendMessage }
}
