import { supabaseServer } from "@/server/auth";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  if (code) {
    const db = await supabaseServer();
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (error) return Response.redirect(new URL("/login?error=1", url.origin));
  }
  return Response.redirect(new URL("/", url.origin));
}
