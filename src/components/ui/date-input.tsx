"use client";

import { useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { CalendarDays, X } from "lucide-react";
import { DayPicker } from "react-day-picker";
import { ptBR } from "react-day-picker/locale";
import "react-day-picker/style.css";

import { cn, formatarDataIso } from "@/lib/utils";

/** "YYYY-MM-DD" → Date local, sem passar por UTC (data pura, RNF03). */
function paraDate(valor: string): Date | undefined {
  if (!valor) return undefined;
  const [ano, mes, dia] = valor.split("-").map(Number);
  return new Date(ano, mes - 1, dia);
}

/** Date local → "YYYY-MM-DD", o formato de `date` do Postgres/zod. */
function paraIso(data: Date): string {
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");
  return `${data.getFullYear()}-${mes}-${dia}`;
}

const ANO_ATUAL = new Date().getFullYear();

interface DateInputProps {
  id?: string;
  /** "YYYY-MM-DD" ou "" (vazio). */
  value: string;
  onChange: (value: string) => void;
  /** Mostra "Limpar" para campos de data opcionais. */
  opcional?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  placeholder?: string;
  "aria-invalid"?: boolean;
  className?: string;
}

/**
 * Campo de data com calendário em pt-BR, exibindo DD/MM/AAAA em qualquer
 * navegador — substitui `<input type="date">`, cujo formato segue o idioma
 * do navegador. O valor continua "YYYY-MM-DD". Sem Popover.Portal: dentro de
 * um `<dialog>` nativo (showModal), conteúdo portalizado fica inerte (mesmo
 * motivo do `CategoriaSelect`).
 */
export function DateInput({
  id,
  value,
  onChange,
  opcional = false,
  disabled = false,
  readOnly = false,
  placeholder = "DD/MM/AAAA",
  "aria-invalid": ariaInvalid,
  className,
}: DateInputProps) {
  const [aberto, setAberto] = useState(false);
  const selecionada = paraDate(value);
  const bloqueado = disabled || readOnly;

  return (
    <Popover.Root open={aberto && !bloqueado} onOpenChange={setAberto}>
      <div className={cn("relative", className)}>
        <Popover.Trigger asChild>
          <button
            type="button"
            id={id}
            disabled={disabled}
            aria-invalid={ariaInvalid}
            aria-readonly={readOnly || undefined}
            className={cn(
              "flex h-11 w-full items-center gap-2 rounded-[10px] border border-input bg-bg px-3.5 py-2 text-left text-base text-ink min-[980px]:text-sm",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              "aria-invalid:border-destructive aria-invalid:ring-destructive",
              "disabled:cursor-not-allowed disabled:opacity-50",
              readOnly && "cursor-default opacity-60",
              opcional && value && "pr-11"
            )}
          >
            <CalendarDays className="size-4 shrink-0 text-ink-muted" />
            <span className={cn("truncate", !value && "text-ink-muted")}>
              {value ? formatarDataIso(value) : placeholder}
            </span>
          </button>
        </Popover.Trigger>

        {opcional && value && !bloqueado && (
          <button
            type="button"
            onClick={() => onChange("")}
            aria-label="Limpar data"
            className="alvo-toque absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-ink-muted hover:bg-muted hover:text-ink"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      <Popover.Content
        align="start"
        sideOffset={4}
        collisionPadding={8}
        className="z-50 rounded-[14px] border border-border bg-card-bg p-3 shadow-md"
      >
        <DayPicker
          mode="single"
          locale={ptBR}
          selected={selecionada}
          defaultMonth={selecionada}
          onSelect={(data) => {
            if (data) onChange(paraIso(data));
            setAberto(false);
          }}
          captionLayout="dropdown"
          startMonth={new Date(ANO_ATUAL - 20, 0)}
          endMonth={new Date(ANO_ATUAL + 20, 11)}
          className="calendario-guardadinho"
        />
      </Popover.Content>
    </Popover.Root>
  );
}
