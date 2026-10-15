"use client";

import { createContext, useContext } from "react";

import type { UsuarioAtual } from "@/lib/queries/usuario";

const UsuarioContext = createContext<UsuarioAtual | null>(null);

export function UsuarioProvider({
  usuario,
  children,
}: {
  usuario: UsuarioAtual | null;
  children: React.ReactNode;
}) {
  return <UsuarioContext.Provider value={usuario}>{children}</UsuarioContext.Provider>;
}

export function useUsuario() {
  return useContext(UsuarioContext);
}
