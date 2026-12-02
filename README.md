# Libreta Viva

La libreta de fiado de siempre, ahora cobra sola con CoDi. Foto de la libreta → IA con visión extrae las deudas → el tendero revisa → cobra con CoDi (push o QR) vía la API de Pey → el webhook concilia → "¡Pagado!".

Hackatón México 2026 (CoDi + API de Pey). Entrega: **12-dic-2026, 23:59 CDMX**. Reglas de trabajo para Claude Code en `CLAUDE.md`; plan en `docs/PLAN.md`; lo verificado de Pey en `docs/PEY_NOTES.md`; estado en `docs/STATUS.md`.

## Mañana: puesta en marcha (≈ 1-2 h)

1. **Instalar:** `pnpm install` · `cp .env.example .env.local`
2. **Pey:** crea tu API key en https://portal.pey.mx (Developer) y pide la CLABE del evento. Pon `PEY_API_KEY` en `.env.local`.
3. **Anthropic:** pon `ANTHROPIC_API_KEY`.
4. **Supabase:**
   - Crea un proyecto y copia `SUPABASE_URL`, la `service_role` key y la `anon` key (`NEXT_PUBLIC_*`).
   - Ejecuta `supabase/migrations/0001_init.sql` (SQL Editor, o `supabase db push`).
   - Auth → Providers: Email (magic link) activado. Auth → URL Configuration: pon tu URL de Vercel (y `http://localhost:3000`) como Site URL / Redirect URL con `/auth/callback`.
5. **Primer cobro real de $0.01 (sin sandbox):** `pnpm pey:smoke` (QR) · `SMOKE_PHONE=55XXXXXXXX pnpm pey:smoke` (push; autoriza en tu app bancaria).
6. **Correr los tests:** `pnpm check` (typecheck + lint + 29 tests + build). Los tests no necesitan llaves.
7. **Desplegar en Vercel** con las mismas variables. Luego en el portal de Pey → Developer → engranaje de tu key → **Create Webhook** con `https://TU-DOMINIO/api/webhooks/pey`; copia el secreto a `PEY_WEBHOOK_SECRET` y redeploy.
8. **Demo pública:** entra a la app, crea tu tienda, copia su `id` (tabla `tiendas` en Supabase) a `DEMO_TIENDA_ID` y redeploy. Prueba `/demo`.

## Lo PRIMERO que hay que confirmar con un pago real
Estos puntos no están documentados por Pey y el código asume el estándar. Revisa en el portal ("Webhook Logs") y en `/api/webhooks/pey`:
- Que los headers sean `webhook-id`, `webhook-timestamp`, `webhook-signature` y que el secreto funcione con la librería `standardwebhooks` (si el secreto no empieza con `whsec_`, ver `docs/PEY_NOTES.md`).
- Que un QR pagado traiga `transactionId` y `codiQrId` (se concilia por cualquiera de los dos).
- Qué responde Pey si recibe 503 (se usa para pedir reintento) y si reintenta.

## Seguridad (resumen)
- Una deuda solo pasa a pagada con webhook firmado **y** `GET /transaction/{id}` = `PAID` con monto exacto.
- Tope de monto en servidor (`MAX_CHARGE_CENTS`, por defecto $1.00). Llaves solo en servidor.
- El monto del cobro sale de la deuda guardada, nunca del cliente.
- Ninguna deuda se guarda sin que el tendero revise y confirme el borrador de la IA.
- La constancia pública solo existe con consentimiento explícito.

## Límites conocidos (honestos)
- El pago por **enlace de pago** está en el cliente de Pey pero no en la UI ni en el webhook (evento distinto, payload sin verificar).
- La UI sondea el estado cada 2 s (no usa Realtime). Suficiente para la demo.
- El rate limit de `/demo` es global por ventana (20 cobros / 10 min), no por IP.
- Faltan íconos PNG para que la PWA sea instalable (ver `src/app/manifest.ts`).
- Sin tienda real: las libretas de prueba son recreadas a mano y así deben presentarse.

## Scripts
`pnpm dev` · `pnpm check` · `pnpm test` · `pnpm pey:smoke` · `pnpm webhook:test` (envía un webhook firmado a tu servidor; para conciliar de verdad necesita el `TX_ID` real de un pago).
