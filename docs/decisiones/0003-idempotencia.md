# 0003 · Idempotencia por `webhook-id`
**Estado:** aceptada · 1-dic-2026

**Contexto.** Los webhooks pueden repetirse. Pey documenta `webhook-id` como clave de idempotencia; no documenta política de reintentos.

**Decisión.** Cada `webhook-id` se registra en `eventos_webhook`; un aviso ya visto responde éxito sin efectos. Los cobros se concilian por `transactionId` o `codiQrId`.

**Consecuencias.** Reenviar el mismo aviso no duplica el cobro ni el total. Pey no ofrece idempotencia al crear cobros, así que un doble clic podría crear dos: la UI deshabilita el botón mientras se crea.
