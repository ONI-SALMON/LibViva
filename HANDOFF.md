# HANDOFF — cómo retomar (2-dic-2026)

## Dónde estamos
Código completo y con pruebas en verde (`pnpm check`: 29 pruebas). **Nada se ha probado con llaves reales.** El sitio de Vercel conectado a este repositorio es lo que ven los jueces.

## Lo primero que hay que hacer (en este orden)
1. Crear proyecto Supabase y ejecutar `supabase/migrations/0001_init.sql`.
2. Poner las variables en Vercel (lista en `.env.example`; `/prueba` muestra cuáles faltan).
3. `pnpm pey:smoke`: primer cobro real de $0.01.
4. Registrar el webhook de Pey y pagar. Revisar en el portal "Webhook Logs":
   - cabeceras `webhook-id`, `webhook-timestamp`, `webhook-signature`;
   - formato del secreto (¿`whsec_`?);
   - dónde cae el `metadata` enviado;
   - si Pey reintenta y qué espera como respuesta.
   Si algo difiere, ajustar `src/server/pey/webhook.ts` y su prueba.
5. Crear tienda demo, poner su id en `DEMO_TIENDA_ID`, probar `/demo`.
6. Escribir 10 libretas a mano (estilos distintos) y medir exactitud (meta ≥ 85 %).
7. QA en celular real (botones ≥ 48 px, cámara, QR).
8. Íconos PNG de la PWA (`src/app/manifest.ts`).
9. Grabar el video con `/presenta` y enviar la descripción de `docs/ENTREGA.md`.

## Reglas que no se rompen
Ver `CLAUDE.md`: pagado solo con confirmación de Pey, sin secretos en el cliente, tope de cobro, centavos enteros, idempotencia, revisión humana, sin simulaciones presentadas como reales.

## Pendiente de confirmar con los organizadores
Rúbrica y reglas oficiales; si la postulación se cierra antes del 12-dic (posible 10-dic); si hace falta CLABE registrada para CoDi.

## Archivos clave
`README.md` · `docs/PLAN.md` · `docs/PEY_NOTES.md` · `docs/STATUS.md` · `docs/decisiones/` · `docs/ENTREGA.md`.

## Proveedor de visión (Claude o Gemini)
Variable `VISION_PROVIDER=anthropic|gemini`. Pon la llave del elegido (`ANTHROPIC_API_KEY` o `GEMINI_API_KEY`) y opcionalmente `GEMINI_MODEL` (por defecto `gemini-3.8-flash`). `/api/salud` reporta `proveedorVision`. Sin probar con llave real de Gemini. Ver `docs/decisiones/0007-selector-proveedor-vision.md`.
