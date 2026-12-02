# CLAUDE.md — Libreta Viva

Hackatón México (CoDi + API de Pey). Entrega final: **12-dic-2026, 23:59 CDMX** (apunta a entregar el 11). Solo dev: una persona + Claude Code.
Lee `docs/PLAN.md` antes de cualquier tarea. Trabaja **una tarea a la vez**, en el orden de PLAN.md §7.

## Qué es
PWA para tenderos: foto de la libreta de fiado → IA con visión extrae deudas → revisión humana → cobrar cada deuda con CoDi (push / QR / enlace) vía API de Pey → webhook concilia → "Pagado". Constancia de buen pagador opcional y con consentimiento.

## Reglas inviolables (dinero real)
1. **Una deuda solo pasa a `pagada` si Pey lo confirma**: webhook con firma válida **y** `GET /transaction/{id}` con estado pagado y monto exacto. Nunca por lo que diga el navegador.
2. La API key de Pey y la de Anthropic **solo en el servidor** (`process.env`, sin prefijo `NEXT_PUBLIC_`). Nunca en el repo, logs ni respuestas. `.env.local` en `.gitignore`; mantener `.env.example` sin valores.
3. **Tope de monto en servidor**: variable `MAX_CHARGE_CENTS` (por defecto 100 = $1.00). Rechazar cobros mayores con 400. Todas las pruebas reales son de $0.01.
4. Dinero en **centavos enteros** (`integer`). Nunca `float`.
5. Webhooks: verificar firma (Standard Webhooks) con el cuerpo **crudo**; idempotencia por id de evento (tabla `eventos_webhook`, clave única); responder 2xx rápido; ante duda, devolver 4xx y no tocar saldos.
6. El LLM **nunca** guarda en base de datos por sí mismo: la extracción siempre pasa por pantalla de revisión y confirmación del tendero.
7. Privacidad: guardar solo nombre y teléfono del deudor. La constancia pública requiere `consentimiento_constancia = true`. No loguear teléfonos completos (enmascarar).
8. Prohibido simular integración: nada de mocks que aparenten cobro real en la demo. Los mocks solo existen en tests y deben nombrarse `mock*`.
9. No inventes campos de la API de Pey. Si falta un dato, léelo en https://docs.pey.mx/en/ y anota lo verificado en `docs/PEY_NOTES.md`. Si algo no se puede verificar, déjalo marcado `TODO(verificar)`.
10. "Creo que funciona" no es evidencia. Cada tarea termina con: test pasando + comando/URL que lo demuestre.

## Flujo por tarea
spec corta (3-5 líneas) → test que falla → implementación mínima → `pnpm test && pnpm typecheck && pnpm lint` → verificación manual → commit pequeño (Conventional Commits). Si una tarea supera ~2 h, divídela.

## Stack
Next.js (App Router) + TypeScript estricto + Tailwind + Supabase (Postgres, Auth, Storage, Cron) + Vercel. Tests: Vitest. Validación: Zod. IA: API de Anthropic, modelo `claude-sonnet-5-5` con visión y salida estructurada.

## Convenciones
- Código y commits en inglés; textos de UI en español de México, tono cercano y sin tecnicismos.
- Server-only: `src/server/**` (cliente Pey, Anthropic, Supabase service role). Importar eso desde componentes de cliente es un error.
- Rutas de API: `src/app/api/**/route.ts`, siempre validar entrada con Zod y devolver `{ ok, error? }`.
- Mobile-first: se diseña para 390 px de ancho; botones ≥ 48 px.

## Recorte si hay retraso (en este orden, de lo primero que se sacrifica)
1) recordatorios automáticos 2) dictado por voz 3) constancia pública (dejar solo la vista interna) 4) enlace de pago. **Nunca recortar**: cobro push, QR de respaldo, webhook + verificación, revisión humana, botón "Págale tú mismo".

## Mapa de documentos
`docs/PLAN.md` plan técnico · `docs/PEY_NOTES.md` lo verificado de la API · `docs/DEMO.md` guion de video · `docs/DECISIONS.md` decisiones y supuestos.
