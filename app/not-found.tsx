import Link from "next/link"
import { SearchX } from "lucide-react"
import { StatusPage } from "@/components/layout/status-page"
import { Button } from "@/components/ui/button"
import { ButtonArrow } from "@/components/ui/button-arrow"

export default function NotFound() {
  return (
    <StatusPage
      icon={SearchX}
      eyebrow="Error 404"
      title="Página no encontrada"
      description="La página o propiedad que buscas no existe o ya no está disponible."
    >
      <Button asChild className="mt-2">
        <Link href="/propiedades">
          Ver propiedades
          <ButtonArrow />
        </Link>
      </Button>
    </StatusPage>
  )
}
