import { describe, expect, it } from "vitest"
import { contactSchema } from "@/lib/contact/contact-schema"

describe("contactSchema", () => {
  const valid = {
    name: "Juan Pérez",
    email: "juan@example.com",
    phone: "+52 55 1234 5678",
    message: "Hola, me interesa agendar una visita para este fin de semana.",
    propertyId: "1",
  }

  it("accepts a complete, valid form", () => {
    expect(contactSchema.safeParse(valid).success).toBe(true)
  })

  it("accepts no phone or propertyId, since they're optional", () => {
    const minimal = { name: valid.name, email: valid.email, message: valid.message }
    expect(contactSchema.safeParse(minimal).success).toBe(true)
  })

  it("rejects a name that's too short", () => {
    expect(contactSchema.safeParse({ ...valid, name: "A" }).success).toBe(false)
  })

  it("rejects an invalid email", () => {
    expect(contactSchema.safeParse({ ...valid, email: "no-es-un-email" }).success).toBe(false)
  })

  it("normalizes the email to lowercase", () => {
    const result = contactSchema.safeParse({ ...valid, email: "JUAN@EXAMPLE.COM" })
    expect(result.success).toBe(true)
    if (result.success) expect(result.data.email).toBe("juan@example.com")
  })

  it("rejects a phone number with letters", () => {
    expect(contactSchema.safeParse({ ...valid, phone: "llamame-ya" }).success).toBe(false)
  })

  it("rejects a message that's too short", () => {
    expect(contactSchema.safeParse({ ...valid, message: "hola" }).success).toBe(false)
  })

  it("rejects a message exceeding the 2000 character maximum", () => {
    expect(contactSchema.safeParse({ ...valid, message: "a".repeat(2001) }).success).toBe(false)
  })

  it("accepts accented names and multi-line messages", () => {
    const result = contactSchema.safeParse({ ...valid, name: "María José Núñez", message: "Hola,\r\nquisiera visitar\tla casa." })
    expect(result.success).toBe(true)
  })

  it("rejects line breaks in the name (email header injection)", () => {
    expect(contactSchema.safeParse({ ...valid, name: "Ana\r\nBcc: victima@evil.com" }).success).toBe(false)
  })

  it("rejects HTML markup in the name", () => {
    expect(contactSchema.safeParse({ ...valid, name: "<img src=x onerror=alert(1)>" }).success).toBe(false)
  })

  it.each(['<a href="https://evil.example">Verifica tu cuenta</a>', "Hola a todos </div>", "Hola a todos <!-- x", "Hola <SCRIPT>x"])(
    "rejects HTML markup in the message: %s",
    (message) => {
      expect(contactSchema.safeParse({ ...valid, message }).success).toBe(false)
    }
  )

  it("accepts a < that isn't markup", () => {
    expect(contactSchema.safeParse({ ...valid, message: "Busco algo con precio < 5 millones <3" }).success).toBe(true)
  })

  it("rejects control characters in the message", () => {
    expect(contactSchema.safeParse({ ...valid, message: "Mensaje con un \u0000 caracter nulo" }).success).toBe(false)
  })

  it("rejects a line break in the phone", () => {
    expect(contactSchema.safeParse({ ...valid, phone: "55123\r\n45678" }).success).toBe(false)
  })

  it("rejects a propertyId that isn't a plain id", () => {
    expect(contactSchema.safeParse({ ...valid, propertyId: "1\r\nX-Evil: 1" }).success).toBe(false)
  })
})
