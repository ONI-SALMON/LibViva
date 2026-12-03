# 0004 · Tope de cobro y centavos enteros
**Estado:** aceptada · 1-dic-2026

**Contexto.** No hay sandbox: cada prueba mueve dinero real, y una demo pública podría usarse mal.

**Decisión.** Todo monto viaja y se guarda en centavos enteros. El servidor rechaza cualquier cobro mayor a `MAX_CHARGE_CENTS` (por defecto 100). `/demo` cobra siempre $0.01, solo contra `DEMO_TIENDA_ID`, con límite global de 20 cobros por 10 minutos.

**Consecuencias.** Para una prueba con una deuda real mayor hay que subir el tope a propósito. El límite de `/demo` es global, no por IP.
