import { describe, expect, it } from "vitest"
import { parseInline, parseMessage } from "@/lib/assistant/assistant-message-format"

describe("parseInline", () => {
  it("turns **text** into bold segments and keeps the rest as plain text", () => {
    expect(parseInline("La **Casa moderna** cuesta **$5,380,000 MXN**.")).toEqual([
      { text: "La ", bold: false },
      { text: "Casa moderna", bold: true },
      { text: " cuesta ", bold: false },
      { text: "$5,380,000 MXN", bold: true },
      { text: ".", bold: false },
    ])
  })

  it("drops an unclosed ** instead of showing it", () => {
    expect(parseInline("precio **sin cerrar")).toEqual([{ text: "precio sin cerrar", bold: false }])
  })

  it("shows ***bold italic*** as bold, with no asterisks left over", () => {
    expect(parseInline("***Importante:*** no es asesoría financiera")).toEqual([
      { text: "Importante:", bold: true },
      { text: " no es asesoría financiera", bold: false },
    ])
  })

  it("shows *italics* as plain text, also inside bold", () => {
    expect(parseInline("**Precio *por* m²:** $43,800, *aprox.*")).toEqual([
      { text: "Precio por m²:", bold: true },
      { text: " $43,800, aprox.", bold: false },
    ])
  })

  it("drops an empty **** and leaves a lone * that isn't formatting", () => {
    expect(parseInline("Texto **** pegado")).toEqual([{ text: "Texto  pegado", bold: false }])
    expect(parseInline("5 * 3 = 15")).toEqual([{ text: "5 * 3 = 15", bold: false }])
  })

  it("returns plain text untouched", () => {
    expect(parseInline("sin formato")).toEqual([{ text: "sin formato", bold: false }])
  })

  it("keeps HTML as literal text, so React escapes it instead of rendering it", () => {
    expect(parseInline("<img src=x onerror=alert(1)>")).toEqual([{ text: "<img src=x onerror=alert(1)>", bold: false }])
  })
})

describe("parseMessage", () => {
  it("separates paragraphs on blank lines", () => {
    const blocks = parseMessage("Primer párrafo.\n\nEsto no es asesoría financiera.")
    expect(blocks).toHaveLength(2)
    expect(blocks.every((block) => block.type === "paragraph")).toBe(true)
  })

  it("keeps consecutive lines in the same paragraph", () => {
    const blocks = parseMessage("Línea uno\nlínea dos")
    expect(blocks).toEqual([
      {
        type: "paragraph",
        lines: [[{ text: "Línea uno", bold: false }], [{ text: "línea dos", bold: false }]],
      },
    ])
  })

  it("groups '-' items into one bullet list, even with blank lines between them", () => {
    const blocks = parseMessage("Opciones:\n- **Casa** en Puebla\n\n- Loft en Cancún")
    expect(blocks).toHaveLength(2)
    expect(blocks[1]).toEqual({
      type: "list",
      ordered: false,
      items: [
        [
          { text: "Casa", bold: true },
          { text: " en Puebla", bold: false },
        ],
        [{ text: "Loft en Cancún", bold: false }],
      ],
    })
  })

  it("recognizes numbered lists", () => {
    const blocks = parseMessage("1. Primera\n2) Segunda")
    expect(blocks).toEqual([
      { type: "list", ordered: true, items: [[{ text: "Primera", bold: false }], [{ text: "Segunda", bold: false }]] },
    ])
  })

  it("shows a Markdown heading as a bold line without the # marks", () => {
    expect(parseMessage("### Resumen")).toEqual([{ type: "paragraph", lines: [[{ text: "Resumen", bold: true }]] }])
  })

  it("starts a new paragraph after a list", () => {
    const blocks = parseMessage("- Uno\n- Dos\nConclusión final.")
    expect(blocks.map((block) => block.type)).toEqual(["list", "paragraph"])
  })

  it("never shows the ** of a bold split across two lines", () => {
    const blocks = parseMessage("**Resumen de la propiedad:\nPrecio $5,260,000**")
    expect(JSON.stringify(blocks)).not.toContain("*")
  })

  it("turns a Markdown table into a bullet per row, skipping the separator", () => {
    expect(parseMessage("| Propiedad | Precio |\n|---|:---:|\n| **Casa** | $5M |")).toEqual([
      {
        type: "list",
        ordered: false,
        items: [
          [{ text: "Propiedad · Precio", bold: false }],
          [
            { text: "Casa", bold: true },
            { text: " · $5M", bold: false },
          ],
        ],
      },
    ])
  })

  it("returns nothing for an empty reply", () => {
    expect(parseMessage("  \n\n ")).toEqual([])
  })
})
