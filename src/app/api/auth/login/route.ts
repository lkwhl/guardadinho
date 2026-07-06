import { LoginInputSchema } from "@/lib/schemas/auth.schema";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const parsed = LoginInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword(parsed.data);

    if (error) {
      return Response.json(
        { error: "Email ou senha inválidos" },
        { status: 401 }
      );
    }

    return Response.json({ ok: true });
  } catch {
    return Response.json(
      { error: "Não foi possível conectar. Tente novamente." },
      { status: 503 }
    );
  }
}
