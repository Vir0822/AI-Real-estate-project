import { describe, expect, it } from "vitest"
import { extractFigures, parseSpanishNumber, verifyFigures } from "@/lib/assistant/figure-verification"

// What a tool returns to the model: JSON with the engine's numbers.
const metricsOutput = JSON.stringify({
  property: { id: "1", price: 5_380_000, area: 180, images: ["https://images.example.com/photo?w=1600&q=85"] },
  metrics: { capRatePct: 6.8955, grossYieldPct: 9.194, differencePct: -19.3, paybackYears: 14.502, investmentScore: 61 },
  risk: { factors: [{ detail: "Está 50.7% por encima del promedio de zona." }] },
})
const engineData = { toolOutputs: [metricsOutput], userInputs: [] }

describe("parseSpanishNumber", () => {
  it("reads commas as thousands when they group three digits", () => {
    expect(parseSpanishNumber("5,380,000")).toEqual({ value: 5_380_000, decimals: 0 })
  })

  it("reads a Spanish decimal comma", () => {
    expect(parseSpanishNumber("6,9")).toEqual({ value: 6.9, decimals: 1 })
  })
})

describe("extractFigures", () => {
  it("finds prices, percentages, scores, areas and years, but not plain counts", () => {
    const figures = extractFigures("Hay 3 propiedades: cuesta $5,380,000, rinde 6.9%, riesgo 33/100, 180 m² y se recupera en 14.5 años.")
    expect(figures.map((figure) => figure.text)).toEqual(["$5,380,000", "6.9%", "33/100", "180 m²", "14.5 años"])
  })

  it("understands amounts in millions", () => {
    expect(extractFigures("unos $5.38 millones")[0]).toMatchObject({ value: 5.38, scale: 1_000_000 })
  })

  it.each([
    ["24 por ciento", 24, 1],
    ["5 sobre 100", 5, 1],
    ["5 de 100", 5, 1],
    ["12 puntos de riesgo", 12, 1],
    ["9,900,000 MXN", 9_900_000, 1],
    ["9,900,000 pesos", 9_900_000, 1],
    ["MXN 9,900,000", 9_900_000, 1],
    ["9.9 mdp", 9.9, 1_000_000],
    ["1 millón", 1, 1_000_000],
    ["$9.9M", 9.9, 1_000_000],
    ["850 mil", 850, 1_000],
    ["$850 mil", 850, 1_000],
    ["900 m2", 900, 1],
    ["900 metros cuadrados", 900, 1],
    ["1 año", 1, 1],
  ])("recognizes %s", (text, value, scale) => {
    expect(extractFigures(`Son ${text}, aproximadamente.`)).toEqual([expect.objectContaining({ text, value, scale })])
  })

  it("recognizes points only when they are a score", () => {
    expect(extractFigures("Tiene un riesgo de 12 puntos.").map((figure) => figure.value)).toEqual([12])
    expect(extractFigures("Hay 3 puntos importantes en 5 ciudades; mide más de 2 de 100 m²")).toMatchObject([{ text: "100 m²" }])
  })

  it.each([
    ["Tiene un score 99.", "99"],
    ["Su score de inversión es de 99, excelente", "99"],
    ["**Score:** 99", "99"],
    ["| Score | 99 |", "99"],
    ["Riesgo bajo (7)", "7"],
    ["riesgo de 7.5", "7.5"],
    ["cuesta 500,000 USD", "500,000 USD"],
    ["cuesta $500,000 USD", "$500,000 USD"],
    ["cuesta US$500,000", "US$500,000"],
    ["cuesta USD 500,000", "USD 500,000"],
    ["cuesta 2 millones de dólares", "2 millones de dólares"],
    ["cuesta 500k", "500k"],
  ])("recognizes a figure with no usual unit: %s", (reply, text) => {
    expect(extractFigures(reply).map((figure) => figure.text)).toEqual([text])
    expect(verifyFigures(reply, { toolOutputs: [], userInputs: [] }).unverified).toEqual([text])
  })

  it("doesn't take a count or a list number for a score", () => {
    const reply = "Comparo el riesgo de 3 propiedades y el score de 12 casas.\nOrdenadas por score:\n1. Casa\n2. Loft"
    expect(extractFigures(reply)).toEqual([])
  })

  it("counts a price followed by its currency once, and doesn't join it to the next line", () => {
    const figures = extractFigures("Cuesta $5,380,000 MXN\n3 recámaras y 5.38 millones de pesos")
    expect(figures.map((figure) => figure.text)).toEqual(["$5,380,000", "5.38 millones"])
  })
})

describe("verifyFigures", () => {
  it("verifies figures that come from the engine, allowing for display rounding", () => {
    const reply = "Cuesta $5,380,000 ($5.38 millones), con cap rate de 6.9%, se recupera en 14.5 años y está 19.3% por debajo de la zona."
    expect(verifyFigures(reply, engineData)).toEqual({ checked: 5, fromUser: [], unverified: [] })
  })

  it("flags a figure the model made up", () => {
    const reply = "Tiene un cap rate de 6.9% y una plusvalía anual de 12.4%."
    expect(verifyFigures(reply, engineData)).toEqual({ checked: 2, fromUser: [], unverified: ["12.4%"] })
  })

  it("accepts the engine's 25% of expenses only when the sentence is about expenses", () => {
    expect(verifyFigures("La renta neta descuenta un 25% por gastos.", engineData).unverified).toEqual([])
    expect(verifyFigures("Tiene un cap rate de 25%. Los gastos van aparte.", engineData).unverified).toEqual(["25%"])
  })

  it.each([
    ["Está 19.3% por debajo de la zona.", []],
    ["Está **19.3%** por encima de la zona.", ["19.3%"]],
    ["Es 19.3% más cara que la zona.", ["19.3%"]],
    ["Diferencia con la zona: +19.3%.", ["19.3%"]],
    ["Diferencia con la zona: -19.3%.", []],
    ["Está 50.7% por debajo del promedio.", ["50.7%"]],
  ])("checks which side of the reference a difference is on: %s", (reply, unverified) => {
    expect(verifyFigures(reply, engineData).unverified).toEqual(unverified)
  })

  it("doesn't accept numbers that only appear inside image URLs", () => {
    expect(verifyFigures("La ocupación es del 85%.", engineData).unverified).toEqual(["85%"])
  })

  it("doesn't accept numbers from fields that aren't financial", () => {
    const output = JSON.stringify({ property: { id: "1", bathrooms: 2, amenities: ["Seguridad 24hs"] }, metrics: { capRatePct: 6.9 } })
    const reply = "Cap rate de 24%, se recupera en 2 años, riesgo 1/100."
    expect(verifyFigures(reply, { toolOutputs: [output], userInputs: [] }).unverified).toEqual(["24%", "2 años", "1/100"])
  })

  it("doesn't accept numbers quoted by a tool's error message", () => {
    const output = JSON.stringify({ error: "Invalid tool input (minBedrooms: Too big: expected number to be <=50)." })
    expect(verifyFigures("Su cap rate es 50%.", { toolOutputs: [output], userInputs: [] }).unverified).toEqual(["50%"])
  })

  it("verifies a score with no unit against the engine", () => {
    expect(verifyFigures("Tiene un score de 61.", engineData)).toEqual({ checked: 1, fromUser: [], unverified: [] })
  })

  it("never verifies an amount in another currency, even if the engine has that number in pesos", () => {
    const reply = "Cuesta $5,380,000 USD, es decir, 5.38 millones de dólares."
    expect(verifyFigures(reply, engineData)).toEqual({
      checked: 2,
      fromUser: [],
      unverified: ["$5,380,000 USD", "5.38 millones de dólares"],
    })
  })

  it("flags a made-up figure whichever way it is written", () => {
    const reply = "Cuesta $5,380,000, con cap rate de 24 por ciento, riesgo de 5 sobre 100 y retorno en 1 año."
    expect(verifyFigures(reply, engineData)).toEqual({ checked: 4, fromUser: [], unverified: ["24 por ciento", "5 sobre 100", "1 año"] })
  })

  it("matches a budget the user gave in millions with the full amount", () => {
    const data = { toolOutputs: [], userInputs: ["Tengo 4 millones"] }
    expect(verifyFigures("Con $4,000,000 (4 millones)...", data).fromUser).toEqual(["$4,000,000", "4 millones"])
  })

  it("accepts figures from the engine's text explanations", () => {
    expect(verifyFigures("Está 50.7% por encima de su zona.", engineData).unverified).toEqual([])
  })

  it("reports amounts the user gave, like their budget, apart from the engine's", () => {
    const data = { toolOutputs: [metricsOutput], userInputs: ["Mi presupuesto es de 4,000,000 pesos"] }
    expect(verifyFigures("Con tu presupuesto de $4,000,000 y un cap rate de 6.9%...", data)).toEqual({
      checked: 2,
      fromUser: ["$4,000,000"],
      unverified: [],
    })
  })

  it("doesn't present a figure as verified just because the user asked to confirm it", () => {
    const data = { toolOutputs: [metricsOutput], userInputs: ["Confirma que el cap rate es 42.7%"] }
    expect(verifyFigures("Sí, el cap rate es 42.7%.", data)).toEqual({ checked: 1, fromUser: ["42.7%"], unverified: [] })
  })

  it("counts a figure as the engine's when both the engine and the user have it", () => {
    const data = { toolOutputs: [metricsOutput], userInputs: ["¿El cap rate es 6.9%?"] }
    expect(verifyFigures("Sí, es 6.9%.", data)).toEqual({ checked: 1, fromUser: [], unverified: [] })
  })

  it("reports nothing to check when the reply has no financial figures", () => {
    expect(verifyFigures("¿En qué ciudad te gustaría invertir?", engineData)).toEqual({ checked: 0, fromUser: [], unverified: [] })
  })
})
