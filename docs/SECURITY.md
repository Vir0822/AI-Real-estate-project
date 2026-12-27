# Política de seguridad

## Cómo reportar una vulnerabilidad

Si encuentras un problema de seguridad en este proyecto, **no abras un issue público**. Usa la función
*Report a vulnerability* de la pestaña **Security** de este repositorio (reporte privado), con:

- qué encontraste y en qué parte del sitio;
- los pasos para reproducirlo;
- el impacto que crees que tiene.

Es un proyecto académico (TFM), así que la respuesta es de mejor esfuerzo, pero todo reporte se revisa.

## Auditoría OWASP Top 10 (diciembre de 2026)

El código se revisó contra el OWASP Top 10. No hubo hallazgos críticos ni altos; los nueve hallazgos de
severidad media o baja se corrigieron, cada uno con tests automáticos:

| # | Hallazgo | OWASP | Severidad | Corrección | Dónde |
|---|---|---|---|---|---|
| 1 | El cliente podía inventar turnos del asistente en el historial (jailbreak) | A04 | Media | Cada respuesta va firmada con HMAC-SHA256; un turno del asistente sin firma válida se rechaza (409) y el chat empieza de nuevo | `lib/server/turn-signature.ts`, `app/api/assistant/route.ts` |
| 2 | Un solo visitante podía agotar el tope diario global del asistente | A04 | Media | Además de 20 consultas cada 15 min, máximo 30 al día por IP | `app/api/assistant/route.ts` |
| 3 | La IP usada para el rate limit podía falsearse o compartirse entre todos | A07 | Media | Se usa `x-vercel-forwarded-for` (no falsificable) o la entrada de `x-forwarded-for` añadida por el proxy de confianza (`TRUSTED_PROXY_HOPS`) | `lib/server/rate-limit.ts` |
| 4 | Si Redis fallaba, el tope de gasto se multiplicaba por instancia | A04 | Baja | En producción el tope diario rechaza las consultas si no hay almacén compartido (fail closed) | `lib/server/rate-limit.ts` |
| 5 | El secreto del webhook de contacto era opcional y estático | A08 | Baja | Secreto obligatorio y petición firmada con HMAC sobre marca de tiempo y campos | `app/contacto/actions.ts` |
| 6 | No se registraban los eventos de seguridad | A09 | Baja | Log JSON de origen rechazado, rate limit, cuerpo demasiado grande, honeypot, turno falsificado y tope agotado, con la IP seudonimizada | `lib/server/security-log.ts` |
| 7 | Los errores revelaban qué variable de configuración faltaba | A05 | Baja | Mensajes genéricos al visitante y al modelo; el detalle solo va al log del servidor | `app/api/assistant/route.ts`, `lib/server/assistant/tools.ts` |
| 8 | CSP con `'unsafe-inline'` en scripts | A05 | Baja | `script-src-attr 'none'` (bloquea manejadores en línea como `onerror=`), `frame-src 'none'` y CSP estricta en `/api` | `proxy.ts`, `next.config.ts` |
| 9 | Acciones de GitHub fijadas por etiqueta | A08 | Baja | Fijadas por SHA de commit y sin credenciales persistidas en el checkout | `.github/workflows/ci.yml` |

### Segunda revisión (22 de diciembre de 2026)

Repetida sobre el código ya corregido y añadiendo los riesgos de LLM. Sin hallazgos críticos ni altos. Corregidos, con tests:

| # | Hallazgo | OWASP | Severidad | Corrección | Dónde |
|---|---|---|---|---|---|
| 10 | Una cifra dicha por el usuario recibía el sello "verificada con el motor" | LLM09 | Media | El sello solo cuenta datos del motor; lo que dijo el usuario se muestra aparte, como no verificado | `lib/assistant/figure-verification.ts`, `lib/server/assistant/run-turn.ts` |
| 11 | El límite de intentos de la clave se esquivaba rotando IPv6, o si Redis tardaba en responder | A07 | Media | IPv6 agrupada por /64, tope global de 300 intentos por hora y respaldo en memoria si Redis agota el tiempo | `lib/server/rate-limit.ts`, `app/api/assistant/access/route.ts` |
| 12 | El optimizador de imágenes aceptaba cualquier foto de Unsplash | A05 | Media | Lista exacta de las fotos que usa el sitio | `lib/config/remote-images.ts`, `next.config.ts` |
| 13 | El mensaje de contacto aceptaba HTML | A03 | Media | Se rechazan las etiquetas HTML | `lib/contact/contact-schema.ts` |
| 14 | Una cabecera de prefetch permitía recibir una página sin CSP | A05 | Baja | La CSP se aplica a todas las páginas, sin excepciones por cabecera | `proxy.ts` |
| 15 | Fuera de Vercel, `x-vercel-forwarded-for` podía falsificarse | A07 | Baja | Solo se lee cuando la app corre en Vercel (`VERCEL`) | `lib/server/rate-limit.ts` |
| 16 | El formulario de contacto no tenía un tope entre todos los visitantes | A04 | Baja | Máximo 100 mensajes al día en total | `app/contacto/actions.ts` |
| 17 | Un turno del asistente podía superar los 30 s de la función y gastar tokens sin dar respuesta | LLM10 | Baja | Tiempo límite de 24 s para el turno completo, reintentos y herramientas incluidos | `lib/server/assistant/run-turn.ts` |
| 18 | Un error de Upstash podía dejar la IP sin seudonimizar en el log | A09 | Baja | Se recorta el comando del mensaje de error antes de registrarlo | `lib/server/rate-limit.ts` |
| 19 | Aviso moderado de `pnpm audit` en una dependencia de desarrollo (`postcss-selector-parser`) | A06 | Baja | Versión corregida forzada con un override | `pnpm-workspace.yaml` |

### Tercera revisión (22 de diciembre de 2026)

Sin hallazgos críticos ni altos. Corregidos:

| # | Hallazgo | OWASP | Severidad | Corrección | Dónde |
|---|---|---|---|---|---|
| 20 | El sello daba por verificadas cifras que coincidían con números no financieros ("24hs", baños, id) | LLM09 | Media | Esos campos ya no cuentan como datos del motor | `lib/assistant/figure-verification.ts` |
| 21 | El webhook enviaba en claro el mismo secreto con el que se firma | A02 | Media | Solo viaja la firma, que Make comprueba; destino `https` y sin redirecciones; secreto cambiado | `app/contacto/actions.ts` |
| 22 | Se aceptaba una clave de acceso corta | A07 | Baja | Mínimo 16 caracteres en producción | `lib/server/assistant-access.ts` |
| 23 | Un error de red podía escribir una clave o una URL secreta en el log | A09 | Baja | Se registra solo el tipo de error y sus códigos | `lib/server/describe-error.ts` |
| 24 | No se registraban los accesos concedidos ni los pases inválidos | A09 | Baja | Dos eventos nuevos, sin la clave ni el pase | `lib/server/security-log.ts` |
| 25 | No se avisaba de qué servicios externos reciben los datos | A04 | Baja | Aviso en el chat y en el formulario | `components/assistant/assistant-panel.tsx`, `components/contact/contact-form.tsx` |
| 26 | Cabecera `X-Powered-By` y formularios de hasta 1 MB | A05 | Baja | Cabecera desactivada y límite de 20 KB | `next.config.ts` |
| 27 | El CI no auditaba las dependencias de desarrollo | A06 | Baja | Falla si hay avisos altos o críticos | `.github/workflows/ci.yml` |
| 28 | Una clave o URL de Redis mal copiada podía aparecer en el log, y la URL mal escrita tumbaba el chat y el formulario | A09 | Baja | Se registra solo el tipo de error; el fallo se trata como una caída de Redis | `lib/server/rate-limit.ts` |
| 29 | El sello no revisaba cifras escritas de otra forma ("24 por ciento", "5 sobre 100", "9,900,000 MXN") | LLM09 | Media | Se reconocen esos formatos y el prompt pide uno solo | `lib/assistant/figure-verification.ts`, `lib/server/assistant/prompts.ts` |
| 30 | Los números de un mensaje de error contaban como datos del motor | LLM09 | Baja | Los errores ya no cuentan | `lib/assistant/figure-verification.ts` |

### Cuarta revisión (26 de diciembre de 2026)

Sin hallazgos críticos ni altos. Corregidos:

| # | Hallazgo | OWASP | Severidad | Corrección | Dónde |
|---|---|---|---|---|---|
| 31 | Los límites de uso guardaban en Redis la IP sin seudonimizar | A02 | Media | La clave se guarda como HMAC-SHA256, igual en todas las instancias | `lib/server/rate-limit.ts` |
| 32 | Un envío demasiado grande a la ruta de la clave no quedaba registrado | A09 | Baja | Responde 413 y registra `body_too_large` | `lib/server/read-body.ts`, `app/api/assistant/access/route.ts` |

### Quinta revisión: frontend (26 de diciembre de 2026)

Sin hallazgos críticos, altos ni medios. Reproducidos en un navegador y corregidos:

| # | Hallazgo | OWASP | Severidad | Corrección | Dónde |
|---|---|---|---|---|---|
| 33 | Un enlace a `/contacto?propiedad=` con un valor inventado bloqueaba el formulario sin avisar, o hacía llegar al asesor una propiedad falsa | A04 | Baja | Solo se acepta un id del catálogo, en el navegador y en el servidor | `components/contact/contact-form.tsx`, `app/contacto/actions.ts` |
| 34 | Cada id inventado en `/propiedades/…` generaba una página 404 nueva y la guardaba en caché | A04 | Baja | `dynamicParams = false`: solo existen las propiedades del catálogo | `app/propiedades/[id]/page.tsx` |
| 35 | Una foto de la portada se pedía directamente a Unsplash, que recibía la IP del visitante sin figurar en el aviso de privacidad | A05 | Baja | Pasa por el optimizador del sitio, y la CSP ya no permite imágenes de otros dominios | `components/motion/liquid-reveal.tsx`, `proxy.ts` |
| 36 | Con el almacenamiento del navegador bloqueado, todo el sitio mostraba la pantalla de error | A04 | Baja | Un fallo al guardar ya no interrumpe la página | `components/compare/compare-context.tsx`, `components/theme/theme-toggle.tsx` |
| 37 | Dos envíos en el mismo instante mandaban dos mensajes, dos consultas de pago o gastaban dos intentos de la clave | A04 | Baja | Cerrojo inmediato en los tres formularios, además de los límites del servidor | `components/contact/contact-form.tsx`, `components/assistant/use-assistant-chat.ts`, `components/assistant/access-code-form.tsx` |
| 38 | La CSP permitía cualquier script en línea (limitación asumida hasta ahora) | A05 | Baja | Cada página estática lleva, además, una política con las huellas SHA-256 de sus propios scripts; un script inyectado se bloquea | `lib/config/inline-script-csp.ts`, `scripts/add-inline-script-csp.mjs` |
| 39 | Si se cortaba la conexión al enviar el formulario, salía la pantalla de error y se perdía lo escrito | A04 | Baja | Se avisa en el propio formulario y se conserva el texto | `components/contact/contact-form.tsx` |
| 40 | El bloqueo del doble envío (37) estaba solo en el navegador, y un reintento tras un corte podía duplicar el correo | A04 | Baja | El servidor reconoce durante 10 minutos un mensaje idéntico y lo envía una sola vez; solo guarda su HMAC | `lib/server/send-once.ts`, `app/contacto/actions.ts` |

### Sexta revisión: OWASP Top 10:2025 (26 de diciembre de 2026)

Sin hallazgos críticos, altos ni medios. Las revisiones anteriores usan la numeración de 2021; esta, la de la edición
2025, que añade **A10 (mal manejo de situaciones excepcionales)**. Corregidos, con tests:

| # | Hallazgo | OWASP 2025 | Severidad | Corrección | Dónde |
|---|---|---|---|---|---|
| 41 | Llamar a la acción del formulario con algo que no es un formulario provocaba un error 500 | A10 | Baja | Responde "Solicitud inválida" | `app/contacto/actions.ts` |
| 42 | Una petición cortada a la mitad en la API del asistente provocaba un error 500 | A10 | Baja | Responde 400; las dos rutas comparten la lectura y validación del JSON | `lib/server/read-body.ts` |
| 43 | La respuesta de Voyage AI se usaba sin validar: un vector de otro tamaño daba resultados al azar como si fueran buenos | A08 / A10 | Baja | Se valida con Zod, incluido el tamaño del vector | `lib/server/rag.ts` |
| 44 | Los nombres de ciudad del perfil del inversor no tenían longitud máxima | A06 | Baja | Máximo 80 caracteres | `lib/assistant/investor-profile-schema.ts` |

| Categoría 2025 | Estado |
|---|---|
| A01 Control de acceso (incluye SSRF) | Sin hallazgos: no hay cuentas ni datos privados, el asistente exige su pase y ninguna URL saliente depende del usuario |
| A02 Configuración | Sin hallazgos nuevos: CSP, HSTS y demás cabeceras; los errores no revelan la configuración |
| A03 Cadena de suministro | `pnpm audit` sin avisos, lockfile fijo en el CI, acciones fijadas por SHA, Dependabot |
| A04 Criptografía | Sin hallazgos: HMAC-SHA256, comparación en tiempo constante, webhook solo por `https` |
| A05 Inyección | Sin hallazgos: sin base de datos ni shell, Zod en las entradas, React escapa el texto, CSV neutralizado |
| A06 Diseño inseguro | Hallazgo 44 |
| A07 Autenticación | Sin hallazgos: clave de 16 caracteres o más, límite de intentos y cookie `HttpOnly` |
| A08 Integridad | Hallazgo 43 |
| A09 Registro y alertas | Eventos registrados sin datos personales. **Sin alertas automáticas**: ver limitaciones |
| A10 Situaciones excepcionales | Hallazgos 41 a 43 |

Categorías de la primera revisión sin hallazgos: **A01** (no hay cuentas ni datos privados; el catálogo es público y de
solo lectura), **A03** (no hay base de datos ni shell; las respuestas del modelo se pintan como elementos
React, nunca como HTML; el CSV exportado neutraliza fórmulas), **A06** (`pnpm audit` en CI y Dependabot
semanal) y **A10** (todas las peticiones salientes van a destinos fijos; ninguna URL depende del usuario).

### Séptima revisión: verificador de cifras y CSP (27 de diciembre de 2026)

Sin hallazgos críticos ni altos. Corregidos, con tests:

| # | Hallazgo | OWASP | Severidad | Corrección | Dónde |
|---|---|---|---|---|---|
| 45 | El sello aceptaba siempre "25%" y no distinguía "19% por encima" de "19% por debajo" | LLM09 | Media | El 25% solo vale si la frase habla de gastos, y se compara el sentido de la diferencia | `lib/assistant/figure-verification.ts` |
| 46 | Tras varias rondas de herramientas se perdía la respuesta ya pagada, y una respuesta cortada por longitud no avisaba | LLM10 | Baja | La última llamada responde siempre sin herramientas, y la respuesta cortada lo indica | `lib/server/assistant/run-turn.ts` |
| 47 | El sello no revisaba un score sin unidad ("score 99") ni cantidades como "500,000 USD" o "500k", y daba por buena una cifra en dólares si coincidía con un precio en pesos | LLM09 | Media | Se reconocen esos formatos, y una cantidad en otra moneda nunca cuenta como verificada | `lib/assistant/figure-verification.ts` |
| 48 | Direcciones parecidas a las de archivos internos (`/_next/staticX`, `/favicon.ico`) mostraban la página 404 sin la cabecera CSP | A02 | Baja | El proxy solo excluye las rutas internas exactas | `proxy.ts` |

## Qué hay implementado

| Amenaza | Defensa |
|---|---|
| Uso del asistente por cualquiera | Clave de acceso; al acertarla, pase firmado con HMAC (7 días) en una cookie `HttpOnly`, `SameSite=Strict`. Máximo 5 intentos cada 15 min por IP y 300 por hora entre todos |
| CSRF | El `Origin` debe coincidir con el `Host` en el asistente y en el formulario |
| Abuso del asistente y gasto | Límite por IP (ráfaga y diario), tope diario global, límite de 50 KB por petición, timeouts a servicios externos |
| Historial manipulado | Turnos del asistente firmados con HMAC; el historial debe empezar y terminar en el usuario |
| Entradas malformadas | Validación con Zod del body y de los argumentos que el modelo pasa a sus herramientas |
| Prompt injection | Reglas de alcance en el prompt y herramientas de solo lectura |
| Spam e inyección en el correo | Campo trampa, límite por IP y tope diario global, rechazo de saltos de línea y HTML, webhook firmado |
| XSS, clickjacking, MIME sniffing | CSP, HSTS, `X-Frame-Options`, `nosniff`, COOP/CORP |
| Abuso que pasa desapercibido | Eventos de seguridad en el log, sin datos personales |
| Cadena de suministro | `pnpm audit`, Dependabot, acciones del CI fijadas por SHA, token de solo lectura |

## Configuración necesaria en producción

| Variable | Obligatoria | Qué pasa sin ella |
|---|---|---|
| `ANTHROPIC_API_KEY` | Sí | El asistente no está disponible |
| `ASSISTANT_ACCESS_CODE` | Sí | El asistente no está disponible (fail closed). Usa una clave aleatoria de al menos 16 caracteres (una más corta cuenta como no configurada); cambiarla invalida los pases ya entregados |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Sí | El asistente rechaza todas las consultas (el tope de gasto no puede garantizarse) |
| `CONTACT_WEBHOOK_URL`, `CONTACT_WEBHOOK_SECRET` | Sí | El formulario de contacto muestra un error genérico y no envía nada |
| `VOYAGE_API_KEY` | No | La búsqueda semántica no está disponible; la búsqueda por filtros sí |
| `ASSISTANT_TURN_SECRET` | No | La clave de firma del chat se deriva de `ANTHROPIC_API_KEY`; al rotarla, los chats abiertos empiezan de nuevo |
| `LOG_SALT` | No | El hash de la IP en los logs cambia en cada instancia; el de los límites de uso se deriva del token de Redis |
| `TRUSTED_PROXY_HOPS` | No | Se asume un proxy delante (correcto en Vercel) |

El escenario de Make que recibe el webhook de contacto recalcula en su filtro el HMAC-SHA256, con el secreto, de
estas líneas unidas por un salto de línea: `contact:v1`, `x-webhook-timestamp`, `propertyId`, `phone`, `email`,
`name` y `message`. Lo compara con `x-webhook-signature` y descarta la petición si no coincide o si la marca de
tiempo tiene más de 5 minutos.

## Limitaciones asumidas

- Los eventos de seguridad se guardan en el log, pero nada avisa cuando ocurren: hay que mirarlo, o configurar alertas
  en la plataforma donde se despliegue.
- La cabecera CSP mantiene `'unsafe-inline'` en `script-src`, porque es igual para todas las páginas y un nonce
  solo funciona en páginas dinámicas. La restricción real la pone la etiqueta `<meta>` que `pnpm build` añade a cada
  página: si se construye con `next build` a secas, esa segunda política falta. Los estilos en línea siguen
  permitidos.
- Los límites por IP, el tope de intentos de la clave y el del formulario caen a memoria si Redis no responde (cada
  instancia cuenta por separado); el tope diario del asistente, en cambio, se cierra.
- El tope global de intentos de la clave (300 por hora) se puede agotar a propósito rotando direcciones IP: mientras
  dura, nadie nuevo puede entrar, ni con la clave correcta. Los pases ya entregados siguen funcionando. Es el precio
  de frenar la adivinación de la clave.
- El chequeo de `Origin` frena CSRF, no bots: para eso están el rate limit, el tope diario y el campo trampa.
- No hay cuentas de usuario: el asistente usa una sola clave compartida, que frena el gasto pero no identifica a nadie. Si se filtra, se cambia `ASSISTANT_ACCESS_CODE` y todos los pases dejan de valer.

## Qué no incluir en reportes ni en commits

Nunca pegues claves de API, la URL del webhook de contacto ni el contenido de `.env`. Si ves alguna en el
historial del repositorio, avisa por el canal privado de arriba para rotarla.
