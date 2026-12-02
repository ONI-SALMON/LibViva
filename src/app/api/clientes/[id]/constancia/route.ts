import { randomBytes } from "node:crypto";
import { z } from "zod";
import { HttpError, jsonError, requireTienda } from "@/server/auth";

const body = z.object({ consentimiento: z.boolean() });

/** Opt-in (or opt-out) of the public "buen pagador" page. Default is private. */
export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const s = await requireTienda();
    const { id } = await ctx.params;
    const parsed = body.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw new HttpError(400, "invalid_body");

    const slug = parsed.data.consentimiento ? randomBytes(9).toString("base64url") : null;
    const { data, error } = await s.db
      .from("clientes")
      .update({ consentimiento_constancia: parsed.data.consentimiento, public_slug: slug })
      .eq("id", id)
      .select("public_slug")
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new HttpError(404, "not_found");
    return Response.json({ ok: true, slug: data.public_slug });
  } catch (e) {
    return jsonError(e);
  }
}
