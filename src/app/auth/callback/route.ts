import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

/**
 * Troca o código do link de email (confirmação de cadastro ou
 * redefinição de senha) por uma sessão válida (RF08, RF11 — spec 020),
 * usando o padrão `@supabase/ssr` de PKCE. O parâmetro `next` (definido
 * por quem gerou o link — signup ou forgot-password) decide o destino em
 * caso de sucesso; em caso de falha, cai no formulário que permite pedir
 * um novo link.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/login";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // RF12 — link expirado/inválido: manda para onde a pessoa consegue
  // pedir um novo (recuperação de senha) ou tentar de novo (cadastro).
  const fallbackPath = next === "/reset-password" ? "/forgot-password" : "/login";
  const fallbackUrl = new URL(fallbackPath, origin);
  fallbackUrl.searchParams.set("linkInvalido", "1");
  return NextResponse.redirect(fallbackUrl);
}
