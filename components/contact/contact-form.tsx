"use client"

import { useActionState, useRef, useState, useTransition, type SubmitEvent } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { CheckCircle2, Loader2 } from "lucide-react"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { sendContactMessage, type ContactFormState } from "@/app/contacto/actions"
import { contactSchema } from "@/lib/contact/contact-schema"
import { getPropertyById } from "@/mocks/properties"
import { Reveal } from "@/components/motion/reveal"

const initialState: ContactFormState = { status: "idle", message: "" }

/** The request failed on the way: the message may or may not have arrived, so it doesn't claim either. */
const CONNECTION_ERROR: ContactFormState = {
  status: "error",
  message: "No pudimos confirmar el envío. Revisa tu conexión e inténtalo de nuevo: lo que escribiste sigue aquí.",
}

type FieldErrors = ContactFormState["fieldErrors"]

/**
 * Reads ?propiedad= in the browser so /contacto can stay a static, prefetchable page. Anyone can write that
 * link, so an id that isn't in the catalog is ignored: in the hidden field it would block the form for good.
 */
export function ContactFormFromUrl() {
  const propertyId = getPropertyById(useSearchParams().get("propiedad") ?? "")?.id
  return <ContactForm propertyId={propertyId} />
}

export function ContactForm({ propertyId }: { propertyId?: string }) {
  // Only for a submit before JS loads; after that, handleSubmit calls the action itself.
  const [noScriptState, formAction] = useActionState(sendContactMessage, initialState)
  const [sentState, setSentState] = useState<ContactFormState>()
  const [pending, startSending] = useTransition()
  const state = sentState ?? noScriptState
  const [clientErrors, setClientErrors] = useState<FieldErrors>()
  // Locks at once, unlike `pending`, which only changes on the next render: two submits in the same instant
  // would send the message twice.
  const submittingRef = useRef(false)

  // Once hydrated, submit through onSubmit: React 19 resets uncontrolled fields after a <form action> runs,
  // errors included, which would wipe what the user typed. Calling the action here also lets a dropped
  // connection be caught: through useActionState it would replace the page with the error screen.
  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submittingRef.current) return

    const form = event.currentTarget
    const formData = new FormData(form)
    // Same schema as the server: instant feedback here, the server still re-validates everything.
    const parsed = contactSchema.safeParse(Object.fromEntries(formData))
    if (!parsed.success) {
      const errors = z.flattenError(parsed.error).fieldErrors
      setClientErrors(errors)
      const firstInvalid = Object.keys(errors)[0]
      form.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus()
      return
    }

    setClientErrors(undefined)
    submittingRef.current = true
    startSending(async () => {
      try {
        setSentState(await sendContactMessage(initialState, formData))
      } catch {
        setSentState(CONNECTION_ERROR)
      } finally {
        submittingRef.current = false
      }
    })
  }

  if (state.status === "success") {
    return (
      <Reveal className="flex flex-col items-center gap-3 rounded-3xl border border-border bg-accent/40 p-8 text-center">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary">
          <CheckCircle2 className="h-5 w-5 text-primary-foreground" />
        </span>
        <p className="font-heading text-lg">¡Gracias por tu mensaje!</p>
        <p className="text-sm text-muted-foreground">{state.message}</p>
      </Reveal>
    )
  }

  const fieldErrors = clientErrors ?? state.fieldErrors
  // Only these fields show their error under them; anything else (a hidden field) needs the general message.
  const visibleFieldError = ["name", "phone", "email", "message"].some((name) => fieldErrors?.[name])

  return (
    <form action={formAction} onSubmit={handleSubmit} className="space-y-5" noValidate>
      {/* Honeypot field: hidden from humans, bots tend to fill every input. */}
      <div className="absolute left-[-9999px] top-auto h-0 w-0 overflow-hidden" aria-hidden="true">
        <label htmlFor="company">No completar este campo</label>
        <input id="company" name="company" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      {propertyId && <input type="hidden" name="propertyId" value={propertyId} />}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="name">Nombre</Label>
          <Input
            id="name"
            name="name"
            placeholder="Tu nombre"
            autoComplete="name"
            maxLength={80}
            required
            aria-invalid={!!fieldErrors?.name}
            aria-describedby={fieldErrors?.name ? "name-error" : undefined}
          />
          {fieldErrors?.name && <p id="name-error" className="text-xs text-destructive">{fieldErrors.name[0]}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Teléfono</Label>
          <Input
            id="phone"
            name="phone"
            type="tel"
            placeholder="+52 55 ..."
            autoComplete="tel"
            maxLength={30}
            aria-invalid={!!fieldErrors?.phone}
            aria-describedby={fieldErrors?.phone ? "phone-error" : undefined}
          />
          {fieldErrors?.phone && <p id="phone-error" className="text-xs text-destructive">{fieldErrors.phone[0]}</p>}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          placeholder="tu@email.com"
          autoComplete="email"
          maxLength={254}
          required
          aria-invalid={!!fieldErrors?.email}
          aria-describedby={fieldErrors?.email ? "email-error" : undefined}
        />
        {fieldErrors?.email && <p id="email-error" className="text-xs text-destructive">{fieldErrors.email[0]}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="message">Mensaje</Label>
        <Textarea
          id="message"
          name="message"
          placeholder="Cuéntanos qué estás buscando..."
          rows={5}
          maxLength={2000}
          required
          aria-invalid={!!fieldErrors?.message}
          aria-describedby={fieldErrors?.message ? "message-error" : undefined}
        />
        {fieldErrors?.message && <p id="message-error" className="text-xs text-destructive">{fieldErrors.message[0]}</p>}
      </div>

      {state.status === "error" && !visibleFieldError && (
        <p role="alert" className="text-sm text-destructive">{state.message}</p>
      )}

      <Button type="submit" disabled={pending} className="w-full sm:w-auto">
        {pending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Enviando...
          </>
        ) : (
          "Enviar mensaje"
        )}
      </Button>

      <p className="text-xs text-muted-foreground">
        Usaremos tus datos solo para responder a tu mensaje. Se envían a través de Make y Gmail.{" "}
        <Link href="/privacidad" className="underline underline-offset-4 hover:text-foreground">
          Aviso de privacidad
        </Link>
      </p>
    </form>
  )
}
