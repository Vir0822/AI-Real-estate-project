import type { ReactNode } from "react"
import type { Metadata } from "next"
import { PageHeader } from "@/components/layout/page-header"
import { Heading } from "@/components/ui/heading"
import { PageContainer } from "@/components/layout/page-container"
import { CONTACT_INFO } from "@/lib/contact/contact-info"

export const metadata: Metadata = {
  title: "Aviso de privacidad | AI Real Estate",
  description: "Qué datos recoge AI Real Estate, para qué se usan, quién los recibe y cómo pedir que se borren.",
}

const EMAIL_LINK = (
  <a href={CONTACT_INFO.emailHref} className="font-medium text-foreground underline underline-offset-4">
    {CONTACT_INFO.email}
  </a>
)

/**
 * Describes what the code really does. Update it when that changes: contact form (app/contacto/actions.ts),
 * assistant (app/api/assistant), IP handling (lib/server/rate-limit.ts, lib/server/security-log.ts) and browser storage.
 */
const SECTIONS: { title: string; content: ReactNode }[] = [
  {
    title: "Quién es responsable de tus datos",
    content: (
      <>
        <p>
          AI Real Estate, con domicilio en {CONTACT_INFO.address}, es responsable de los datos
          personales que nos das en este sitio. Para cualquier duda, escribe a {EMAIL_LINK}.
        </p>
        <p>Este sitio es un proyecto académico: las propiedades y sus cifras son simuladas.</p>
      </>
    ),
  },
  {
    title: "Qué datos recogemos y para qué",
    content: (
      <ul className="list-disc space-y-2 pl-5">
        <li>
          <strong>Formulario de contacto:</strong> nombre, correo, mensaje y, si quieres, teléfono. También la
          propiedad que estabas viendo. Los usamos solo para responderte.
        </li>
        <li>
          <strong>Asistente de IA:</strong> lo que escribes en el chat, para contestar tus preguntas. No escribas datos
          personales.
        </li>
        <li>
          <strong>Dirección IP:</strong> para limitar los abusos. En nuestros contadores y registros de seguridad se
          guarda convertida en un código, no tal cual.
        </li>
      </ul>
    ),
  },
  {
    title: "Quién los recibe",
    content: (
      <>
        <p>No vendemos tus datos ni los usamos para publicidad. Para funcionar, el sitio usa estos servicios externos:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Make y Gmail:</strong> nos hacen llegar los mensajes del formulario.
          </li>
          <li>
            <strong>Anthropic y Voyage AI:</strong> procesan lo que escribes al asistente.
          </li>
          <li>
            <strong>Vercel y Upstash:</strong> alojan el sitio y los contadores que limitan los abusos.
          </li>
        </ul>
        <p>Estos servicios pueden procesar los datos fuera de México, según sus propias políticas de privacidad.</p>
      </>
    ),
  },
  {
    title: "Cuánto tiempo se conservan",
    content: (
      <p>
        Este sitio no guarda los mensajes del formulario ni las conversaciones con el asistente en una base de datos
        propia. Los mensajes del formulario quedan en nuestro correo el tiempo necesario para atenderte, y puedes pedir
        que los borremos antes. Para no recibir dos veces el mismo mensaje, guardamos durante 10 minutos un código
        calculado a partir de él, no su texto. Los servicios externos aplican sus propios plazos.
      </p>
    ),
  },
  {
    title: "Cookies y datos en tu navegador",
    content: (
      <p>
        Usamos una sola cookie, que recuerda durante 7 días que ya escribiste la clave del asistente. Tu navegador guarda
        además las propiedades que comparas y si prefieres el modo claro u oscuro. No usamos cookies de publicidad ni de
        seguimiento.
      </p>
    ),
  },
  {
    title: "Tus derechos",
    content: (
      <>
        <p>
          Puedes pedir acceso a tus datos, que los corrijamos, que los borremos u oponerte a que los usemos (derechos
          ARCO). También puedes retirar tu consentimiento o limitar el uso de tus datos.
        </p>
        <p>
          Escribe a {EMAIL_LINK} desde el correo con el que nos contactaste y dinos qué necesitas. Te responderemos en un
          máximo de 20 días hábiles.
        </p>
      </>
    ),
  },
  {
    title: "Cambios en este aviso",
    content: <p>Si cambiamos este aviso, publicaremos la nueva versión en esta misma página con su fecha.</p>,
  },
]

export default function PrivacyPage() {
  return (
    <PageContainer>
      <PageHeader title="Aviso de privacidad" description="Última actualización: 26 de diciembre de 2026." />

      <div className="mt-10 max-w-3xl space-y-10 rounded-3xl bg-card p-6 shadow-sm sm:p-8">
        {SECTIONS.map((section) => (
          <section key={section.title} className="space-y-3 text-sm leading-relaxed text-muted-foreground">
            <Heading>{section.title}</Heading>
            {section.content}
          </section>
        ))}
      </div>
    </PageContainer>
  )
}
