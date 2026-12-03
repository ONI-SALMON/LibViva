# 0001 · Stack: Next.js + Supabase + Vercel
**Estado:** aceptada · 1-dic-2026

**Contexto.** Un solo desarrollador, 12 días, interfaz móvil, necesidad de recibir webhooks públicos y de tener login y base de datos sin operar servidores.

**Decisión.** Next.js (App Router) en Vercel para UI y rutas API; Supabase para Postgres, Auth por enlace mágico y RLS; Anthropic API para visión; Vitest para pruebas.

**Consecuencias.** Un solo despliegue sirve la app y el webhook. La clave `service_role` solo se usa del lado servidor. Sin Realtime: la UI sondea cada 2 s. Vercel instalaba mal con pnpm en este proyecto, por lo que se fuerza `npm install` en el despliegue manual.

**Alternativas.** FastAPI + SQLite (usada por otro proyecto del hackatón): más simple para un servidor, pero obliga a alojar el backend aparte.
