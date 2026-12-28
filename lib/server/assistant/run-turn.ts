import 'server-only';
import Anthropic from "@anthropic-ai/sdk"
import type { MessageParam, ToolResultBlockParam, ToolUseBlock } from "@anthropic-ai/sdk/resources/messages"
import { SYSTEM_PROMPT } from "@/lib/server/assistant/prompts"
import { executeTool, tools } from "@/lib/server/assistant/tools"
import type { ToolResultEntry } from "@/lib/assistant/assistant-types"

const MODEL = "claude-haiku-5-5"
/** Model calls per turn. The last one can't call tools, so it always answers with the data already gathered. */
const MAX_MODEL_CALLS = 4
const CUT_OFF_NOTE = "(Respuesta recortada por su longitud. Pídeme que continúe si la necesitas completa.)"
/** Time allowed for each model call: a stuck one still leaves room to retry within the turn. */
const MODEL_TIMEOUT_MS = 12_000
/**
 * Time allowed for the whole turn (every model call, retry and tool). It must stay below the route's
 * `maxDuration` (30 s): otherwise the platform kills the function mid-turn, with the tokens already paid for
 * and no proper answer to the visitor.
 */
const TURN_TIMEOUT_MS = 24_000

interface AssistantTurn {
  /** The reply's text; empty if the model returned none. */
  reply: string
  /** What each tool returned, for the cards under the reply. */
  toolResults: ToolResultEntry[]
  /**
   * Exactly what the engine returned to the model this turn: the reference the reply's figures are checked
   * against. The profile tool is left out: it only echoes what the user said, it isn't engine data.
   */
  toolOutputs: string[]
}

/**
 * One assistant turn: asks the model, runs the tools it calls and feeds their results back, at most
 * MAX_MODEL_CALLS times and TURN_TIMEOUT_MS in total. Errors from the model, and running out of time,
 * are thrown to the caller.
 */
export async function runAssistantTurn(apiKey: string, messages: MessageParam[]): Promise<AssistantTurn> {
  const client = new Anthropic({ apiKey, timeout: MODEL_TIMEOUT_MS, maxRetries: 1 })
  const deadline = AbortSignal.timeout(TURN_TIMEOUT_MS)
  const conversation: MessageParam[] = [...messages]
  const toolResults: ToolResultEntry[] = []
  const toolOutputs: string[] = []
  let reply = ""

  for (let call = 1; call <= MAX_MODEL_CALLS; call++) {
    const isLastCall = call === MAX_MODEL_CALLS
    deadline.throwIfAborted()
    const response = await client.messages.create(
      {
        model: MODEL,
        max_tokens: 700,
        system: SYSTEM_PROMPT,
        messages: conversation,
        tools,
        ...(isLastCall && { tool_choice: { type: "none" as const } }),
      },
      { signal: deadline }
    )

    const toolUseBlocks = response.content.filter((block): block is ToolUseBlock => block.type === "tool_use")
    const text = response.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("\n")
      .trim()

    if (toolUseBlocks.length === 0 || isLastCall) {
      // Cut at the last whole word: half a figure ("$5,38") would read as a different one.
      reply = text && response.stop_reason === "max_tokens" ? `${text.replace(/\s+\S*$/, "")}…\n\n${CUT_OFF_NOTE}` : text
      break
    }

    conversation.push({ role: "assistant", content: response.content })

    const toolResultBlocks: ToolResultBlockParam[] = await Promise.all(
      toolUseBlocks.map(async (block) => ({
        type: "tool_result" as const,
        tool_use_id: block.id,
        content: await executeTool(block.name, block.input, toolResults, deadline),
      }))
    )
    conversation.push({ role: "user", content: toolResultBlocks })
    toolResultBlocks.forEach((block, index) => {
      if (toolUseBlocks[index].name !== "set_investor_profile") toolOutputs.push(String(block.content))
    })
  }

  return { reply, toolResults, toolOutputs }
}
