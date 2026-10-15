"use client";

import { useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";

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
            "flex h-11 w-full items-center gap-2 rounded-[10px] border border-input bg-bg px-3.5 py-2 text-left text-base text-ink min-[980px]:text-sm",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            "aria-invalid:border-destructive aria-invalid:ring-destructive",
            "disabled:cursor-not-allowed disabled:opacity-50",
            className
          )}
        >
          <CalendarDays className="size-4 shrink-0 text-ink-muted" />
          <span className={cn("truncate", !value && "text-ink-muted")}>
            {value ? formatarMesLabel(value) : placeholder}
          </span>
        </button>
      </Popover.Trigger>

      <Popover.Content
        align="start"
        sideOffset={4}
        collisionPadding={8}
        className="z-50 w-[264px] rounded-[14px] border border-border bg-card-bg p-3 shadow-md"
      >
        <div className="mb-2 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setAnoVisivel((ano) => ano - 1)}
            aria-label="Ano anterior"
            className="alvo-toque rounded-md p-1.5 text-ink-muted-text hover:bg-muted hover:text-ink"
          >
            <ChevronLeft className="size-4" />
          </button>
          <span className="text-sm font-semibold text-ink">{anoVisivel}</span>
          <button
            type="button"
            onClick={() => setAnoVisivel((ano) => ano + 1)}
            aria-label="Próximo ano"
            className="alvo-toque rounded-md p-1.5 text-ink-muted-text hover:bg-muted hover:text-ink"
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
                    ? "bg-primary font-semibold text-primary-foreground"
                    : "text-ink hover:bg-muted"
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
            className="mt-2 flex h-11 w-full items-center justify-center rounded-[10px] text-sm text-ink-muted-text hover:bg-muted hover:text-ink"
          >
            Limpar
          </button>
        )}
      </Popover.Content>
    </Popover.Root>
  );
}
