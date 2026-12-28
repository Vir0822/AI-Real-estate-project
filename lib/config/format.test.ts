import { describe, expect, it } from "vitest"
import { formatCount, formatCurrency, formatInteger, formatPercent, formatPrice, formatScore, normalizeText } from "@/lib/config/format"

describe("formatPrice", () => {
  it("rounds to whole numbers, no decimals", () => {
    // [.,]\d{2}(?!\d) would be the decimal part; a thousands comma (e.g. "1,235") still has
    // one more digit after it, so the negative lookahead avoids a false positive on that.
    expect(formatPrice({ price: 1234.56, currency: "MXN" })).not.toMatch(/[.,]\d{2}(?!\d)/)
  })
})

describe("formatCurrency", () => {
  it("shows pesos with a bare $ and thousands commas, as on Mexican listings", () => {
    expect(formatCurrency(5_380_000, "MXN")).toBe("$5,380,000")
  })
})

describe("formatCount", () => {
  it("uses the singular for exactly one and the plural otherwise", () => {
    expect(formatCount(1, "baño", "baños")).toBe("1 baño")
    expect(formatCount(2, "baño", "baños")).toBe("2 baños")
    expect(formatCount(0, "estacionamiento", "estacionamientos")).toBe("0 estacionamientos")
  })
})

describe("formatInteger", () => {
  it("rounds to a whole number without separators", () => {
    expect(formatInteger(41.6)).toBe("42")
    expect(formatInteger(1234.4)).toBe("1234")
  })
})

describe("formatPercent", () => {
  it("shows one decimal, with a + only for a positive difference", () => {
    expect(formatPercent(6.94)).toBe("6.9%")
    expect(formatPercent(12, { signed: true })).toBe("+12.0%")
    expect(formatPercent(-3.25, { signed: true })).toMatch(/^-3\.[23]%$/)
  })
})

describe("normalizeText", () => {
  it("ignores accents, capitals and outer spaces", () => {
    expect(normalizeText("  CANCÚN ")).toBe(normalizeText("cancun"))
  })
})

describe("formatScore", () => {
  it("shows the score with its label, or that it doesn't apply (land)", () => {
    expect(formatScore({ investmentScore: 81, scoreLabel: "Excelente" })).toBe("81 · Excelente")
    expect(formatScore({ investmentScore: null, scoreLabel: null })).toBe("No aplica")
  })
})
