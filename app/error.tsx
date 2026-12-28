"use client"

import { useEffect } from "react"
import { AlertTriangle } from "lucide-react"
import { StatusPage } from "@/components/layout/status-page"
import { Button } from "@/components/ui/button"

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <StatusPage
      icon={AlertTriangle}
      eyebrow="Error"
      title="Algo salió mal"
      description="Ocurrió un error inesperado al cargar esta página. Intenta de nuevo."
    >
      <Button onClick={() => reset()} className="mt-2">
        Reintentar
      </Button>
    </StatusPage>
  )
}
