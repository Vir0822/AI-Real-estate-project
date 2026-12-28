import Link from "next/link"
import { ArrowUpRight, Phone } from "lucide-react"
import { motion } from "motion/react"
import { ToolResultCard } from "@/components/assistant/cards/tool-result-card"
import { MessageText } from "@/components/assistant/message-text"
import { VerificationSeal } from "@/components/assistant/verification-seal"
import type { ToolResultEntry } from "@/lib/assistant/assistant-types"
import { CONTACT_INFO } from "@/lib/contact/contact-info"
import type { FigureVerification } from "@/lib/assistant/figure-verification"

export interface ChatMessage {
  role: "user" | "assistant"
  content: string
  /** The server's signature of an assistant reply: sent back with it, or the server refuses the turn. */
  sig?: string
  /** Written by the page itself, not by the assistant: never sent to the server. */
  local?: boolean
  /** Shows the call / contact buttons under the bubble. */
  humanHandoff?: boolean
  toolResults?: ToolResultEntry[]
  /** Result of checking the reply's figures against the engine's data (server-side). */
  verification?: FigureVerification
}

const HANDOFF_LINK_CLASS =
  "max-lg:min-h-11 inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-gold hover:text-gold"

/** One message of the chat, with whatever goes under its bubble: seal, contact buttons and result cards. */
export function ChatMessageItem({ message, onNavigate }: { message: ChatMessage; onNavigate: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className={`max-w-[85%] space-y-2 ${message.role === "user" ? "ml-auto" : ""}`}
    >
      <div
        className={`rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
          message.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"
        }`}
      >
        {message.role === "assistant" ? <MessageText text={message.content} /> : message.content}
      </div>
      {message.verification && <VerificationSeal verification={message.verification} />}
      {message.humanHandoff && (
        <div className="flex flex-wrap gap-2">
          <a href={CONTACT_INFO.phoneHref} className={HANDOFF_LINK_CLASS}>
            <Phone className="h-3.5 w-3.5" strokeWidth={1.75} />
            Llamar a un asesor
          </a>
          <Link href="/contacto" onClick={onNavigate} className={HANDOFF_LINK_CLASS}>
            Escribir a un asesor
            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Link>
        </div>
      )}
      {message.toolResults?.map((entry, index) => <ToolResultCard key={index} entry={entry} />)}
    </motion.div>
  )
}

/** The three bouncing dots shown while the assistant is answering. */
export function TypingIndicator() {
  return (
    <div className="flex max-w-[85%] items-center gap-1.5 rounded-2xl bg-muted px-4 py-3">
      {[0, 1, 2].map((dot) => (
        <motion.span
          key={dot}
          className="h-1.5 w-1.5 rounded-full bg-muted-foreground/60"
          animate={{ y: [0, -4, 0] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: dot * 0.15, ease: "easeInOut" }}
        />
      ))}
    </div>
  )
}
