import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { env } from "./env";
import { createPeyClient } from "./pey/client";
import type { VisionClient } from "./extractor/extract";
import type { CobroRepo } from "./services/cobros";
import { supabaseAdmin } from "./supabase-store";

export function peyClient() {
  const e = env();
  return createPeyClient({
    apiKey: e.PEY_API_KEY,
    baseUrl: e.PEY_API_BASE,
    maxChargeCents: e.MAX_CHARGE_CENTS,
  });
}

export function visionClient(): VisionClient {
  return new Anthropic({ apiKey: env().ANTHROPIC_API_KEY }) as unknown as VisionClient;
}

/** Writes cobros with the service role (the tendero can only READ cobros under RLS). */
export function supabaseCobroRepo(): CobroRepo {
  const db = supabaseAdmin();
  const must = (error: { message: string } | null, what: string) => {
    if (error) throw new Error(`${what}: ${error.message}`);
  };
  return {
    async insertCobro(r) {
      const { error } = await db.from("cobros").insert({
        id: r.id,
        deuda_id: r.deudaId,
        tienda_id: r.tiendaId,
        canal: r.canal,
        monto_centavos: r.montoCentavos,
      });
      must(error, "insertCobro");
    },
    async updateCobro(id, p) {
      const { error } = await db
        .from("cobros")
        .update({
          ...(p.canal && { canal: p.canal }),
          ...(p.estado && { estado: p.estado }),
          ...(p.peyTransactionId && { pey_transaction_id: p.peyTransactionId }),
          ...(p.peyCodiId && { pey_codi_id: p.peyCodiId }),
          ...(p.qrString && { qr_string: p.qrString }),
        })
        .eq("id", id);
      must(error, "updateCobro");
    },
    async marcarDeudaEnCobro(deudaId) {
      const { error } = await db
        .from("deudas")
        .update({ estado: "en_cobro" })
        .eq("id", deudaId)
        .eq("estado", "pendiente");
      must(error, "marcarDeudaEnCobro");
    },
  };
}
