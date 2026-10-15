"use client";

import { useSyncExternalStore } from "react";

import {
  aplicarTema,
  lerPreferenciaTema,
  salvarPreferenciaTema,
  type PreferenciaTema,
} from "@/lib/tema";

const EVENTO_TEMA = "guardadinho:tema";

function assinar(aoMudar: () => void) {
  window.addEventListener(EVENTO_TEMA, aoMudar);
  window.addEventListener("storage", aoMudar);
  return () => {
    window.removeEventListener(EVENTO_TEMA, aoMudar);
    window.removeEventListener("storage", aoMudar);
  };
}

/** Seletor Sistema/Claro/Escuro do sheet "Mais" (spec 038, RF03). */
export function useTema() {
  const preferencia = useSyncExternalStore<PreferenciaTema>(
    assinar,
    lerPreferenciaTema,
    () => "sistema"
  );

  function escolher(nova: PreferenciaTema) {
    salvarPreferenciaTema(nova);
    aplicarTema(nova);
    window.dispatchEvent(new Event(EVENTO_TEMA));
  }

  return { preferencia, escolher };
}
