"use client";

import { useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";

import { classesCampo } from "@/components/ui/input";
import { cn, formatarMesLabel } from "@/lib/utils";

const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

interface MonthInputProps {
  id?: string;
  /** "YYYY-MM" ou "" (vazio). */
  value: string;
  onChange: (value: string) => void;
  /** Mês mínimo selecionável, "YYYY-MM". */
  min?: string;
  /** Mostra "Limpar" para campos de mês opcionais. */
  opcional?: boolean;
  disabled?: boolean;
  placeholder?: string;
  "aria-invalid"?: boolean;
  className?: string;
}

/**
 * Campo de mês com grade de meses em pt-BR ("Out de 2026") — substitui
 * `<input type="month">`, cujo formato e suporte variam por navegador (Safari
 * desktop não tem seletor). O valor continua "YYYY-MM". Sem Popover.Portal,
 * pelo mesmo motivo do `DateInput` (uso dentro de `<dialog>` nativo).
 */
export function MonthInput({
  id,
  value,
  onChange,
  min,
  opcional = false,
  disabled = false,
  placeholder = "Selecione o mês",
  "aria-invalid": ariaInvalid,
  className,
}: MonthInputProps) {
  const [aberto, setAberto] = useState(false);
  const anoSelecionado = value ? Number(value.slice(0, 4)) : new Date().getFullYear();
  const [anoVisivel, setAnoVisivel] = useState(anoSelecionado);

  function abrir(estado: boolean) {
    if (estado) setAnoVisivel(anoSelecionado);
    setAberto(estado);
  }

  return (
    <Popover.Root open={aberto && !disabled} onOpenChange={abrir}>
      <Popover.Trigger asChild>
        <button
          type="button"
          id={id}
          disabled={disabled}
          aria-invalid={ariaInvalid}
          className={cn(
            classesCampo,
            "items-center gap-2.5 text-left",
            className
          )}
        >
          <CalendarDays className="size-5 shrink-0 text-text-3" />
          <span className={cn("truncate", !value && "text-text-3")}>
            {value ? formatarMesLabel(value) : placeholder}
          </span>
        </button>
      </Popover.Trigger>

      <Popover.Content
        align="start"
        sideOffset={4}
        collisionPadding={8}
        className="z-50 w-[264px] rounded-[14px] border border-border bg-surface-card p-3 shadow-2"
      >
        <div className="mb-2 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setAnoVisivel((ano) => ano - 1)}
            aria-label="Ano anterior"
            className="alvo-toque rounded-md p-1.5 text-text-3 hover:bg-surface-app hover:text-text-1"
          >
            <ChevronLeft className="size-4" />
          </button>
          <span className="text-sm font-semibold text-text-1">{anoVisivel}</span>
          <button
            type="button"
            onClick={() => setAnoVisivel((ano) => ano + 1)}
            aria-label="Próximo ano"
            className="alvo-toque rounded-md p-1.5 text-text-3 hover:bg-surface-app hover:text-text-1"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {MESES.map((rotulo, indice) => {
            const mes = `${anoVisivel}-${String(indice + 1).padStart(2, "0")}`;
            const selecionado = mes === value;
            const foraDoLimite = !!min && mes < min;
            return (
              <button
                key={mes}
                type="button"
                disabled={foraDoLimite}
                aria-pressed={selecionado}
                onClick={() => {
                  onChange(mes);
                  setAberto(false);
                }}
                className={cn(
                  "h-11 rounded-[10px] text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                  selecionado
                    ? "bg-action font-semibold text-action-text"
                    : "text-text-1 hover:bg-surface-app"
                )}
              >
                {rotulo}
              </button>
            );
          })}
        </div>
        {opcional && value && (
          <button
            type="button"
            onClick={() => {
              onChange("");
              setAberto(false);
            }}
            className="mt-2 flex h-11 w-full items-center justify-center rounded-[10px] text-sm text-text-3 hover:bg-surface-app hover:text-text-1"
          >
            Limpar
          </button>
        )}
      </Popover.Content>
    </Popover.Root>
  );
}
