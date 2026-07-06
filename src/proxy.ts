import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

const PUBLIC_PAGE_ROUTES = ["/login"];
const AUTH_API_PREFIX = "/api/auth/";

export async function proxy(request: NextRequest) {
  const { response, user, hadSessionCookie } = await updateSession(request);

  const { pathname } = request.nextUrl;
  const isPublicPageRoute = PUBLIC_PAGE_ROUTES.includes(pathname);
  const isAuthApiRoute = pathname.startsWith(AUTH_API_PREFIX);

  // As rotas de API de login/logout precisam ser alcançáveis mesmo sem
  // sessão válida — é exatamente para autenticar/encerrar que existem.
  if (isAuthApiRoute) {
    return response;
  }

  // RF10 — usuário já autenticado tentando acessar /login vai pro dashboard.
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
