import { Suspense } from "react"
import type { Metadata } from "next"
import { Mail, MapPin, Phone, type LucideIcon } from "lucide-react"
import { ContactForm, ContactFormFromUrl } from "@/components/contact/contact-form"
import { PageHeader } from "@/components/layout/page-header"
import { PageContainer } from "@/components/layout/page-container"
import { CONTACT_INFO } from "@/lib/contact/contact-info"

export const metadata: Metadata = {
  title: "Contacto | AI Real Estate",
}

export default function ContactPage() {
  return (
    <PageContainer>
      <PageHeader
        title="Contáctanos"
        description="Completa el formulario y un asesor se comunicará contigo muy pronto."
      />

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-3">
        <div className="rounded-3xl bg-card p-6 shadow-sm sm:p-8 lg:col-span-2">
          <Suspense fallback={<ContactForm />}>
            <ContactFormFromUrl />
          </Suspense>
        </div>

        <aside className="h-fit space-y-5 rounded-3xl bg-secondary p-6 text-sm text-white shadow-sm sm:p-8">
          <p className="font-heading text-lg font-medium tracking-[-0.01em] text-white">Datos de contacto</p>
          <div className="space-y-4">
            <ContactItem icon={MapPin} text={CONTACT_INFO.address} />
            <ContactItem icon={Phone} text={CONTACT_INFO.phone} href={CONTACT_INFO.phoneHref} />
            <ContactItem icon={Mail} text={CONTACT_INFO.email} href={CONTACT_INFO.emailHref} />
          </div>
        </aside>
      </div>
    </PageContainer>
  )
}

/** One contact detail with its icon; a link when there is something to open (call, write). */
function ContactItem({ icon: Icon, text, href }: { icon: LucideIcon; text: string; href?: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10">
        <Icon className="h-4 w-4 text-gold" strokeWidth={1.75} />
      </span>
      {href ? (
        <a
          href={href}
          className="pt-2 text-white/75 transition-colors hover:text-white max-lg:-my-1 max-lg:inline-flex max-lg:min-h-11 max-lg:items-center max-lg:pt-0"
        >
          {text}
        </a>
      ) : (
        <span className="pt-2 text-white/75">{text}</span>
      )}
    </div>
  )
}
