import { createClient } from "@/lib/supabase/server";

export interface UsuarioAtual {
  email: string;
  /** Primeiro nome derivado do e-mail ("lucas.kuhl@…" → "Lucas") — não há nome no cadastro. */
  nome: string;
}

function nomeDoEmail(email: string) {
  const local = email.split("@")[0]?.split(/[._\-+0-9]/)[0] ?? "";
  return local ? local.charAt(0).toUpperCase() + local.slice(1).toLowerCase() : "";
}

/** Usuário da sessão para a saudação e o cabeçalho do "Mais" (spec 038, RF08/RF13). */
export async function buscarUsuarioAtual(): Promise<UsuarioAtual | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) return null;
  return { email: user.email, nome: nomeDoEmail(user.email) };
}
