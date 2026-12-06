# Entregables del hackatón

## Frase de una línea (elegida)
**Foto a tu libreta, un cobro CoDi por cada nombre.**

Descartada: "La libreta del fiado que cobra sola por CoDi", porque el tendero revisa y confirma antes de cobrar; "cobra sola" prometería más de lo que hace. Descartada: "CoDi para la libreta del fiado", porque no muestra qué hace el producto.

Criterio: debe entenderse en una frase y poner CoDi/Pey en el centro, porque el reto es de ese patrocinador.

## Descripción del proyecto (≤ 500 palabras)
> Borrador. Antes de enviarla, cambiar lo que no se haya logrado con un cobro real.

**Libreta Viva** convierte la libreta de fiado de una tienda de barrio en cobros CoDi: la foto de la libreta se vuelve un cobro por cada nombre, y la deuda se tacha cuando Pey confirma el pago.

**El problema.** El fiado se anota a mano. Anotarlo es fácil; lo difícil es acordarse de cobrarlo, ir con cada persona y saber quién ya pagó.

**Qué hace.** El tendero fotografía una página de su libreta. Un modelo de visión (Claude o Gemini, elegible por configuración) lee nombres, conceptos y montos y los presenta como lista. El tendero revisa y corrige; hasta que confirma, nada se guarda. Después cada deuda puede cobrarse con CoDi: una notificación al celular del cliente o un QR. Cuando el cliente autoriza en su banco, Pey avisa por webhook y la deuda se marca como pagada en la pantalla del tendero.

**Cómo usa la API de Pey.** Crea cobros con `POST /codi/pn` (con respaldo a `POST /codi/qr`) y concilia con el webhook firmado y `GET /transaction/{id}`.

**Por qué no marca pagos falsos.** Una deuda pasa a pagada solo si la firma del aviso es válida y la transacción consultada a Pey está pagada por el monto exacto guardado. Un aviso repetido no cuenta dos veces. El monto nunca viene del navegador, hay un tope de cobro en servidor y la IA solo propone: el tendero decide.

**Qué se puede probar.** La landing incluye un simulador sin APIs con datos de ejemplo, y un cobro real de $0.01 que cualquiera puede pagar y ver conciliarse. Una constancia pública de buen pagador existe solo si la persona acepta.

**Estado honesto.** [Completar con lo verificado: cobros reales realizados, exactitud medida del extractor.] Las libretas de prueba fueron escritas a mano por el autor. No se ha validado con tenderos reales. No están construidos: recordatorios por WhatsApp, dictado por voz, cobro por enlace de pago en la interfaz ni varias sucursales.

**Tecnología.** Next.js, Supabase, Pey API (CoDi), Anthropic o Gemini para leer la foto, Vercel.

*(Aprox. 300 palabras.)*

## Guion de video (≤ 3 min)
| Tiempo | Pantalla | Qué decir |
|---|---|---|
| 0:00–0:20 | Libreta a mano → "Pagado" | Abrir con el momento final: una foto de la libreta, un cobro CoDi y la línea que se tacha sola. Luego una frase: el fiado vive en una libreta y lo difícil es cobrarlo. |
| 0:20–0:45 | Landing | Foto, el modelo lee, tú confirmas, un cobro CoDi por nombre. |
| 0:45–1:50 | App real | Foto → lista → corregir un monto → Cobrar → autorizar en el banco → "Pagado" por webhook. |
| 1:50–2:25 | `/presenta` diapositiva 4 | Firma válida, transacción consultada, monto exacto, aviso repetido sin efecto. |
| 2:25–2:45 | Constancia | Solo si el cliente acepta. |
| 2:45–3:00 | Cierre | Hoy funciona el recorrido completo; lo demás son ideas. |

Preparar antes de grabar: cobro con expiración mínima de 360 s (crearlo justo antes), libreta legible, celular con CoDi activo, ruido de fondo bajo.


## Plan B del demo en vivo
Grabar un video de respaldo del recorrido completo con un cobro real de $0.01, y tenerlo abierto en otra pestaña. Si el cobro en vivo falla (red, banco, webhook), reproducir el video y decirlo con claridad: "esto es la grabación del cobro real de ayer". No presentar el simulador como si fuera el cobro real.

## Antes de enviar
- Revisar la lista de premios del hackatón y confirmar a cuál de ellos apunta el proyecto además del reto CoDi + Pey. No asumir ninguno.
- Pedir permiso a una persona real que lleve fiado antes de usar su libreta en el video o en la landing. Sin testimonios inventados.
