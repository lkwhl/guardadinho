import { ChangePasswordInputSchema } from "@/lib/schemas/auth.schema";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const parsed = ChangePasswordInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    const supabase = await createClient();

    // Rota exige sessão autenticada normal — não coberta pelo bypass do
    // src/proxy.ts para /api/auth/ (esse bypass existe só para permitir
    // login/logout/cadastro/recuperação sem sessão prévia).
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return Response.json({ error: "Sessão expirada" }, { status: 401 });
    }

    const { error } = await supabase.auth.updateUser({
      password: parsed.data.password,
    });

    if (error) {
      return Response.json(
        { error: "Não foi possível trocar a senha. Tente novamente." },
        { status: 400 }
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
