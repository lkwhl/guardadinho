"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

import { enviarPendente } from "@/lib/acoes-pendentes";

/**
 * Envia a ação desfazível pendente ao trocar de tela ou quando o app vai
 * para segundo plano/fecha (spec 038, RF26).
 */
export function EnvioAcoesPendentes() {
  const pathname = usePathname();

  useEffect(() => {
    void enviarPendente();
  }, [pathname]);

  useEffect(() => {
    const aoEsconder = () => {
      if (document.visibilityState === "hidden") void enviarPendente();
    };
    const aoSair = () => void enviarPendente();

    document.addEventListener("visibilitychange", aoEsconder);
    window.addEventListener("pagehide", aoSair);
    return () => {
      document.removeEventListener("visibilitychange", aoEsconder);
      window.removeEventListener("pagehide", aoSair);
    };
  }, []);

  return null;
}
