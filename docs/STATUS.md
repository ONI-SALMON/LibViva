# STATUS (1-dic-2026, noche)

## Hecho y verificado (18 pruebas, typecheck, lint y build pasan)
- T0 repo Next.js 16 + TS + Tailwind + Vitest + Zod.
- T1 docs/PEY_NOTES.md con esquemas leídos del OpenAPI oficial de Pey.
- T2 cliente Pey (push, QR, enlace, transacción) con tope de monto en servidor.
- T4 webhook: firma Standard Webhooks sobre cuerpo crudo, idempotencia por webhook-id, confirmación con GET /transaction, comparación de monto, conciliación atómica (RPC).
- T5 migración SQL con RLS + función conciliar_cobro + vista de constancias.
- T7 extractor con visión (tool forzada + Zod), probado con un cliente simulado.

## NO verificado todavía (necesita llaves reales)
- Ningún cobro real contra Pey. Ninguna llamada real a Anthropic.
- Nombres exactos de headers de firma y formato del secreto del webhook.
- Dónde aparece `metadata` en el webhook (se asume `metadata.externalMetadata`).
- La migración SQL no se ha aplicado a ningún proyecto de Supabase.
- El webhook de payment link (evento distinto) no está implementado.

## Siguiente (T3, T6, T8+)
T3 primer cobro real (`pnpm pey:smoke`), T6 auth, T8 revisión de borrador, T9 lista y botón Cobrar, T10 tiempo real, T11 /demo, T12 constancia.
