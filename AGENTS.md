# Reglas del proyecto para asistentes de IA

AI Real Estate es una plataforma de **inversión** inmobiliaria en México (Next.js 16 + React 19 + TypeScript + Tailwind v4). Lee esto antes de cambiar código.

## Verificar cada cambio

Antes de dar un cambio por terminado, deben pasar los cuatro:

```bash
pnpm lint        # ESLint sin warnings
pnpm typecheck   # TypeScript estricto, sin variables ni parámetros sin usar
pnpm test        # Vitest
pnpm build       # build de producción
```

## Reglas del negocio

- Todo el catálogo está **en venta como inversión**: no hay alquileres ni estado "renta".
- Los precios están en **pesos mexicanos (MXN)**. Usa `formatCurrency` / `CATALOG_CURRENCY` de `lib/config/format.ts`, nunca una moneda escrita a mano.

## La IA explica, no calcula

- Las cifras financieras (rentabilidad, hipoteca, riesgo, escenarios) las calcula el motor determinista de `lib/finance/investment.ts`, `lib/finance/risk.ts` y `lib/finance/scenarios.ts`.
- El asistente obtiene esas cifras por *tool calling* y solo las explica. `lib/assistant/figure-verification.ts` comprueba que no invente números: no lo desactives.

## Seguridad

- **Nunca** leas, edites ni subas `.env`. Las variables nuevas se documentan en `.env.example`, sin valores reales.
- Toda entrada externa (formularios, API, herramientas del asistente) se valida con Zod.
- No quites el control de origen, la clave de acceso del asistente, el límite de uso ni las cabeceras de seguridad (`lib/server/assistant-access.ts`, `proxy.ts`, `lib/server/rate-limit.ts`, `next.config.ts`).
- No instales dependencias sin avisar, y no ejecutes `pnpm embeddings:generate`: usa la clave de pago de Voyage AI.

## Convenciones

- La interfaz está en español; los comentarios del código, en inglés.
- Cada test va al lado de su archivo (`lib/x.ts` → `lib/x.test.ts`). Los datos de prueba se crean con `lib/config/test-fixtures.ts`.
- Las utilidades compartidas viven en `lib/` (por ejemplo, `lib/finance/math.ts`): no dupliques funciones.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->