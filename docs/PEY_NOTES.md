# PEY_NOTES — lo verificado de la API de Pey

Fuente: https://docs.pey.mx/en/ y https://docs.pey.mx/openapi.json (leído 1-dic-2026). El OpenAPI es de 148 507 caracteres y solo pude leer los primeros 100 000: los esquemas de abajo vienen de esa parte. Todo lo no confirmado está marcado `TODO(verificar)`.

## Entorno
- Producción: `https://api.pey.mx`; portal `https://portal.pey.mx`.
- **Sandbox: NO existe** ("Coming soon"). Las pruebas se hacen en producción con montos pequeños (ej. $0.01 MXN) con bancos reales. Hay una cuenta bancaria de prueba mientras se activa la cuenta propia.
- Gratis "por ahora". Límites de tasa, topes de monto (salvo los de abajo) y códigos de error: **no documentados**.
- Auth: `Authorization: Bearer <api-key>` (la key se crea en el portal).

## Endpoints (según OpenAPI)
| Método | Ruta | Notas |
|---|---|---|
| POST | `/codi/qr` | 201 |
| POST | `/codi/pn` | 200 |
| POST | `/payment-link/create` | 200 |
| POST | `/payment-link/update` | — |
| GET | `/payment-link/{id}` | — |
| POST | `/bank-account` · GET `/bank-account/{id}` | registrar CLABE; cuenta debe tener `codiStatus: ACTIVE` para usarse como `bankAccountId` |
| GET | `/transaction/{id}` | 404 si no existe o es de otra API key |

### POST /codi/qr
Request: `amount` (number, requerido, MXN, 0 = el pagador elige) · `concept` (≤ 40 car.) · `expiration` (int, **segundos**, 0 = sin expiración, mínimo 360 si se usa) · `numRef` (`^[0-9]{1,7}$`, def. "0") · `generateImage` (bool) · `bankAccountId` (ULID, opcional) · `metadata` (≤ 50 pares, claves ≤ 40 car., valores escalares ≤ 500 car.).
Response 201: `id` (**IDC de Banxico, no es el transactionId**) · `qrString` · `qrImage` (base64 PNG o null).

### POST /codi/pn
Request: `amount` (number, > 0 y ≤ 1 000 000, MXN) · `phoneNumber` (`^[0-9]{10}$`) · `concept` · `expiration` (int, mínimo y default 360 s) · `numRef` · `bankAccountId` · `metadata`.
Response 200: `transactionId` (ULID, sirve para rastrear) · `codiId` (folio de 20 dígitos).

### POST /payment-link/create
Request: `amount` (> 0), `successUrl` (HTTPS, requerido), `backUrl` (HTTPS, requerido), `hasTip`, `clientReferenceId` (≤ 255), `metadata`, `isMultiplePayments`.
Response 200: `id` (ULID), `url`.

### GET /transaction/{id}
Response 200: `id`, `status` (`PENDING` | `PAID`), `amount` (MXN, total), `amountBreakdown` {base, tip, fee}, `currency`, `paymentMethod` (`CARD`|`CODI`), `payableType` (`PAYMENT_LINK`|`API_CODI_QR`|`API_CODI_PN`), `payableId`, `description?`, `applicationFee?`, `dateCreated` (s), `datePaid?` (s, solo si pagó), `metadata`.

## Webhooks
- Se configuran en portal → Developer → engranaje de la API key → "Create Webhook". **Un webhook por API key.** El secreto aparece una vez creado (se puede rotar). Formato del secreto: `TODO(verificar)`.
- Firma: Standard Webhooks. Documentado: `webhook-id` como clave de idempotencia. Los headers de firma y timestamp **no están listados** en la doc; el estándar usa `webhook-signature` y `webhook-timestamp` (`TODO(verificar)` con un evento real). Se valida con el **cuerpo crudo**.
- Respuesta esperada y reintentos: **no documentados**. Logs de entrega en el portal ("Webhook Logs").
- Eventos: `codi.qr.payment_received`, `codi.pn.payment_received`, `payment link status update` (payload de este último: `TODO(verificar)`).
- Payload `codi.pn.payment_received`: `amount` (number, MXN), `apiKeyId`, `bankAccountId?`, `concept`, `datePaid` (s), `metadata` (con `clabe`, `bankCode`, `accountType`, `description`, `trackingKey`, `externalMetadata`), `numRef`, `transactionId` (ULID), `type`.
- Payload `codi.qr.payment_received`: `amount`, `apiKeyId`, `codiQrId`, `concept`, `datePaid`, `numRef`, `transactionId`, `type`.
- Dónde cae el `metadata` que enviamos al crear el cobro: probablemente en `metadata.externalMetadata` (`TODO(verificar)` con un pago real).

## Consecuencias de diseño
1. QR: al crear solo obtenemos `id` (IDC), no `transactionId`. Guardamos `pey_codi_id` y conciliamos por `codiQrId` o por `transactionId` del webhook.
2. Sin sandbox: el tope `MAX_CHARGE_CENTS` en servidor es obligatorio.
3. `expiration` mínimo 360 s: el QR/push de la demo en vivo debe crearse justo antes de usarse.
4. Conciliar siempre con `GET /transaction/{id}` (`status = PAID`, `amount` igual).

## Preguntas abiertas para Pey / organizadores
- Formato del secreto del webhook y nombres exactos de los headers.
- ¿Cuánto reintenta el webhook y qué espera como respuesta?
- ¿Cómo se registra y activa una CLABE para el evento (`/bank-account`)?
- ¿Hay topes por transacción en producción?
