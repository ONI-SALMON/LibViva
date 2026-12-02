import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient, User } from "@supabase/supabase-js";

/** User-scoped Supabase client (anon key + session cookie). RLS applies. */
export async function supabaseServer(): Promise<SupabaseClient> {
  const store = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll: (list) => {
          try {
            list.forEach(({ name, value, options }) => store.set(name, value, options));
          } catch {
            // Called from a Server Component: cookie writes are ignored there.
          }
        },
      },
    },
  );
}

export interface Session {
  db: SupabaseClient;
  user: User;
  tiendaId: string | null;
  tiendaNombre: string | null;
}

export async function getSession(): Promise<Session | null> {
  const db = await supabaseServer();
  const { data } = await db.auth.getUser();
  if (!data.user) return null;
  const { data: tienda } = await db
    .from("tiendas")
    .select("id, nombre")
    .eq("owner_id", data.user.id)
    .limit(1)
    .maybeSingle();
  return {
    db,
    user: data.user,
    tiendaId: tienda?.id ?? null,
    tiendaNombre: tienda?.nombre ?? null,
  };
}

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** For API routes: 401 without a session, 409 without a tienda. */
export async function requireTienda(): Promise<Session & { tiendaId: string }> {
  const s = await getSession();
  if (!s) throw new HttpError(401, "no_session");
  if (!s.tiendaId) throw new HttpError(409, "no_tienda");
  return s as Session & { tiendaId: string };
}

export function jsonError(e: unknown): Response {
  if (e instanceof HttpError) return Response.json({ ok: false, error: e.message }, { status: e.status });
  console.error("[api] unexpected error", e instanceof Error ? e.message : "unknown");
  return Response.json({ ok: false, error: "internal_error" }, { status: 500 });
}
