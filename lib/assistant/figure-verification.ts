import { EXPENSE_RATIO } from "@/lib/finance/investment"

/**
 * Checks the financial figures in the assistant's reply against the data it actually had: the tool
 * results of that turn (what the deterministic engine returned) and what the user said (e.g. their
 * budget). A figure that only the user said is reported apart, never as verified: otherwise "confirm the
 * cap rate is 42.7%" would earn the engine's seal. One that is in neither is reported as unverified.
 *
 * Scope: it checks that each figure exists in that data (allowing for display rounding), not that it
 * is attributed to the right property. Only financial figures are checked (prices, %, scores /100,
 * m², years), in the ways they are usually written ("24%", "24 por ciento", "score 85"); plain counts like
 * "3 propiedades" are left alone to avoid false alarms, and so is any other number with no unit or written in
 * words ("un tercio"). An amount in another currency is never the engine's, which only works in pesos.
 */

export interface FigureVerification {
  /** How many financial figures the reply contains. */
  checked: number
  /** The ones only the user said (not in the engine's data), as written in the reply. */
  fromUser: string[]
  /** The ones not found in the engine's data nor in what the user said, as written in the reply. */
  unverified: string[]
}

interface Figure {
  text: string
  value: number
  /** Decimals shown in the reply: the precision the known value is rounded to before comparing. */
  decimals: number
  /** 1, 1,000 for "850 mil" or 1,000,000 for "5.38 millones". */
  scale: number
  direction?: Direction
  /** Whether it is in dollars or euros: the engine only has pesos. */
  foreignCurrency: boolean
  /** Whether its sentence talks about expenses: the only place the engine's expense ratio may be quoted. */
  aboutExpenses: boolean
}

/** Which side of the reference a difference is on: "19% por encima" and "19% por debajo" are opposite claims. */
type Direction = "above" | "below"

interface KnownNumber {
  value: number
  direction?: Direction
}

/** "5,380,000", "6.9" or "6,9". */
const NUMBER = String.raw`\d+(?:,\d{3})+(?:\.\d+)?|\d+(?:[.,]\d+)?`
const MILLIONS = String.raw`mill(?:ones|ón)|mdp\b|MDP\b`
const THOUSANDS = String.raw`mil\b|[kK]\b`
const FOREIGN_CURRENCY = String.raw`USD\b|US\$|EUR\b|€|[Dd][óo]lar(?:es)?\b|[Ee]uros?\b`
const SCORE_WORD = "(?:[Rr]iesgo|[Ss]core|[Pp]untuación|[Pp]untaje)"

/** What may sit between "score" or "riesgo" and its number: "score de inversión: **85**", "riesgo bajo (7)", "| Score | 85 |". */
const SCORE_LEAD_IN = String.raw`${SCORE_WORD}(?:[ \t*:=|(]|de inversión|promedio|total|bajo|moderado|alto|excelente|es|de|del|en|un|una)*[ \t*:=|(]`
/** Things that are counted, so the number before them isn't a score: "el riesgo de 3 propiedades". */
const COUNTED = "(?:propiedad|inmueble|casa|departamento|terreno|oficina|local|loft|opci|factor|punto|ciudad|zona|recámara|baño|mes|día)"

/** What marks a number as a financial figure when no "$" or "MXN" comes before it. */
const UNITS = [
  MILLIONS,
  THOUSANDS,
  String.raw`(?:MXN|pesos)\b`,
  FOREIGN_CURRENCY,
  String.raw`%|por ciento\b|puntos porcentuales\b`,
  // "33/100", "33 sobre 100", "33 de 100" (but not "2 de 100 m²").
  String.raw`(?:\/|sobre|de)\s?100\b(?!\s?m)`,
  // "riesgo de 12 puntos", "12 puntos de riesgo" (but not "3 puntos importantes").
  String.raw`(?<=${SCORE_WORD}[^.\n\d]{0,20}[\d.,]+\s?)puntos\b`,
  String.raw`puntos de ${SCORE_WORD}`,
  String.raw`m²|m2\b|metros cuadrados\b`,
  String.raw`años?\b`,
].join("|")

const FIGURE_PATTERN = new RegExp(
  String.raw`(?:US\$|(?<!\d ?)(?:MXN|USD) ?\$?|\$) ?(?<money>${NUMBER})(?:\s*(?<moneyScale>${MILLIONS}|${THOUSANDS}|M\b))?` +
    String.raw`|(?<plain>${NUMBER})\s?(?<unit>${UNITS})` +
    String.raw`|(?<=${SCORE_LEAD_IN})(?<score>${NUMBER})(?![.,]?\d|\s+${COUNTED})`,
  "g"
)

const FOREIGN_BEFORE = /^US/
const FOREIGN_AFTER = new RegExp(String.raw`^\s*(?:de )?(?:${FOREIGN_CURRENCY})`)
const FOREIGN_UNIT = new RegExp(`^(?:${FOREIGN_CURRENCY})$`)
const ABOVE_AFTER = /^\**\s*(?:por encima|por arriba|más car[oa]s?\b|superior\b|de sobreprecio)/i
const BELOW_AFTER = /^\**\s*(?:por debajo|por abajo|más (?:barat|económic)[oa]s?\b|inferior\b|de descuento)/i
const EXPENSE_WORDS = /gasto|mantenimiento|vacancia|impuesto/i

/** The side the text gives to the number between `start` and `end`: the words after it or, failing that, its sign. */
function directionAt(text: string, start: number, end: number): Direction | undefined {
  const after = text.slice(end, end + 40)
  if (ABOVE_AFTER.test(after)) return "above"
  if (BELOW_AFTER.test(after)) return "below"
  // A sign on its own: not the dash of a range ("5-10%").
  const sign = /(?:^|[\s(*])([+\-−])$/.exec(text.slice(Math.max(0, start - 2), start))?.[1]
  if (!sign) return undefined
  return sign === "+" ? "above" : "below"
}

/** The sentence around a position. A dot between digits ("6.9") doesn't end it. */
function sentenceAt(text: string, index: number): string {
  let start = 0
  for (const { index: breakAt } of text.matchAll(/[.!?](?=\s)|\n/g)) {
    if (breakAt >= index) return text.slice(start, breakAt)
    start = breakAt + 1
  }
  return text.slice(start)
}

function scaleOf(unit: string | undefined): number {
  if (unit && /^(?:mil|k)$/i.test(unit)) return 1_000
  return unit && /^(?:mill|mdp|MDP|M$)/.test(unit) ? 1_000_000 : 1
}

/** Parses "5,380,000", "6.9" or "6,9" (Spanish decimal comma). Groups of three after a comma are thousands. */
export function parseSpanishNumber(raw: string): { value: number; decimals: number } {
  const normalized = /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(raw) ? raw.replace(/,/g, "") : raw.replace(",", ".")
  const decimals = normalized.includes(".") ? normalized.split(".")[1].length : 0
  return { value: Number(normalized), decimals }
}

export function extractFigures(text: string): Figure[] {
  return [...text.matchAll(FIGURE_PATTERN)].map((match) => {
    const { money, moneyScale, plain, unit, score } = match.groups!
    const currencyAfter = FOREIGN_AFTER.exec(text.slice(match.index + match[0].length))?.[0] ?? ""
    return {
      text: (match[0] + currencyAfter).trim(),
      ...parseSpanishNumber(money ?? plain ?? score),
      scale: scaleOf(moneyScale ?? unit),
      direction: directionAt(text, match.index, match.index + match[0].length),
      foreignCurrency: currencyAfter !== "" || FOREIGN_BEFORE.test(match[0]) || (unit !== undefined && FOREIGN_UNIT.test(unit)),
      aboutExpenses: EXPENSE_WORDS.test(sentenceAt(text, match.index)),
    }
  })
}

interface KnownData {
  /** Raw results of the engine's tools, as sent to the model (JSON strings). */
  toolOutputs: string[]
  /** What the user said: their messages and saved profile. "5,000,000" is one number here. */
  userInputs: string[]
}

/**
 * Fields whose numbers aren't financial: "24hs" security or 2 bathrooms must not vouch for a 24% yield or 2 years.
 * Nor must an error: a rejected input quotes the limit it broke ("expected number to be <=50"), not engine data.
 */
const NON_FINANCIAL_KEYS = new Set(["error", "sampleSize", "id", "title", "address", "neighborhood", "amenities", "bedrooms", "bathrooms", "parking"])

/** Fields whose sign says on which side of the price reference a property is. */
const SIGNED_KEYS = new Set(["differencePct", "vsMarketPct"])

/** Numbers in a tool result: numeric values, plus numbers inside its texts (e.g. risk details), skipping URLs. */
function numbersInToolOutput(output: string): KnownNumber[] {
  let parsed: unknown
  try {
    parsed = JSON.parse(output)
  } catch {
    return []
  }
  const found: KnownNumber[] = []
  const walk = (value: unknown, key?: string) => {
    if (typeof value === "number")
      found.push({ value, direction: key && SIGNED_KEYS.has(key) && value !== 0 ? (value > 0 ? "above" : "below") : undefined })
    else if (typeof value === "string" && !/^https?:\/\//.test(value))
      found.push(...numbersInText(value))
    else if (Array.isArray(value)) value.forEach((item) => walk(item))
    else if (value && typeof value === "object") {
      for (const [key, child] of Object.entries(value)) if (!NON_FINANCIAL_KEYS.has(key)) walk(child, key)
    }
  }
  walk(parsed)
  return found
}

function numbersInText(text: string): KnownNumber[] {
  return [...text.matchAll(/(\d+(?:,\d{3})*(?:\.\d+)?)%?/g)].map((match) => ({
    value: parseSpanishNumber(match[1]).value,
    direction: directionAt(text, match.index, match.index + match[0].length),
  }))
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round(value * factor) / factor
}

function isKnown(figure: Figure, known: KnownNumber[]): boolean {
  return known.some(
    ({ value, direction }) =>
      // Absolute values: the reply says "19% por debajo" where the engine has -19. The side is compared apart.
      Math.abs(roundTo(Math.abs(value) / figure.scale, figure.decimals) - figure.value) < 1e-9 &&
      !(figure.direction && direction && figure.direction !== direction)
  )
}

export function verifyFigures(reply: string, { toolOutputs, userInputs }: KnownData): FigureVerification {
  const figures = extractFigures(reply)
  const engineNumbers = toolOutputs.flatMap(numbersInToolOutput)
  // An engine constant the assistant may quote, but only as what it is: the expenses taken off the rent.
  const isExpenseRatio = (figure: Figure) =>
    figure.aboutExpenses && figure.text.includes("%") && figure.value === EXPENSE_RATIO * 100
  // Both as written and in full: "5 millones" from the user covers "$5,000,000" and "5 millones" in the reply.
  const userNumbers = userInputs.flatMap((text) => [
    ...numbersInText(text),
    ...extractFigures(text).map((figure) => ({ value: figure.value * figure.scale })),
  ])

  const notFromEngine = figures.filter(
    (figure) => figure.foreignCurrency || (!isKnown(figure, engineNumbers) && !isExpenseRatio(figure))
  )
  return {
    checked: figures.length,
    fromUser: notFromEngine.filter((figure) => isKnown(figure, userNumbers)).map((figure) => figure.text),
    unverified: notFromEngine.filter((figure) => !isKnown(figure, userNumbers)).map((figure) => figure.text),
  }
}
