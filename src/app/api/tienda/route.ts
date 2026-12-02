import { z } from "zod";
import { getSession, HttpError, jsonError } from "@/server/auth";

const body = z.object({ nombre: z.string().trim().min(2).max(60) });

export async function POST(request: Request) {
  try {
    const s = await getSession();
    if (!s) throw new HttpError(401, "no_session");
    if (s.tiendaId) throw new HttpError(409, "tienda_exists");
    const parsed = body.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw new HttpError(400, "invalid_body");
    const { data, error } = await s.db
      .from("tiendas")
      .insert({ owner_id: s.user.id, nombre: parsed.data.nombre })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return Response.json({ ok: true, id: data.id });
  } catch (e) {
    return jsonError(e);
  }
}
