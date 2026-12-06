# 0007 · Selector de proveedor de visión (Claude / Gemini)

**Estado:** aceptada

## Contexto
La lectura de la libreta manuscrita es el paso con más riesgo de precisión. Conviene poder comparar modelos con las mismas fotos sin tocar el código.

## Decisión
`VISION_PROVIDER` (`anthropic` por defecto, o `gemini`) elige el proveedor. Solo se exige la llave del elegido (`ANTHROPIC_API_KEY` o `GEMINI_API_KEY`). El modelo se fija con `ANTHROPIC_MODEL` o `GEMINI_MODEL` (por defecto `gemini-3.8-flash`).
Gemini se llama con `fetch` a `generateContent` (llave en cabecera `x-goog-api-key`, imagen inline, respuesta JSON) detrás del mismo puerto `VisionClient`. La salida de cualquier proveedor se valida con Zod y pasa por revisión humana antes de guardarse; el adaptador no filtra cuerpo ni llave en errores.

## Consecuencias
- Sin SDK nuevo ni dependencias.
- El adaptador de Gemini solo está probado con `fetch` simulado; falta una prueba real con llave.
- Para decidir, correr las mismas 10 libretas con ambos y comparar contra el objetivo de ≥85 %.
