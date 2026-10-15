import type { Metadata } from "next";

import { TentarNovamenteButton } from "@/app/offline/tentar-novamente-button";

export const metadata: Metadata = { title: "Sem conexão — Guardadinho" };
export const dynamic = "force-static";

/**
 * Fallback do service worker para navegações sem rede (spec 035, RF04).
 * Estática e sem dados: é precacheada no install do service worker.
 */
export default function OfflinePage() {
  return (
    <main className="flex flex-1 flex-col bg-surface-app items-center justify-center gap-4 px-6 py-16 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element -- asset estático, precisa funcionar offline sem o pipeline do next/image */}
      <img src="/icons/icon-192.png" alt="" width={64} height={64} className="rounded-2xl" />
      <h1 className="font-serif text-title-l font-semibold text-text-1">Sem conexão</h1>
      <p className="max-w-[320px] text-body-l text-text-2">
        O Guardadinho precisa de internet para mostrar seus dados. Verifique sua conexão e
        tente de novo.
      </p>
      <TentarNovamenteButton />
    </main>
  );
}
