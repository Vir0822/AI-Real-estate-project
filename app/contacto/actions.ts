"use server"

import { createHmac } from "node:crypto"
import { headers } from "next/headers"
import { z } from "zod"
import { securityEvent } from "@/lib/server/security-log"
import { contactSchema } from "@/lib/contact/contact-schema"
import { describeError } from "@/lib/server/describe-error"
import { checkRateLimit, getClientIp, retryAfterMinutes } from "@/lib/server/rate-limit"
import { isSameOriginRequest } from "@/lib/server/request-origin"
import { beginSend, finishSend } from "@/lib/server/send-once"
import { getPropertyById } from "@/mocks/properties"

export interface ContactFormState {
  status: "idle" | "success" | "error"
  message: string
  fieldErrors?: Record<string, string[] | undefined>
}

/**
 * Messages per day from everybody together: the per-visitor limit alone can be dodged by rotating addresses,
 * filling the inbox and using up the automation's quota. If Redis fails it counts in memory instead of
 * closing, unlike the assistant's budget: losing a real message is worse than letting some spam through.
 */
const GLOBAL_DAILY_LIMIT = { maxRequests: 100, windowMs: 24 * 60 * 60 * 1000 }

const GENERIC_ERROR = "No pudimos enviar tu mensaje. Inténtalo de nuevo más tarde."
const ALREADY_SENDING = "Tu mensaje ya se está enviando. Espera unos segundos antes de volver a intentarlo."
const SUCCESS_MESSAGE = "¡Gracias por tu mensaje! Un asesor se comunicará contigo muy pronto."

export async function sendContactMessage(
  _prevState: ContactFormState,
  formData: FormData,
): Promise<ContactFormState> {
  const headerList = await headers()
  const ip = getClientIp(headerList)

  if (!isSameOriginRequest(headerList)) {
    securityEvent("origin_rejected", ip, { route: "contact" })
    return { status: "error", message: "Solicitud inválida." }
  }

  // The form always sends a FormData, but this is a public endpoint: anyone can call it with something else.
  if (!(formData instanceof FormData)) return { status: "error", message: "Solicitud inválida." }

  // Honeypot: a hidden field real users never fill in.
  const honeypot = formData.get("company")
  if (typeof honeypot === "string" && honeypot.length > 0) {
    securityEvent("honeypot_triggered", ip)
    // Pretend success so bots don't learn they were caught.
    return { status: "success", message: SUCCESS_MESSAGE }
  }

  const { allowed, retryAfterMs } = await checkRateLimit(`contact:${ip}`)
  if (!allowed) {
    securityEvent("rate_limited", ip, { route: "contact" })
    return { status: "error", message: `Demasiados intentos. Prueba de nuevo en ${retryAfterMinutes(retryAfterMs)} minuto(s).` }
  }

  // A field the form didn't send comes back as null, which the schema reads as invalid, not as missing:
  // propertyId only exists when the visitor came from a property, so without this every plain message failed.
  const field = (name: string) => formData.get(name) ?? undefined
  const parsed = contactSchema.safeParse({
    name: field("name"),
    email: field("email"),
    phone: field("phone"),
    message: field("message"),
    propertyId: field("propertyId"),
  })

  if (!parsed.success) {
    return {
      status: "error",
      message: "Revisa los datos ingresados.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    }
  }

  const { name, email, phone = "", message } = parsed.data
  // The id comes from a hidden field anyone can edit: only one that is really in the catalog reaches the
  // advisor. An unknown one is dropped, not refused, so a stale link never costs a real message.
  const propertyId = getPropertyById(parsed.data.propertyId ?? "")?.id ?? ""

  // The Make scenario behind this webhook receives this JSON and sends the email.
  const webhookUrl = process.env.CONTACT_WEBHOOK_URL
  // Required: without it, anyone who learns the webhook URL can send fake contact emails through it.
  const webhookSecret = process.env.CONTACT_WEBHOOK_SECRET

  if (!webhookUrl?.startsWith("https://") || !webhookSecret) {
    console.error("Contact form misconfigured: missing CONTACT_WEBHOOK_URL (https) or CONTACT_WEBHOOK_SECRET")
    return { status: "error", message: GENERIC_ERROR }
  }

  const body = JSON.stringify({ name, email, phone, message, propertyId })
  // The form's own lock lives in the browser, where it can be skipped, and a retry after a dropped connection
  // may repeat a message that did arrive: either way the advisor gets it once.
  const sendStatus = await beginSend(body)
  if (sendStatus === "sent") return { status: "success", message: SUCCESS_MESSAGE }
  if (sendStatus === "sending") return { status: "error", message: ALREADY_SENDING }

  // Counted only for messages about to be sent, so junk submissions don't use up everybody's share.
  const globalLimit = await checkRateLimit("contact-global", GLOBAL_DAILY_LIMIT)
  if (!globalLimit.allowed) {
    securityEvent("rate_limited", ip, { route: "contact", scope: "global" })
    await finishSend(body, false)
    return { status: "error", message: GENERIC_ERROR }
  }

  const timestamp = Date.now().toString()
  const signature = createHmac("sha256", webhookSecret).update(["contact:v1", timestamp, propertyId, phone, email, name, message].join("\n")).digest("hex")

  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-webhook-timestamp": timestamp,
        "x-webhook-signature": signature,
      },
      body,
      // A redirect would resend the visitor's data to whatever address it names.
      redirect: "error",
      // A hung webhook must not leave the visitor stuck on "Enviando...".
      signal: AbortSignal.timeout(10_000),
    })

    if (!response.ok) {
      // Status only: the response body belongs to a third party and may echo the visitor's data.
      console.error("Contact webhook error", response.status)
      await finishSend(body, false)
      return { status: "error", message: GENERIC_ERROR }
    }
  } catch (error) {
    console.error("Contact webhook request failed", describeError(error))
    await finishSend(body, false)
    return { status: "error", message: GENERIC_ERROR }
  }

  await finishSend(body, true)
  return { status: "success", message: SUCCESS_MESSAGE }
}
