import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "./env";
import type { CobroRef, WebhookStore } from "./pey/webhook";

let admin: SupabaseClient | undefined;
/** Service-role client. Server only; bypasses RLS. */
export function supabaseAdmin(): SupabaseClient {
  admin ??= createClient(env().SUPABASE_URL, env().SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
  return admin;
}

export function supabaseWebhookStore(db: SupabaseClient = supabaseAdmin()): WebhookStore {
  return {
    async registrarEvento(id, tipo, payload) {
      const { error } = await db.from("eventos_webhook").insert({ id, tipo, payload });
      if (!error) return true;
      if (error.code === "23505") return false; // unique violation => duplicate delivery
      throw new Error(`registrarEvento: ${error.message}`);
    },
    async liberarEvento(id) {
      await db.from("eventos_webhook").delete().eq("id", id);
    },
    async marcarProcesado(id) {
      await db.from("eventos_webhook").update({ procesado: true }).eq("id", id);
    },
    async buscarCobro({ transactionId, codiQrId }) {
      const filters = [`pey_transaction_id.eq.${transactionId}`];
      if (codiQrId) filters.push(`pey_codi_id.eq.${codiQrId}`);
      const { data, error } = await db
        .from("cobros")
        .select("id, deuda_id, monto_centavos, estado")
        .or(filters.join(","))
        .limit(1)
        .maybeSingle();
      if (error) throw new Error(`buscarCobro: ${error.message}`);
      if (!data) return null;
      const ref: CobroRef = {
        id: data.id,
        deudaId: data.deuda_id,
        montoCentavos: data.monto_centavos,
        estado: data.estado,
      };
      return ref;
    },
    async conciliar(cobroId, transactionId, pagadoEn) {
      const { error } = await db.rpc("conciliar_cobro", {
        p_cobro: cobroId,
        p_tx: transactionId,
        p_pagado: pagadoEn.toISOString(),
      });
      if (error) throw new Error(`conciliar: ${error.message}`);
    },
    async alertar(cobroId, motivo, detalle) {
      await db.from("alertas").insert({ cobro_id: cobroId, motivo, detalle });
    },
  };
}
