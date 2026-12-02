/**
 * Real $0.01 charge against Pey (there is NO sandbox). Run:
 *   pnpm pey:smoke            -> creates a QR and prints it
 *   SMOKE_PHONE=5512345678 pnpm pey:smoke   -> also sends a CoDi push and polls until PAID
 * Reads PEY_API_KEY from .env.local. Amount is fixed at 1 centavo.
 */
import { createPeyClient } from "../src/server/pey/client";

const apiKey = process.env.PEY_API_KEY;
if (!apiKey) {
  console.error("Falta PEY_API_KEY (ponla en .env.local)");
  process.exit(1);
}
const pey = createPeyClient({
  apiKey,
  baseUrl: process.env.PEY_API_BASE ?? "https://api.pey.mx",
  maxChargeCents: 1,
});

async function main() {
  const qr = await pey.crearQR({ cobroId: "smoke", amountCents: 1, concept: "Prueba Libreta Viva" });
  console.log("QR creado. id (IDC Banxico):", qr.id);
  console.log("qrString:", qr.qrString.slice(0, 60) + "...");

  const phone = process.env.SMOKE_PHONE;
  if (!phone) return console.log("Define SMOKE_PHONE para probar también el push.");

  const push = await pey.crearPush({ cobroId: "smoke", amountCents: 1, phone, concept: "Prueba Libreta Viva" });
  console.log("Push enviado. transactionId:", push.transactionId, "· autoriza $0.01 en tu app bancaria");
  const deadline = Date.now() + 6 * 60_000;
  while (Date.now() < deadline) {
    const tx = await pey.obtenerTransaccion(push.transactionId);
    console.log(new Date().toISOString(), tx.status, tx.amount);
    if (tx.status === "PAID") return console.log("PAGADO ✅", JSON.stringify(tx));
    await new Promise((r) => setTimeout(r, 3000));
  }
  console.log("No se pagó dentro de 6 min.");
}
main().catch((e) => {
  console.error("FALLÓ:", e instanceof Error ? e.message : e);
  process.exit(1);
});
