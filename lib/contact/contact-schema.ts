import { z } from "zod"

// These fields end up in an email built by the Make scenario (name typically in the subject): line
// breaks there allow header injection (e.g. a forged "Bcc:"), and markup allows HTML injection.
const SINGLE_LINE_NO_MARKUP = /^[^\p{Cc}<>]*$/u
// The message may span several lines, but no other control characters.
const NO_CONTROL_CHARS_EXCEPT_NEWLINES = /^[^\x00-\x08\x0B\x0C\x0E-\x1F\x7F]*$/
// How every HTML tag, closing tag or comment starts. A lone "<" is fine ("presupuesto < 5 millones").
const HTML_TAG_START = /<[a-z/!?]/i

export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Escribe tu nombre completo.")
    .max(80, "El nombre es demasiado largo.")
    .regex(SINGLE_LINE_NO_MARKUP, "El nombre contiene caracteres inválidos."),
  email: z.string().trim().toLowerCase().email("Escribe un email válido.").max(254),
  phone: z
    .string()
    .trim()
    .max(30, "El teléfono es demasiado largo.")
    .regex(/^[0-9+\- ()]*$/, "El teléfono contiene caracteres inválidos.")
    .optional()
    .or(z.literal("")),
  message: z
    .string()
    .trim()
    .min(10, "Cuéntanos un poco más (mínimo 10 caracteres).")
    .max(2000, "El mensaje es demasiado largo (máximo 2000 caracteres).")
    .regex(NO_CONTROL_CHARS_EXCEPT_NEWLINES, "El mensaje contiene caracteres inválidos.")
    .refine((message) => !HTML_TAG_START.test(message), "El mensaje no puede contener etiquetas HTML."),
  propertyId: z
    .string()
    .trim()
    .max(20)
    .regex(/^[A-Za-z0-9-]*$/, "Propiedad inválida.")
    .optional()
    .or(z.literal("")),
})
