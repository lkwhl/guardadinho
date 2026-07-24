import { SignupInputSchema } from "@/lib/schemas/auth.schema";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const parsed = SignupInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    const supabase = await createClient();
    const { origin } = new URL(request.url);

    // RF05/RNF06 (ADR-001, spec 020) — sempre responde com sucesso ao
    // client, mesmo que o email já tenha conta: evita revelar quais
    // emails já estão cadastrados. O resultado da chamada nunca é
    // repassado ao client.
    await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: `${origin}/auth/callback?next=/`,
      },
    });

    return Response.json({ ok: true });
  } catch {
    return Response.json(
      { error: "Não foi possível conectar. Tente novamente." },
      { status: 503 }
    );
  }
}
