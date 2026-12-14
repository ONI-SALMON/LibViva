# LibViva

Foto a la libreta de fiado, un cobro CoDi por cada nombre, y la deuda se tacha sola cuando el dinero llega. Hecho para el **Hackatón México 2026** (reto CoDi + API de Pey).

> **Estado al 2-dic-2026:** el código completo (app, API, webhook, landing, simulador y presentación) está escrito y pasa 29 pruebas automáticas. **Ningún cobro real contra Pey ni llamada real a Claude se ha ejecutado todavía**: faltan las llaves. Todo lo que dice "implementado" abajo significa "escrito y probado con datos simulados", no "probado con dinero real". Ver [Estado](#9-estado-y-siguientes-pasos).

Entrega: **12-dic-2026, 23:59 (CDMX)**. Retomar el trabajo: [`HANDOFF.md`](HANDOFF.md).

## Índice
1. [El reto](#1-el-reto-del-hackatón)
2. [Problema y propuesta](#2-problema-y-propuesta)
3. [Producto: alcance del MVP](#3-producto-alcance-del-mvp)
4. [Tecnología y arquitectura](#4-tecnología-y-arquitectura)
5. [Integración con Pey](#5-integración-con-pey)
6. [Inteligencia artificial](#6-inteligencia-artificial)
7. [Seguridad y consistencia](#7-seguridad-y-consistencia)
8. [Guion de demostración y validación](#8-guion-de-demostración-y-validación)
9. [Estado y siguientes pasos](#9-estado-y-siguientes-pasos)
10. [Puesta en marcha](#10-puesta-en-marcha)
11. [Recursos](#11-recursos)

## 1. El reto del hackatón
Construir un producto que use CoDi mediante la API de Pey. Modalidad en línea, participación individual. Las reglas oficiales y la rúbrica **no se han confirmado con los organizadores**; este proyecto asume que se valora un cobro real de punta a punta y lo busca explícitamente (sección 8).

## 2. Problema y propuesta
El fiado de una tienda de barrio vive en una libreta. Anotarlo es fácil; cobrarlo exige acordarse de cada persona, ir con cada una y saber quién ya pagó.

**Propuesta:** la libreta sigue siendo el punto de partida. Una foto de la página se convierte en una lista revisable de deudas, y cada deuda sale como cobro CoDi (notificación al celular o QR). Cuando Pey confirma el pago, la deuda se marca pagada.

| Quién | Qué necesita | Cómo lo atiende el prototipo |
|---|---|---|
| Tendero | No capturar de nuevo lo que ya escribió | Foto y revisión en lugar de captura manual |
| Tendero | Saber quién pagó sin preguntar | Estado en vivo y conciliación por webhook |
| Cliente | Pagar sin instalar nada | CoDi desde su app de banco |
| Cliente cumplido | Que se note que paga | Constancia pública, solo si acepta |

Estas necesidades son hipótesis del autor; **no se han validado con tenderos reales**. Las libretas de prueba son escritas a mano por el autor y así deben presentarse.

## 3. Producto: alcance del MVP
Flujo central:
1. El tendero entra con enlace mágico y crea su tienda.
2. Fotografía una página de la libreta (se reduce a 1600 px en el navegador).
3. Claude lee nombres, conceptos y montos.
4. El tendero revisa y corrige; las filas dudosas bloquean el botón de confirmar.
5. Se guardan clientes y deudas.
6. "Cobrar" por deuda: push CoDi al celular, con respaldo automático a QR.
7. El webhook firmado de Pey concilia y la pantalla pasa a "Pagado".

Pagos: `/pagos` (tendero) lista cobros con estado, totales, filtros y CSV, y se refresca sola mientras haya cobros en espera; la landing muestra un feed público y anónimo de los últimos cobros reales de la demo (`GET /api/demo/pagos`: solo monto, canal, estado y hora). Sin QA con datos reales todavía.

Cámara: visor en vivo con guía de encuadre y linterna (`getUserMedia`), con respaldo a la cámara nativa o galería; se usa en `/libreta/nueva` y en el simulador de la landing (lectura pública sin guardar nada: `POST /api/demo/extraer`, límite por IP aproximado y por instancia). Aún no probada en un celular real.

Extras: `/demo` (cobro real de $0.01 contra una tienda demo), constancia pública con consentimiento, landing con simulador sin APIs (`/`), modo presentación (`/presenta`) y lista de prueba (`/prueba`).

**No construido:** cobro por enlace de pago en la interfaz y su webhook, recordatorios por WhatsApp, varias sucursales. El dictado por voz sí existe (navegador a texto, misma revisión que la foto).

## 4. Tecnología y arquitectura
Next.js 16 (App Router), React 19, TypeScript estricto, Tailwind 4, Zod 4, Supabase (Postgres, Auth, RLS), Anthropic API (`claude-sonnet-5-5`, visión), Vitest. Despliegue en Vercel. Decisiones en [`docs/decisiones/`](docs/decisiones/).

```mermaid
flowchart LR
  T[Tendero · celular] -->|foto| A[Next.js API]
  A -->|visión| C[Claude]
  C -->|borrador| T
  T -->|confirma| A
  A -->|guarda| S[(Supabase)]
  T -->|Cobrar| A
  A -->|POST /codi/pn o /codi/qr| P[Pey API]
  P -->|CoDi| B[App del banco del cliente]
  B -->|autoriza| P
  P -->|webhook firmado| W[/api/webhooks/pey]
  W -->|GET /transaction| P
  W -->|conciliar_cobro| S
  T -.->|sondeo 2 s| A
```

Estructura: `src/server/` (dinero, Pey, webhook, extractor, servicios), `src/app/api/` (rutas), `src/components/` (UI y landing), `supabase/migrations/` (esquema), `scripts/` (humo y webhook de prueba), `tests/`.

## 5. Integración con Pey
Detalle verificado en [`docs/PEY_NOTES.md`](docs/PEY_NOTES.md).

| Uso | Endpoint |
|---|---|
| Push CoDi al celular | `POST /codi/pn` |
| QR CoDi | `POST /codi/qr` |
| Confirmar un pago | `GET /transaction/{id}` |
| Enlace de pago (solo cliente, sin UI) | `POST /payment-link/create` |

Base `https://api.pey.mx`, autenticación `Bearer`. **No hay sandbox**: toda prueba mueve dinero real, por eso existe el tope `MAX_CHARGE_CENTS` (por defecto $1.00). Los webhooks usan Standard Webhooks; los nombres exactos de cabeceras, el formato del secreto y el lugar del `metadata` **están sin verificar** hasta el primer pago real.

## 6. Inteligencia artificial
Claude se usa en un solo punto: leer la libreta. La respuesta se fuerza a una llamada de herramienta (`registrar_libreta`) y se valida con Zod. El modelo **nunca guarda nada**; solo propone un borrador que el tendero confirma. La meta de exactitud es ≥ 85 % sobre 10 libretas de estilos distintos; **aún no se ha medido**.

## 7. Seguridad y consistencia
- Una deuda pasa a pagada solo con webhook de firma válida **y** `GET /transaction/{id}` = `PAID` con el monto exacto.
- Idempotencia por `webhook-id`: un aviso repetido no duplica nada.
- El monto sale de la deuda guardada, nunca del navegador; dinero en centavos enteros.
- Tope de cobro en servidor; llaves solo del lado servidor.
- Nada se guarda sin revisión humana; la constancia pública requiere consentimiento.

Estas son reglas de implementación cubiertas por pruebas con datos simulados, no garantías probadas en producción.

## 8. Guion de demostración y validación
Guion de video de 3 minutos en [`docs/ENTREGA.md`](docs/ENTREGA.md) y en `/presenta`. Validaciones a ejecutar con llaves reales:
1. `pnpm pey:smoke`: cobro real de $0.01 a tu propio celular.
2. Pagar y ver el estado "pagado" por webhook.
3. Libreta manuscrita → revisión → confirmar → cobrar por push y por QR.
4. Reenviar el mismo webhook: no se duplica.
5. Firma inválida: respuesta 401.
6. `/demo` desde otro celular.

## 9. Estado y siguientes pasos
| Componente | Estado |
|---|---|
| Cliente Pey, webhook, conciliación, esquema SQL | Escrito y probado con datos simulados |
| Extractor con visión | Escrito; sin llamada real ni medición de exactitud |
| Auth, captura, revisión, cobros, demo, constancia | Escrito; sin QA en celular real |
| Landing, simulador, presentación, lista de prueba | Hecho y revisado en navegador de escritorio y móvil emulado |
| Migración SQL | No aplicada a ningún proyecto |
| Despliegue | Vercel; ver `HANDOFF.md` |

Siguientes pasos en orden: llaves y migración → primer cobro real → confirmar cabeceras del webhook → libretas de prueba y medición → QA en celular → íconos PWA → video y descripción.

## 10. Puesta en marcha
1. `pnpm install` · `cp .env.example .env.local`
2. Pey: API key en https://portal.pey.mx → `PEY_API_KEY`.
3. `ANTHROPIC_API_KEY`.
4. Supabase: proyecto, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`; ejecutar `supabase/migrations/0001_init.sql`; Auth → Email activado y URL de redirección `/auth/callback`.
5. `pnpm check` (tipos, lint, 29 pruebas, build; no necesitan llaves).
6. `pnpm pey:smoke` (QR) o `SMOKE_PHONE=55XXXXXXXX pnpm pey:smoke` (push).
7. Vercel con las mismas variables; en Pey → Developer → Create Webhook → `https://TU-DOMINIO/api/webhooks/pey`; secreto en `PEY_WEBHOOK_SECRET`.
8. `DEMO_TIENDA_ID` con el id de tu tienda demo. Abre `/prueba` para ver qué variables faltan.

Scripts: `pnpm dev` · `check` · `test` · `pey:smoke` · `webhook:test`.

## 11. Recursos
- Pey: https://docs.pey.mx/en/ · https://docs.pey.mx/openapi.json
- Documentación de referencia de estilo: https://github.com/carlosgdelvalle/tienditapp
- [`docs/PLAN.md`](docs/PLAN.md) · [`docs/PEY_NOTES.md`](docs/PEY_NOTES.md) · [`docs/STATUS.md`](docs/STATUS.md) · [`CLAUDE.md`](CLAUDE.md)

### Proveedor de visión
`VISION_PROVIDER=anthropic` (por defecto) o `gemini`; define también la llave correspondiente. Detalle en `docs/decisiones/0007-selector-proveedor-vision.md`.
