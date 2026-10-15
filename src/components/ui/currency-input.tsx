"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

const formatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

interface CurrencyInputProps
  extends Omit<React.ComponentProps<"input">, "value" | "onChange" | "type"> {
  value: number | null;
  onChange: (value: number | null) => void;
}

/**
 * Input controlado que formata como moeda BRL enquanto o usuário digita
 * (dígitos são lidos da direita para a esquerda, como um caixa eletrônico),
 * convertendo para decimal (reais) no `onChange`. Sem lib de máscara
 * externa (ADR-003, spec 003) — só `Intl.NumberFormat`.
 */
const CurrencyInput = React.forwardRef<HTMLInputElement, CurrencyInputProps>(
  ({ className, value, onChange, ...props }, ref) => {
    const displayValue =
      value === null ? "" : formatter.format(Math.round(value * 100) / 100);

    function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
      const digitos = event.target.value.replace(/\D/g, "");
      if (!digitos) {
        onChange(null);
        return;
      }
      onChange(Number(digitos) / 100);
    }

    return (
      <input
        ref={ref}
        type="text"
        inputMode="decimal"
        value={displayValue}
        onChange={handleChange}
        placeholder={formatter.format(0)}
        className={cn(
          "flex h-11 w-full rounded-[10px] border border-input bg-bg px-3.5 py-2 text-base text-ink min-[980px]:text-sm",
          "placeholder:text-ink-muted-text",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          "disabled:cursor-not-allowed disabled:opacity-50",
          "aria-invalid:border-destructive aria-invalid:ring-destructive",
          className
        )}
        {...props}
      />
    );
  }
);
CurrencyInput.displayName = "CurrencyInput";

export { CurrencyInput };
