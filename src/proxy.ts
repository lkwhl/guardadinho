import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

// Páginas públicas "simétricas": sem sessão, acessíveis; com sessão,
// redirecionam pro dashboard (mesma regra do RF10 da spec 001).
const PUBLIC_PAGE_ROUTES = [
  "/login",
  "/signup",
  "/signup/confirm-email",
  "/forgot-password",
];
const AUTH_API_PREFIX = "/api/auth/";
// Rotas com controle de acesso próprio (spec 020) — nunca redirecionadas
// por aqui, nem quando a sessão já existe:
// - /auth/callback ainda não estabeleceu a sessão quando decide se
//   redireciona.
// - /reset-password precisa da sessão de recuperação para renderizar;
//   a regra "público + sessão → dashboard" o levaria pro lugar errado.
const PROXY_BYPASS_ROUTES = ["/auth/callback", "/reset-password"];

export async function proxy(request: NextRequest) {
  const { response, user, hadSessionCookie } = await updateSession(request);

  const { pathname } = request.nextUrl;
  const isPublicPageRoute = PUBLIC_PAGE_ROUTES.includes(pathname);
  const isAuthApiRoute = pathname.startsWith(AUTH_API_PREFIX);
  const isBypassRoute = PROXY_BYPASS_ROUTES.includes(pathname);

  // As rotas de API de login/logout/cadastro/recuperação precisam ser
  // alcançáveis mesmo sem sessão válida — é exatamente para isso que
  // existem. Idem para as rotas de controle próprio acima.
  if (isAuthApiRoute || isBypassRoute) {
    return response;
  }

  // RF10 — usuário já autenticado tentando acessar /login (ou cadastro/
  // esqueci senha) vai pro dashboard.
  if (isPublicPageRoute && user) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  // RF08/RF09 — rota protegida sem sessão válida redireciona pro login.
  if (!isPublicPageRoute && !user) {
    const loginUrl = new URL("/login", request.url);
    if (hadSessionCookie) {
      // Havia cookie de sessão, mas não é mais válido: expirou (RF09).
      loginUrl.searchParams.set("expirada", "1");
    }
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
