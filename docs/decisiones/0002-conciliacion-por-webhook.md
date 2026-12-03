# 0002 · Una deuda es pagada solo si Pey lo confirma dos veces
**Estado:** aceptada · 1-dic-2026

**Contexto.** Marcar "Pagado" sin pago real es el peor error posible. Pey no tiene sandbox y el formato exacto del webhook no está del todo documentado.

**Decisión.** Una deuda pasa a pagada únicamente si (1) el webhook trae firma Standard Webhooks válida sobre el cuerpo crudo y (2) `GET /transaction/{id}` devuelve `PAID` con monto igual al guardado. La operación ocurre en la RPC atómica `conciliar_cobro`.

**Consecuencias.** Un webhook falsificado no marca nada. Hay una llamada extra a Pey por aviso. Si Pey cambia cabeceras o secreto, los pagos reales quedarían sin conciliar: se debe comprobar con el primer pago real.
