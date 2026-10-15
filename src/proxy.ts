import { NextResponse, type NextRequest } from "next/server";
import { rotaDeFeatureDesligada } from "@/lib/features";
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
// Arquivos do PWA (spec 035, RF03): o navegador os busca sem sessão para
// instalar o app e registrar o service worker; nunca redirecionar para /login.
// Ícones PNG já ficam fora do proxy pelo `matcher`.
const PWA_PUBLIC_ROUTES = ["/manifest.webmanifest", "/offline"];
const PWA_PUBLIC_PREFIX = "/serwist/";
// Rota inexistente: reescrever para ela renderiza o 404 padrão do Next.
const ROTA_NAO_ENCONTRADA = "/_feature-desligada";

/**
 * Feature desligada por env var (spec 032, RF04/RF05): página vira o 404
 * padrão e API responde 404 sem executar o handler. Repassa os cookies da
 * sessão renovada por `updateSession`.
 */
function bloquearFeatureDesligada(
  request: NextRequest,
  response: NextResponse,
  tipo: "pagina" | "api"
) {
  const bloqueio =
    tipo === "api"
      ? NextResponse.json({ error: "Não encontrado" }, { status: 404 })
      : NextResponse.rewrite(new URL(ROTA_NAO_ENCONTRADA, request.url));
  response.cookies.getAll().forEach((cookie) => bloqueio.cookies.set(cookie));
  return bloqueio;
}

export async function proxy(request: NextRequest) {
  const { response, user, hadSessionCookie } = await updateSession(request);

  const { pathname } = request.nextUrl;
  const isPublicPageRoute = PUBLIC_PAGE_ROUTES.includes(pathname);
  const isAuthApiRoute = pathname.startsWith(AUTH_API_PREFIX);
  const isBypassRoute =
    PROXY_BYPASS_ROUTES.includes(pathname) ||
    PWA_PUBLIC_ROUTES.includes(pathname) ||
    pathname.startsWith(PWA_PUBLIC_PREFIX);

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

  const featureDesligada = rotaDeFeatureDesligada(pathname);
  if (featureDesligada) {
    return bloquearFeatureDesligada(request, response, featureDesligada);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
