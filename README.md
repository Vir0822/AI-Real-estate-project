# AI Real Estate (InmoAI)

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Anthropic Claude](https://img.shields.io/badge/Claude-Haiku_5.5-D97757?logo=anthropic&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-386_tests-6E9F18?logo=vitest&logoColor=white)

**Trabajo de Fin de Máster — Máster de Desarrollo con IA (BIG School).**

Plataforma de análisis inmobiliario para invertir en México: catálogo, motor financiero, dashboard, comparador y un asistente de IA que **explica las cifras calculadas por el motor, sin generarlas por su cuenta**.

> **Proyecto académico.** Las propiedades y sus precios, el equipo, los testimonios y el contacto son simulados: no son ofertas reales. Las medianas de precio por m² con las que se comparan sí son reales, de portales inmobiliarios de México (diciembre de 2026). Las respuestas de la IA pueden contener errores y nada de esto es asesoría financiera.

## Despliegue, slides y video

- Repositorio: https://github.com/Vir0822/AI-Real-estate-project
- Web desplegada en **Vercel** (frontend y backend): https://ai-real-estate-project-one.vercel.app
- Backend: `/api/assistant`, en el mismo despliegue. Se usa desde el chat de la web, con clave de acceso.
- Slides: https://canva.link/soaczbjf60w6ack
- Video explicativo: _pendiente — agregar URL._

<table>
  <tr>
    <td><img src="docs/screenshots/1-inicio-v3.jpg" alt="Portada" width="400"></td>
    <td><img src="docs/screenshots/2-asistente-v3.jpg" alt="Asistente de inversión con IA" width="400"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/3-dashboard-v3.jpg" alt="Dashboard" width="400"></td>
    <td><img src="docs/screenshots/4-comparador-v3.jpg" alt="Comparador" width="400"></td>
  </tr>
</table>

## Por qué este proyecto

Me interesa la inversión en bienes raíces, y la idea de este proyecto surgió buscando propiedades. Los anuncios enseñan fotos y precio, pero yo quería saber si una propiedad conviene como inversión. En Cancún, para los terrenos, solo encontraba el precio por m², insuficiente para saber cuánto valía uno.

Por eso construí una plataforma que calcula la rentabilidad y el riesgo de casas, departamentos, oficinas y locales, y usa la IA para explicar esas cifras, no para generarlas. La valoración de terrenos queda como siguiente paso.

## Descripción general

Quien compra para invertir suele tener la información dispersa. AI Real Estate la reúne: un motor financiero calcula rentabilidad, cap rate y riesgo, y un asistente de IA los explica. Bajo cada respuesta, el chat muestra **cuántas cifras coinciden con el motor**.

## Stack tecnológico

- **Frontend:** Next.js 16, React 19, TypeScript, Tailwind CSS v4, shadcn/ui y Motion.
- **Backend:** Route Handlers y Server Actions de Next.js, Zod y Upstash Redis. Datos en `mocks/`, sin base de datos.
- **IA:** Claude (Anthropic, tool calling) y Voyage AI (búsqueda semántica).
- **Automatización:** Make + Gmail para el formulario de contacto.
- **Calidad:** Vitest (386 tests), ESLint y CI en GitHub Actions.

## Instalación y ejecución

Requiere Node.js 22.18+ y pnpm.

```bash
git clone https://github.com/Vir0822/AI-Real-estate-project.git
cd AI-Real-estate-project
pnpm install
cp .env.example .env   # completa las variables
pnpm dev               # http://localhost:3000
```

Comprobaciones: `pnpm lint`, `pnpm typecheck`, `pnpm test` y `pnpm build`.

### Variables de entorno

En local ninguna es obligatoria para arrancar. **`.env` nunca se sube a GitHub.**

| Variable | Para qué sirve | ¿Obligatoria en producción? |
|---|---|---|
| `ANTHROPIC_API_KEY` | Asistente de IA | Sí |
| `ASSISTANT_ACCESS_CODE` | Clave de acceso del asistente | Sí |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Límites de uso compartidos | Sí |
| `CONTACT_WEBHOOK_URL`, `CONTACT_WEBHOOK_SECRET` | Webhook de Make y su secreto | Sí |
| `VOYAGE_API_KEY` | Búsqueda semántica (RAG) | No |
| `NEXT_PUBLIC_SITE_URL` | URL pública del sitio, para la vista previa al compartirlo | No (Vercel la detecta sola) |

## Estructura del proyecto

Next.js reúne el frontend y el backend en un solo proyecto. Lo que no lleva etiqueta es compartido o de apoyo.

```text
ai-real-estate/
├── app/                              Páginas y API
│   ├── **/page.tsx, layout.tsx       [Frontend] Páginas y estructura común
│   ├── contacto/actions.ts           [Backend] Envío del formulario de contacto
│   └── api/assistant/                [Backend] API del asistente y de su clave de acceso
├── components/                       [Frontend] Componentes de la interfaz
├── lib/                              Lógica del proyecto
│   ├── finance/                      Motor financiero: inversión, riesgo y escenarios
│   ├── assistant/                    Formato del chat y verificación de cifras
│   ├── contact/                      Datos de contacto y validación del formulario
│   ├── config/                       Formatos, menú, imágenes permitidas y CSP
│   └── server/                       [Backend] Lógica exclusiva del servidor
│       ├── assistant/                Agente de IA: prompt, herramientas y llamadas a Claude
│       ├── assistant-tool-schemas.ts Validación de las herramientas de la IA
│       ├── rag.ts                    Búsqueda semántica (Voyage AI)
│       ├── assistant-access.ts       Clave de acceso y pase firmado
│       ├── turn-signature.ts         Firma de las respuestas del asistente
│       ├── rate-limit.ts             Límites de uso y tope diario (Upstash Redis)
│       ├── send-once.ts              Evita enviar dos veces el mismo mensaje
│       ├── request-origin.ts         Comprobación de origen (anti-CSRF)
│       ├── read-body.ts              Lectura y tamaño máximo de las peticiones
│       ├── security-log.ts           Registro de eventos de seguridad
│       └── describe-error.ts         Errores para el log, sin datos secretos
├── mocks/                            Catálogo simulado y embeddings
├── types/                            Tipos de TypeScript
├── public/                           Logos
├── docs/                             SECURITY.md y capturas de pantalla
├── scripts/                          Generación de embeddings y CSP del build
├── .github/                          CI y Dependabot
└── proxy.ts                          [Backend] Cabecera de seguridad (CSP) de cada página
```

Los módulos de `lib/server/` empiezan con `import 'server-only'`: si un componente del navegador importa uno por error, el build falla. Así las claves y la lógica privada no pueden acabar en el navegador.

Más detalle sobre la seguridad en [SECURITY.md](docs/SECURITY.md).

## Funcionalidades principales

- **Catálogo** (`/propiedades`): filtros y ficha con análisis de inversión.
- **Invertir** (`/invertir`): propiedades ordenadas por score.
- **Comparador** (`/comparar`): hasta 3 propiedades, con simulador de hipoteca.
- **Dashboard** (`/dashboard`): indicadores del mercado y tabla exportable a CSV.
- **Asistente de IA:** responde sobre el catálogo con cifras verificadas.
- **Contacto** (`/contacto`): formulario que llega por correo.
- **Modo oscuro y diseño móvil.**

## Usuario y contraseña de prueba

No hay cuentas: todo es público salvo el **asistente de IA**, que pide una **clave de acceso**. La clave se entrega en el formulario del TFM, no en el repositorio.

## Inspiración de diseño

- [Layers — Templates](https://www.getlayers.ai/templates)
