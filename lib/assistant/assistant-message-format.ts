/**
 * Minimal formatting for the assistant's replies. The model writes light Markdown (paragraphs, "-" or "1."
 * lists, **bold**), and showing it raw leaves asterisks on screen. This turns it into plain data that the
 * UI renders as React elements, so no HTML from the model ever reaches the page.
 */
export interface InlineSegment {
  text: string
  bold: boolean
}

type MessageBlock =
  | { type: "paragraph"; lines: InlineSegment[][] }
  | { type: "list"; ordered: boolean; items: InlineSegment[][] }

/** **bold** or ***bold italic*** (shown as bold): the model uses both. */
const BOLD = /\*{2,3}(.+?)\*{2,3}/g
/** *italic*, with no space just inside the marks, so "5 * 3" is left alone. */
const ITALIC = /(^|[^\w*])\*(?=\S)([^*]+?)(?<=\S)\*(?![\w*])/g

/**
 * Removes the formatting marks the UI doesn't render: italics (shown as plain text) and any run of two or
 * more asterisks left over (bold split across lines, a reply cut off mid-bold, an empty "****").
 */
function stripMarks(text: string): string {
  return text.replace(ITALIC, "$1$2").replace(/\*{2,}/g, "")
}

/** Splits a line into plain and **bold** segments, with no formatting marks left in the text. */
export function parseInline(text: string): InlineSegment[] {
  const segments: InlineSegment[] = []
  const push = (segmentText: string, bold: boolean) => {
    const clean = stripMarks(segmentText)
    if (clean) segments.push({ text: clean, bold })
  }

  let last = 0
  for (const match of text.matchAll(BOLD)) {
    const start = match.index ?? 0
    if (start > last) push(text.slice(last, start), false)
    push(match[1], true)
    last = start + match[0].length
  }
  if (last < text.length) push(text.slice(last), false)
  return segments
}

/** A Markdown table row ("| a | b |") as its cells, or null; the "|---|---|" separator gives []. */
function tableCells(line: string): string[] | null {
  if (!line.startsWith("|") || !line.endsWith("|")) return null
  const cells = line.slice(1, -1).split("|").map((cell) => cell.trim())
  return cells.every((cell) => /^:?-+:?$/.test(cell)) ? [] : cells
}

/** Groups the reply into paragraphs and lists. A blank line ends the current block. */
export function parseMessage(text: string): MessageBlock[] {
  const blocks: MessageBlock[] = []
  let continues = false

  for (const rawLine of text.split("\n")) {
    const line = rawLine.trim()
    if (!line) {
      continues = false
      continue
    }

    // The panel has no room for tables: each row becomes a bullet with its cells side by side.
    const cells = tableCells(line)
    if (cells) {
      if (cells.length === 0) continue
      const item = parseInline(cells.filter(Boolean).join(" · "))
      const previous = blocks.at(-1)
      if (previous?.type === "list" && !previous.ordered) previous.items.push(item)
      else blocks.push({ type: "list", ordered: false, items: [item] })
      continues = true
      continue
    }

    const bullet = /^[-*•]\s+(.*)$/.exec(line)
    const numbered = /^\d+[.)]\s+(.*)$/.exec(line)
    const heading = /^#{1,6}\s+(.*)$/.exec(line)
    const previous = blocks.at(-1)

    if (bullet || numbered) {
      const ordered = numbered !== null
      const item = parseInline((bullet ?? numbered)![1])
      if (previous?.type === "list" && previous.ordered === ordered) previous.items.push(item)
      else blocks.push({ type: "list", ordered, items: [item] })
    } else if (heading) {
      blocks.push({ type: "paragraph", lines: [[{ text: stripMarks(heading[1]), bold: true }]] })
      continues = false
      continue
    } else if (continues && previous?.type === "paragraph") {
      previous.lines.push(parseInline(line))
    } else {
      blocks.push({ type: "paragraph", lines: [parseInline(line)] })
    }
    continues = true
  }

  return blocks
}
