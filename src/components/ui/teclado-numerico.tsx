"use client";

import { useEffect } from "react";
import { Delete } from "lucide-react";

import { partesMoeda } from "@/lib/formatacao";
import { cn } from "@/lib/utils";

const TECLAS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "00", "0"] as const;

/**
 * Teclado numérico próprio do DS (spec 038, ADR-007): 1–9, 00, 0, apagar.
 * Também aceita o teclado físico (dígitos e Backspace) enquanto montado,
 * para o uso no desktop.
 */
export function TecladoNumerico({
  onDigitar,
  onApagar,
  className,
}: {
  onDigitar: (digitos: string) => void;
  onApagar: () => void;
  className?: string;
}) {
  useEffect(() => {
    function aoTeclar(event: KeyboardEvent) {
      const alvo = event.target as HTMLElement | null;
      if (alvo && ["INPUT", "TEXTAREA", "SELECT"].includes(alvo.tagName)) return;
      if (/^[0-9]$/.test(event.key)) {
        event.preventDefault();
        onDigitar(event.key);
      } else if (event.key === "Backspace") {
        event.preventDefault();
        onApagar();
      }
    }
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [onDigitar, onApagar]);

  return (
    <div className={cn("grid grid-cols-3 gap-1.5", className)}>
      {TECLAS.map((tecla) => (
        <button
          key={tecla}
          type="button"
          onClick={() => onDigitar(tecla)}
          className="valor h-[52px] rounded-[14px] bg-surface-field text-[22px] font-medium text-text-1 transition-[background-color,scale] duration-[120ms] active:scale-[0.98] active:bg-divider"
        >
          {tecla}
        </button>
      ))}
      <button
        type="button"
        onClick={onApagar}
        aria-label="Apagar"
        className="flex h-[52px] items-center justify-center rounded-[14px] bg-surface-field text-text-1 transition-[background-color,scale] duration-[120ms] active:scale-[0.98] active:bg-divider"
      >
        <Delete className="size-[22px]" />
      </button>
    </div>
  );
}

/** Valor em destaque (Serif 40) acima do teclado, anunciado a leitores de tela. */
export function ValorDigitado({
  rotulo,
  valor,
  className,
}: {
  rotulo: string;
  valor: number;
  className?: string;
}) {
  const { inteiro, centavos } = partesMoeda(valor);
  const semPrefixo = inteiro.replace(/^R\$\s?/, "");
  return (
    <div className={cn("text-center", className)}>
      <p className="text-[13px] text-text-3">{rotulo}</p>
      <p aria-live="polite" className="valor mt-0.5 font-serif text-[40px] leading-[48px] font-semibold">
        <span className="text-[22px] text-text-2">R$ </span>
        {semPrefixo}
        {centavos}
      </p>
    </div>
  );
}
