import Image from "next/image"
import Link from "next/link"
import { Mail, Phone } from "lucide-react"
import { ContactLink } from "@/components/layout/contact-link"
import { HoverArrow } from "@/components/ui/hover-arrow"
import { NAV_LINKS } from "@/lib/config/nav-links"
import { CONTACT_INFO } from "@/lib/contact/contact-info"

// Phones stack the footer's blocks: a line between them, with the same air above and below.
const PHONE_DIVIDER = "max-sm:border-t max-sm:border-white/10 max-sm:pt-8"

export function Footer() {
  return (
    <footer className="mx-3 mb-3 overflow-hidden rounded-3xl bg-secondary text-secondary-foreground sm:mx-4 sm:mb-4">
      <div className="mx-auto grid grid-cols-1 max-w-7xl gap-8 px-6 pt-12 pb-8 sm:grid-cols-[1.4fr_1fr_1fr] sm:px-10 sm:py-14">
        <div className="flex flex-col gap-4">
          <Link href="/" className="flex w-fit items-center gap-2.5 max-lg:min-h-11">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/95">
              <Image src="/logo-icon.png" alt="" width={198} height={186} className="h-6 w-6 object-contain" />
            </span>
            <span className="font-heading text-base font-medium tracking-[-0.02em]">AI Real Estate</span>
          </Link>
          <p className="max-w-xs text-sm leading-relaxed text-white/60">
            Curamos propiedades en las mejores zonas para que encuentres el lugar que realmente buscas.
          </p>
        </div>

        <div className={`flex flex-col gap-3 ${PHONE_DIVIDER}`}>
          <span className="text-xs font-medium tracking-wide text-white/40 uppercase">Explorar</span>
          <nav className="flex flex-col gap-2.5 max-lg:gap-0 max-sm:-mb-3 text-sm text-white/70">
            {NAV_LINKS.map((link) => (
              <Link key={link.label} href={link.href} className="w-fit transition-colors hover:text-gold max-lg:inline-flex max-lg:min-h-11 max-lg:items-center">
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className={`flex flex-col gap-3 ${PHONE_DIVIDER}`}>
          <span className="text-xs font-medium tracking-wide text-white/40 uppercase">Contacto</span>
          <div className="flex flex-col gap-2.5 max-lg:gap-0 max-sm:-mb-3 text-sm text-white/70">
            <ContactLink icon={Mail} href={CONTACT_INFO.emailHref} text={CONTACT_INFO.email} />
            <ContactLink icon={Phone} href={CONTACT_INFO.phoneHref} text={CONTACT_INFO.phone} />
            <Link href="/contacto" className="group mt-1 max-lg:min-h-11 inline-flex w-fit items-center gap-1.5 text-sm font-medium text-white">
              Agendar visita
              <HoverArrow />
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-6 pb-8 sm:px-10">
        <p className={`max-w-3xl text-xs leading-relaxed text-pretty text-white/70 ${PHONE_DIVIDER}`}>
          Proyecto académico: las propiedades, el equipo y los testimonios son de demostración, no ofertas reales. Las
          medianas de precio por m² de cada ciudad sí provienen de portales inmobiliarios.
        </p>
      </div>

      <div className="mx-auto flex max-w-7xl flex-col items-center gap-2 border-t border-white/10 px-6 py-5 text-center text-xs text-white/40 max-sm:mx-6 max-sm:px-0 sm:flex-row sm:justify-between sm:px-10">
        <span>© {new Date().getFullYear()} AI Real Estate. Todos los derechos reservados.</span>
        <Link href="/privacidad" className="text-white/70 transition-colors hover:text-gold max-lg:inline-flex max-lg:min-h-11 max-lg:items-center">
          Aviso de privacidad
        </Link>
        <span className="text-white/30">Hecho en México</span>
      </div>
    </footer>
  )
}
