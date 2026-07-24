import { ForgotPasswordInputSchema } from "@/lib/schemas/auth.schema";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const parsed = ForgotPasswordInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    const supabase = await createClient();
    const { origin } = new URL(request.url);

    // RF09/RNF06 (ADR-001, spec 020) — sempre responde com sucesso ao
    // client, independente de o email existir no sistema: evita
    // enumeração de usuários.
    await supabase.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: `${origin}/auth/callback?next=/reset-password`,
    });

    return Response.json({ ok: true });
  } catch {
    return Response.json(
      { error: "Não foi possível conectar. Tente novamente." },
      { status: 503 }
    );
  }
}
