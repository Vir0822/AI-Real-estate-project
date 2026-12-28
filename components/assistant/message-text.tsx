import { Fragment } from "react"
import { parseMessage, type InlineSegment } from "@/lib/assistant/assistant-message-format"

function Inline({ segments }: { segments: InlineSegment[] }) {
  return segments.map((segment, index) =>
    segment.bold ? (
      <strong key={index} className="font-semibold">
        {segment.text}
      </strong>
    ) : (
      <Fragment key={index}>{segment.text}</Fragment>
    )
  )
}

/** An assistant reply with its paragraphs, lists and bold text, built from React elements (never raw HTML). */
export function MessageText({ text }: { text: string }) {
  return (
    <div className="space-y-2">
      {parseMessage(text).map((block, index) => {
        if (block.type === "paragraph") {
          return (
            <p key={index}>
              {block.lines.map((line, lineIndex) => (
                <Fragment key={lineIndex}>
                  {lineIndex > 0 && <br />}
                  <Inline segments={line} />
                </Fragment>
              ))}
            </p>
          )
        }
        const List = block.ordered ? "ol" : "ul"
        return (
          <List key={index} className={`space-y-1 pl-5 ${block.ordered ? "list-decimal" : "list-disc"}`}>
            {block.items.map((item, itemIndex) => (
              <li key={itemIndex}>
                <Inline segments={item} />
              </li>
            ))}
          </List>
        )
      })}
    </div>
  )
}
