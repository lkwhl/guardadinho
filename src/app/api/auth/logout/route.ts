import { createClient } from "@/lib/supabase/server";

export async function POST() {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
    return Response.json({ ok: true });
  } catch {
    return Response.json(
      { error: "Não foi possível encerrar a sessão. Tente novamente." },
      { status: 503 }
    );
  }
}
