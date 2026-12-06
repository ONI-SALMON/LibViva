# Entregables del hackatón

Requisitos oficiales (hackatonmexico.com/reglas, Sección 10): nombre y descripción (≤500 palabras, con el uso explícito de la API de pey), demo pública, video de ≤3 minutos, instrucciones de prueba (≤1000 palabras), declaración de componentes previos y de terceros, y lista final de integrantes. El repositorio es opcional. Postulación cierra el 10-dic 23:59; entregas el 12-dic 23:59 (CDMX).

## Frase de una línea (elegida)
**Foto a tu libreta, un cobro CoDi por cada nombre.**

## Descripción del proyecto (≤ 500 palabras)
> Si ya hiciste un cobro real, agrega al final de «Qué se puede probar»: «Se verificó un cobro real de $0.01 de punta a punta.»

**El problema.** En muchas tiendas de barrio el fiado vive en una libreta de papel. Anotar es fácil; lo difícil es acordarse de cobrar, ir con cada persona y saber quién ya pagó. Imagina el cierre del día: la libreta abierta, veinte nombres con cantidades a lápiz, y ninguna forma rápida de saber cuánto falta ni de pedirlo sin ir a tocar puertas. El dinero está ahí, pero cobrarlo cuesta tiempo y confianza.

**Qué hace LibViva.** El tendero fotografía una página de su libreta. Un modelo de visión lee nombres y montos y los muestra como lista. El tendero corrige lo que haga falta y confirma; hasta entonces no se guarda nada. Después cada deuda se cobra con CoDi, sin terminal y sin cambiar su forma de llevar las cuentas.

**Cómo usa CoDi y la API de pey.** CoDi es el centro del producto: sin él la foto sería solo una lista. Cada cobro se crea con POST /codi/pn, que envía el Mensaje de Cobro a la app bancaria del cliente; si no se puede, se crea un QR con POST /codi/qr. Cuando el cliente autoriza en su banco, pey avisa por webhook firmado (Standard Webhooks) y LibViva consulta GET /transaction/{id} antes de marcar la deuda como pagada. La línea de la libreta se tacha sola cuando el dinero llega.

**Por qué no marca pagos falsos.** Una deuda pasa a pagada solo si la firma del aviso es válida y la transacción consultada a pey está pagada por el monto exacto guardado. Un aviso repetido no cuenta dos veces, el monto nunca viene del navegador y hay un tope de cobro en el servidor. La inteligencia artificial solo propone: el tendero decide. Una constancia pública de buen pagador existe solo si la persona acepta.

**Qué se puede probar.** En libviva.vercel.app hay un simulador sin APIs y lectura real de fotos con la cámara, sin cuenta. Las instrucciones de prueba están en la entrega.

**Estado honesto.** Las libretas de prueba las escribió el autor; no se ha validado con tenderos reales. No están construidos: recordatorios por WhatsApp, dictado por voz, cobro por enlace de pago en la interfaz ni varias sucursales.

## Instrucciones de prueba (≤ 1000 palabras)
Dirección: https://libviva.vercel.app. Ninguna de estas pruebas requiere cuenta.

**1. Simulador sin APIs (1 minuto).** En la landing, en la sección de prueba, pulsa «Usar la de ejemplo». Aparece una libreta de ejemplo y la lista que se leyó. Puedes corregir cualquier nombre o monto, desmarcar filas y agregar una que no se leyó. Al confirmar, cada deuda tiene el botón «Cobrar con CoDi»; al pulsarlo se simula la espera y el pago, y la línea se tacha. Esta parte es una simulación y está rotulada así: no envía ningún cobro.

**2. Lectura de una libreta real.** En el mismo simulador pulsa «Usar mi cámara» y fotografía una página escrita a mano, completa, derecha y con buena luz. Si el navegador no da acceso a la cámara, la ventana ofrece abrir la cámara del celular o elegir una foto de la galería. La foto se envía a un modelo de visión (Claude o Gemini, según la configuración del despliegue), se devuelve como lista y no se guarda. Si falla, el mensaje indica si faltó la configuración del modelo, si no se pudo contactar o si la foto no se alcanza a leer.

**3. Cobro CoDi real de $0.01.** En la landing pulsa «Págale tú mismo $0.01» (aparece solo si el despliegue tiene configurados pey, la base de datos y la tienda demo; si no aparece, el texto lo dice). Se abre la pantalla de demo. Elige «Mostrar QR para pagar» y escanéalo con la app de tu banco, o escribe tu celular de 10 dígitos para recibir el Mensaje de Cobro y autorízalo en tu banco. Necesitas una cuenta bancaria con CoDi activado. Al autorizar, la pantalla cambia a «Pagado» cuando pey avisa por webhook firmado y el servidor confirma la transacción con GET /transaction/{id}. El monto es siempre $0.01 y hay un tope de cobro en el servidor. En la misma landing, la tabla «Pagos en vivo» muestra los últimos cobros de demo, anónimos.

**4. Presentación y lista de verificación.** /presenta es una presentación de 3 minutos del recorrido, con flechas del teclado. /prueba muestra qué piezas están activas en este despliegue.

**5. App del tendero (opcional).** Entra por /login con tu correo: llega un enlace de un solo uso, sin contraseña. Crea una tienda, fotografía una página, revisa y corrige la lista, confirma, cobra una deuda con CoDi y mira el historial en «Pagos». Para cobrar a una persona real necesitas su celular o que escanee el QR. No cobres montos distintos a la prueba: el tope del servidor es de $1.00 por defecto.

**Qué no hay.** No hay recordatorios por WhatsApp, cobro por enlace de pago en la interfaz ni varias sucursales.

**Si algo falla.** Revisa /api/salud, que indica qué piezas están configuradas, sin mostrar llaves.

**Declaración de componentes previos y de terceros (Sección 9).**

**Código y diseños previos.** No había código ni diseño previo del proyecto. Todo el código, la interfaz y la documentación de LibViva se escribieron durante el Hackatón. Para la estructura de la documentación (README, decisiones y archivo de traspaso) se tomó como referencia el repositorio público carlosgdelvalle/tienditapp; no se copió su código.

**Herramientas de desarrollo.** El proyecto se construyó con ayuda de un asistente de IA (Claude Code), bajo la dirección y revisión del autor.

**Componentes de terceros.** Bibliotecas de código abierto: Next.js, React, TypeScript, Tailwind CSS, Zod, Vitest y el cliente de Supabase. Tipografías Anton y Caveat, de Google Fonts, con licencia abierta (SIL OFL), servidas desde el paquete @fontsource.

**Servicios y APIs de terceros.** API de pey (cobros CoDi), Supabase (base de datos y acceso por enlace), Vercel (despliegue), y un modelo de visión para leer la foto: Anthropic (Claude) o Google (Gemini), según configuración.

**Equipo.** Participación individual.

## Guion de video (≤ 3 min)
| Tiempo | Pantalla | Qué decir |
|---|---|---|
| 0:00–0:15 | Libreta a mano → foto en el celular | El fiado vive en una libreta; lo difícil es cobrarlo. Una foto basta para empezar. |
| 0:15–0:40 | App: lista leída, corregir un monto, confirmar | El modelo propone, el tendero decide; nada se guarda sin confirmar. |
| 0:40–1:15 | Pulsar Cobrar: se genera el Mensaje de Cobro (push) | Aquí empieza el flujo CoDi: POST /codi/pn crea el Mensaje de Cobro. |
| 1:15–1:50 | Celular del cliente: notificación del banco, autorizar | El cliente autoriza en su banco, no en nuestra app. |
| 1:50–2:20 | App: la línea se tacha y aparece «Pagado» | pey avisa por webhook firmado; el servidor consulta la transacción y verifica el monto exacto antes de marcar pagado. |
| 2:20–2:45 | `/presenta` (seguridad) o historial en «Pagos» | Aviso repetido sin efecto; tope de cobro; historial de cobros. |
| 2:45–3:00 | Cierre | Hoy funciona el recorrido completo con un cobro real; WhatsApp y enlace de pago son lo siguiente. |

Reglas del video: máximo 3 minutos, público o por enlace, y debe mostrar el flujo CoDi completo, desde el Mensaje de Cobro hasta que el proyecto reacciona al resultado. Grabar con un cobro real de $0.01 (crearlo justo antes de grabar; la expiración mínima es de 360 s). Si algo falla en vivo, no presentar el simulador como cobro real.

## Plan B del demo en vivo
Grabar un video de respaldo del recorrido completo con un cobro real de $0.01 y tenerlo abierto en otra pestaña. Si el cobro en vivo falla, reproducirlo y decir con claridad que es una grabación.

## Antes de enviar
- Confirmar en el portal dónde se captura el enlace del video y las instrucciones (no se ve en la pantalla del proyecto).
- Hacer un cobro real de $0.01 antes de grabar.
- Pedir permiso a una persona real antes de usar su libreta en el video. Sin testimonios inventados.
