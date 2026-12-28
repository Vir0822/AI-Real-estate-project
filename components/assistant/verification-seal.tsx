import { ShieldAlert, ShieldCheck, UserRound } from "lucide-react"
import type { FigureVerification } from "@/lib/assistant/figure-verification"

/** Whether a value from the API's JSON has the shape of a figure verification (the panel can't trust it blindly). */
export function isFigureVerification(value: unknown): value is FigureVerification {
  const candidate = value as FigureVerification | null
  return typeof candidate?.checked === "number" && Array.isArray(candidate.fromUser) && Array.isArray(candidate.unverified)
}

/**
 * Seal under a reply: how many of its figures match the engine, which ones only the user said, and which
 * ones come from neither. Only the engine's figures get the green check.
 */
export function VerificationSeal({ verification }: { verification: FigureVerification }) {
  const { checked, fromUser, unverified } = verification
  if (checked === 0) return null
  const verified = checked - fromUser.length - unverified.length

  return (
    <div className="space-y-1 px-1 text-xs text-muted-foreground">
      {unverified.length > 0 ? (
        <p className="flex items-start gap-1.5 text-amber-700 dark:text-amber-400">
          <ShieldAlert className="mt-px h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
          <span>
            {unverified.length} de {checked} {checked === 1 ? "cifra" : "cifras"} no {unverified.length === 1 ? "coincide" : "coinciden"} con
            los datos del motor: {unverified.join(", ")}. Contrástalas antes de decidir.
          </span>
        </p>
      ) : (
        verified > 0 && (
          <p className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" strokeWidth={1.75} />
            {verified} de {checked} {checked === 1 ? "cifra verificada" : "cifras verificadas"} con el motor
          </p>
        )
      )}
      {fromUser.length > 0 && (
        <p className="flex items-start gap-1.5">
          <UserRound className="mt-px h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
          <span>
            {fromUser.length === 1 ? "Dato que diste tú, no verificado" : "Datos que diste tú, no verificados"} por el motor: {fromUser.join(", ")}
          </span>
        </p>
      )}
    </div>
  )
}
