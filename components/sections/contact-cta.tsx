import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ButtonArrow } from "@/components/ui/button-arrow"
import { LineReveal } from "@/components/motion/line-reveal"
import { Reveal } from "@/components/motion/reveal"

export function ContactCta() {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
      <Reveal className="relative isolate overflow-hidden rounded-3xl">
        <div className="absolute inset-0">
          <Image
            src="https://images.unsplash.com/photo-1613977257592-4871e5fcd7c4?auto=format&fit=crop&w=1600&q=80"
            alt="Villa moderna con alberca y jardín"
            fill
            sizes="100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-secondary/80" />
        </div>

        {/* The text sets the height, with the photo behind it: the ratio is only a minimum, so on narrow phones
            or with large system fonts the box grows instead of cutting the title and the buttons. */}
        <div className="relative flex aspect-[16/11] w-full flex-col items-center justify-center gap-5 px-6 py-12 text-center sm:aspect-[16/8]">
          <LineReveal
            as="h2"
            className="max-w-lg font-heading text-3xl font-medium tracking-[-0.03em] text-white sm:text-4xl"
            lines="¿Listo para encontrar tu lugar?"
          />
          <p className="max-w-sm text-pretty text-white/75">
            Agenda una visita o cuéntanos qué estás buscando — un asesor te responde el mismo día.
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg">
              <Link href="/contacto">
                Agendar visita
                <ButtonArrow size="lg" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="border-white/40 text-white hover:bg-white/10 hover:text-white">
              <Link href="/propiedades">Ver propiedades</Link>
            </Button>
          </div>
        </div>
      </Reveal>
    </section>
  )
}
