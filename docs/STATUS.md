# STATUS (2-dic-2026) — ver también README §9 y HANDOFF.md

## Hecho y verificado (29 pruebas, typecheck, lint y build pasan; prueba de humo local con servidor real)
- T0-T2, T4, T5, T7 (ver commit anterior): repo, PEY_NOTES, cliente Pey con tope, webhook firmado + idempotente + confirmado con Pey, esquema SQL con RLS, extractor con visión.
- T6 login por enlace mágico + alta de tienda.
- T8 captura de foto (redimensionada a 1600 px) + pantalla de revisión editable; nada se guarda sin confirmar; filas dudosas bloquean el botón.
- T9 lista de deudores + Cobrar (push, con respaldo automático a QR si falla o no hay celular).
- T10 estado en vivo por sondeo cada 2 s + "¡Pagado!" con sonido.
- T11 /demo "Págale tú mismo" ($0.01 fijo, límite global, solo contra DEMO_TIENDA_ID).
- T12 constancia pública con consentimiento.
- Scripts: pey:smoke, webhook:test.

## Comprobado en ejecución real del servidor (con llaves falsas)
- Firma inválida -> 401. Firma válida -> pasa la verificación (y falla en la BD falsa con 500, sin marcar nada pagado).
- Rutas protegidas sin sesión -> 401. /demo sin configurar -> 503. Páginas /demo, /login, manifest -> 200.

## NO verificado (necesita llaves/servicios reales)
- Ningún cobro real contra Pey; ninguna llamada real a Anthropic; la migración no se ha aplicado a Supabase.
- Headers y secreto del webhook de Pey, ubicación del metadata, comportamiento ante 503.
- La UI no se ha visto en un navegador ni en un celular (no hay navegador en este entorno): falta QA visual.
- Exactitud del extractor con libretas reales (T7 meta >= 85 %): falta crear las libretas de prueba y medirla.

## Pendiente
T13 pulido/QA móvil, íconos PWA, T14 entregables (README final, descripción, video), T15 recordatorios (opcional), enlace de pago (opcional).
