/// <reference lib="webworker" />
import {
  NetworkOnly,
  Serwist,
  StaleWhileRevalidate,
  type PrecacheEntry,
  type SerwistGlobalConfig,
} from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

/**
 * Service worker "shell-first" (spec 035, ADR-002; skill pwa-serwist):
 * precache só dos assets do build + página offline. API e navegações sempre
 * pela rede (NetworkOnly) — nenhum dado financeiro fica no aparelho (RF05).
 * Sem `defaultCache` do Serwist: ele guarda páginas e respostas de API.
 */
const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  // Versão nova assume sem aviso, na próxima abertura (RF06).
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    {
      matcher: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith("/api/"),
      handler: new NetworkOnly(),
    },
    {
      // Navegações e payloads RSC carregam dados da página.
      matcher: ({ request }) => request.mode === "navigate" || request.headers.get("RSC") === "1",
      handler: new NetworkOnly(),
    },
    {
      matcher: ({ request, sameOrigin }) =>
        sameOrigin && ["style", "script", "font", "image"].includes(request.destination),
      handler: new StaleWhileRevalidate({ cacheName: "assets-estaticos" }),
    },
  ],
  // Sem rede numa navegação → página offline precacheada (RF04).
  fallbacks: {
    entries: [
      {
        url: "/offline",
        matcher: ({ request }) => request.destination === "document",
      },
    ],
  },
});

serwist.addEventListeners();
