"use client"

import { useState, type SubmitEvent } from "react"
import { ArrowUpRight, Bot, Compass, Send } from "lucide-react"
import { motion } from "motion/react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet"
import { AccessCodeForm, CHAT_INPUT_CLASS } from "@/components/assistant/access-code-form"
import { ChatMessageItem, TypingIndicator } from "@/components/assistant/chat-message"
import { useAssistantChat } from "@/components/assistant/use-assistant-chat"
import { useCompareBarVisible } from "@/components/compare/compare-context"
import { MAX_CHAT_MESSAGE_LENGTH } from "@/lib/config/limits"

/** The floating button and the side panel with the chat. */
export function AssistantPanel() {
  const [open, setOpen] = useState(false)
  const { messages, input, setInput, loading, error, access, setAccess, scrollRef, checkAccess, sendMessage } = useAssistantChat()
  // On phones the compare bar also sits at the bottom edge, so lift the pill above it.
  const compareBarVisible = useCompareBarVisible()

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen)
    if (nextOpen) void checkAccess()
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    void sendMessage()
  }

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label="Abrir Analista Patrimonial"
          className={`group fixed right-6 z-40 flex items-center gap-3 rounded-xl border border-white/10 border-t-white/20 bg-[#141416]/95 px-4 py-3 max-sm:right-4 max-sm:p-2 text-left shadow-[0_20px_50px_rgba(0,0,0,0.7)] transition duration-200 ease-snappy hover:-translate-y-0.5 active:scale-[0.98] active:duration-75 hover:border-white/15 hover:border-t-white/25 focus-visible:ring-2 focus-visible:ring-amber-400/60 bottom-[max(1.5rem,env(safe-area-inset-bottom))] focus-visible:outline-none ${
            compareBarVisible ? "max-lg:bottom-[calc(max(1.5rem,env(safe-area-inset-bottom))+4rem)]" : ""
          }`}
        >
          <span
            aria-hidden
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-400/20 bg-amber-500/10"
          >
            <Compass className="h-4 w-4 text-amber-300" strokeWidth={1.5} />
          </span>
          <span className="flex flex-col leading-tight max-sm:hidden">
            <span className="text-sm font-medium tracking-tight whitespace-nowrap text-zinc-100">Analista Patrimonial</span>
            <span className="mt-0.5 text-xs whitespace-nowrap text-zinc-400">Consulta métricas, zonas o ROI</span>
          </span>
          <ArrowUpRight
            aria-hidden
            className="ml-1 h-4 w-4 shrink-0 max-sm:hidden text-zinc-500 transition-colors group-hover:text-amber-300"
            strokeWidth={1.5}
          />
        </button>
      </SheetTrigger>
      <SheetContent className="flex w-full flex-col max-sm:data-[side=right]:w-full sm:max-w-md">
        <SheetTitle className="sr-only">Analista Patrimonial</SheetTitle>

        <div className="flex items-center gap-3 border-b border-border px-4 pt-4 pb-4">
          <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#2d2722] to-secondary">
            <motion.span
              aria-hidden
              className="absolute inset-0 rounded-full bg-gold/25"
              animate={{ opacity: [0.35, 0, 0.35] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
            />
            <Bot className="h-4 w-4 text-gold" strokeWidth={1.75} />
          </span>
          <div>
            <p className="font-heading text-sm font-medium text-foreground">Analista Patrimonial</p>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <motion.span
                className="h-1.5 w-1.5 rounded-full bg-gold"
                animate={{ opacity: [1, 0.35, 1] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
              />
              Impulsado por Claude · InmoAI
            </p>
          </div>
        </div>

        <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {messages.map((message, index) => (
            <ChatMessageItem key={index} message={message} onNavigate={() => setOpen(false)} />
          ))}
          {loading && <TypingIndicator />}
          {error && <p className="text-xs text-destructive">{error}</p>}
        </div>

        {access === "required" ? (
          <AccessCodeForm onGranted={() => setAccess("granted")} />
        ) : access === "unavailable" ? (
          <p className="border-t border-border p-4 text-xs text-muted-foreground">
            El asistente no está disponible en este momento. Puedes escribir a un asesor desde la página de Contacto.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-2 border-t border-border p-3">
            <div className="flex items-center gap-2">
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                maxLength={MAX_CHAT_MESSAGE_LENGTH}
                aria-label="Mensaje para el asistente"
                placeholder="Pregúntale algo al asistente..."
                className={CHAT_INPUT_CLASS}
              />
              <Button
                type="submit"
                size="icon"
                disabled={loading || access === "checking" || !input.trim()}
                aria-label="Enviar"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
            <p className="px-1 text-xs text-muted-foreground">
              Tus mensajes se procesan con servicios externos de IA (Anthropic y Voyage AI). No escribas datos personales.
            </p>
          </form>
        )}
      </SheetContent>
    </Sheet>
  )
}
