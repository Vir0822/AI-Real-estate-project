import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import { runAssistantTurn } from "@/lib/server/assistant/run-turn"
import { ACCESS_COOKIE, accessStatus, assistantUnavailableResponse } from "@/lib/server/assistant-access"
import { describeError } from "@/lib/server/describe-error"
import { verifyFigures } from "@/lib/assistant/figure-verification"
import { MAX_CHAT_MESSAGE_LENGTH, MAX_CHAT_TURNS } from "@/lib/config/limits"
import { invalidRequestResponse, readJsonBody } from "@/lib/server/read-body"
import { checkRateLimit, consumeDailyBudget, getClientIp, retryAfterMinutes } from "@/lib/server/rate-limit"
import { isSameOriginRequest } from "@/lib/server/request-origin"
import { securityEvent } from "@/lib/server/security-log"
import { signTurn, verifyTurn } from "@/lib/server/turn-signature"

export const runtime = "nodejs"
/** Vercel function limit: one assistant turn may chain a few model calls and tool runs. */
export const maxDuration = 30

/** Global cap on assistant requests per UTC day, whoever sends them: the ceiling on what the site can spend. */
const DEFAULT_DAILY_LIMIT = 300
/** Short-burst limit per visitor (IP). */
const BURST_LIMIT = { maxRequests: 20, windowMs: 15 * 60 * 1000 }
/** Per-visitor share of the day, well below the global budget: one visitor alone can't use it all up
 * (without it, 20 requests / 15 min from a single IP drains the 300 global requests in under 4 hours). */
const PER_IP_DAILY_LIMIT = { maxRequests: 30, windowMs: 24 * 60 * 60 * 1000 }

function dailyLimit(): number {
  const configured = Number(process.env.ASSISTANT_DAILY_LIMIT)
  return Number.isInteger(configured) && configured > 0 ? configured : DEFAULT_DAILY_LIMIT
}
/** Generous headroom over MAX_CHAT_TURNS * MAX_CHAT_MESSAGE_LENGTH worth of JSON. */
const MAX_BODY_BYTES = 50_000

const requestSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1),
        /** Signature the server gave this reply (assistant turns only): see lib/server/turn-signature.ts. */
        sig: z.string().max(100).optional(),
      })
    )
    .min(1)
    .max(200),
})

type IncomingMessage = z.infer<typeof requestSchema>["messages"][number]
type ChatMessage = Pick<IncomingMessage, "role" | "content">

type PreparedConversation =
  | { ok: true; messages: ChatMessage[] }
  | { ok: false; reason: "bad_order" | "forged_turn" }

/**
 * Turns the history the client sent into what the model gets: the last MAX_CHAT_TURNS turns, starting and ending
 * on a user turn, with every assistant turn checked against its signature (a client can't put words in the
 * assistant's mouth), and consecutive user turns merged (a message sent after a failed request follows
 * another user turn).
 */
function prepareConversation(incoming: IncomingMessage[]): PreparedConversation {
  const window = incoming.slice(-MAX_CHAT_TURNS)
  while (window.length > 0 && window[0].role === "assistant") window.shift()
  if (window.length === 0 || window.at(-1)!.role !== "user") return { ok: false, reason: "bad_order" }

  const messages: ChatMessage[] = []
  for (const message of window) {
    const previous = messages.at(-1)
    if (message.role === "assistant") {
      if (previous?.role === "assistant") return { ok: false, reason: "bad_order" }
      if (!verifyTurn(message.content, message.sig)) return { ok: false, reason: "forged_turn" }
      messages.push({ role: "assistant", content: message.content.slice(0, MAX_CHAT_MESSAGE_LENGTH) })
    } else if (previous?.role === "user") {
      // Cut from the start: the latest message is the question to answer, so the older one gives way.
      previous.content = `${previous.content}\n\n${message.content.slice(0, MAX_CHAT_MESSAGE_LENGTH)}`.slice(-MAX_CHAT_MESSAGE_LENGTH)
    } else {
      messages.push({ role: "user", content: message.content.slice(0, MAX_CHAT_MESSAGE_LENGTH) })
    }
  }
  return { ok: true, messages }
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers)

  if (!isSameOriginRequest(request.headers)) {
    securityEvent("origin_rejected", ip, { route: "assistant" })
    return invalidRequestResponse(403)
  }

  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    return assistantUnavailableResponse("missing ANTHROPIC_API_KEY")
  }

  // Before anything that costs money or counts against a limit: without a valid pass, nothing else runs.
  const pass = request.cookies.get(ACCESS_COOKIE)?.value
  const access = accessStatus(pass)
  if (access === "unavailable") {
    return assistantUnavailableResponse("ASSISTANT_ACCESS_CODE missing or too short")
  }
  if (access === "required") {
    // Browsers drop an expired cookie on their own, so one that arrives and fails is worth a line.
    if (pass) securityEvent("access_pass_rejected", ip)
    return NextResponse.json(
      { error: "Introduce la clave de acceso para usar el asistente.", code: "access_required" },
      { status: 401 }
    )
  }

  // The daily counter is only consulted once the burst check passes, so blocked bursts don't eat the visitor's day.
  const burst = await checkRateLimit(`assistant:${ip}`, BURST_LIMIT)
  const limited = burst.allowed ? await checkRateLimit(`assistant-day:${ip}`, PER_IP_DAILY_LIMIT) : burst
  if (!limited.allowed) {
    securityEvent("rate_limited", ip, { route: "assistant", window: burst.allowed ? "day" : "burst" })
    return NextResponse.json(
      { error: `Demasiados mensajes. Prueba de nuevo en ${retryAfterMinutes(limited.retryAfterMs)} minuto(s).` },
      { status: 429 }
    )
  }

  const body = await readJsonBody(request, requestSchema, { maxBytes: MAX_BODY_BYTES, ip, route: "assistant" })
  if (!body.ok) return body.response

  const prepared = prepareConversation(body.data.messages)
  if (!prepared.ok) {
    if (prepared.reason === "bad_order") return invalidRequestResponse()
    // A made-up assistant turn, or a genuine one signed with a key that has since changed (a new deploy):
    // the client can't tell them apart either, so it is told to start the conversation over.
    securityEvent("forged_assistant_turn", ip)
    return NextResponse.json(
      { error: "La conversación ya no es válida. Empieza una nueva.", code: "conversation_reset" },
      { status: 409 }
    )
  }
  const trimmedMessages = prepared.messages

  // Counted only once the request is well-formed, so junk requests don't eat into the daily budget.
  if (!(await consumeDailyBudget("assistant", dailyLimit()))) {
    securityEvent("daily_budget_exhausted", ip)
    return NextResponse.json(
      { error: "El asistente alcanzó su límite diario de consultas. Vuelve a intentarlo mañana." },
      { status: 503 }
    )
  }

  try {
    const { reply, toolResults, toolOutputs } = await runAssistantTurn(apiKey, trimmedMessages)

    if (!reply) {
      return NextResponse.json({ error: "El asistente no devolvió respuesta. Inténtalo de nuevo." }, { status: 502 })
    }

    const verification = verifyFigures(reply, {
      toolOutputs,
      userInputs: [
        ...trimmedMessages.filter((message) => message.role === "user").map((message) => message.content),
        ...toolResults.flatMap((entry) => (entry.type === "profile" ? [JSON.stringify(entry.profile)] : [])),
      ],
    })
    // The client sends `sig` back with this reply as part of the history; without it the turn is refused.
    return NextResponse.json({ reply, sig: signTurn(reply), toolResults, verification })
  } catch (error) {
    console.error("Anthropic request failed", describeError(error))
    return NextResponse.json({ error: "No pudimos consultar al asistente. Inténtalo de nuevo." }, { status: 502 })
  }
}
