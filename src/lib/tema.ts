/**
 * Tema claro/escuro por dispositivo (spec 038, RF02–RF05, ADR-002): a
 * preferência fica no localStorage; o tema efetivo é sempre gravado em
 * `<html data-theme>` e a cor da barra do navegador acompanha a superfície
 * do app.
 */
export type PreferenciaTema = "sistema" | "claro" | "escuro";
export type TemaEfetivo = "light" | "dark";

export const CHAVE_TEMA = "guardadinho-tema";

/** `--surface-app` de cada tema — topo das telas do app (RF05). */
export const COR_BARRA: Record<TemaEfetivo, string> = {
  light: "#f6f7f3",
  dark: "#0c1712",
};

export function lerPreferenciaTema(): PreferenciaTema {
  try {
    const valor = localStorage.getItem(CHAVE_TEMA);
    return valor === "claro" || valor === "escuro" ? valor : "sistema";
  } catch {
    return "sistema";
  }
}

export function salvarPreferenciaTema(preferencia: PreferenciaTema) {
  try {
    if (preferencia === "sistema") localStorage.removeItem(CHAVE_TEMA);
    else localStorage.setItem(CHAVE_TEMA, preferencia);
  } catch {
    // Sem storage (aba privada/bloqueio): o tema vale só nesta sessão.
  }
}

export function aplicarTema(preferencia: PreferenciaTema) {
  const escuro =
    preferencia === "escuro" ||
    (preferencia === "sistema" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  const tema: TemaEfetivo = escuro ? "dark" : "light";
  document.documentElement.dataset.theme = tema;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", COR_BARRA[tema]);
}

/**
 * Script inline do `<head>` (RF04): aplica o tema antes da primeira pintura
 * e acompanha o sistema enquanto a preferência for "sistema". Espelha
 * `aplicarTema`/`lerPreferenciaTema` — precisa ser string autocontida.
 */
export const SCRIPT_TEMA = `(function(){
var k=${JSON.stringify(CHAVE_TEMA)},c=${JSON.stringify(COR_BARRA)},m=window.matchMedia("(prefers-color-scheme: dark)");
function p(){try{var v=localStorage.getItem(k);return v==="claro"||v==="escuro"?v:"sistema"}catch(e){return "sistema"}}
function a(){var v=p(),t=v==="escuro"||(v==="sistema"&&m.matches)?"dark":"light";document.documentElement.dataset.theme=t;var e=document.querySelector('meta[name="theme-color"]');if(e)e.setAttribute("content",c[t])}
a();m.addEventListener("change",function(){if(p()==="sistema")a()});
})();`;
