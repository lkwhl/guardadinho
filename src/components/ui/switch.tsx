"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

interface SwitchProps extends Omit<React.ComponentProps<"button">, "onChange"> {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

/** Switch do DS: trilho 52×32, bola 24, 120ms (RNF08). */
function Switch({ checked, onCheckedChange, className, disabled, ...props }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "alvo-toque relative inline-flex h-8 w-[52px] shrink-0 items-center rounded-full transition-colors duration-[120ms]",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
        "disabled:cursor-not-allowed disabled:opacity-40",
        checked ? "bg-accent" : "bg-border-strong",
        className
      )}
      {...props}
    >
      <span
        className={cn(
          "absolute left-1 top-1 size-6 rounded-full bg-white shadow-1 transition-transform duration-[120ms] ease-standard",
          checked && "translate-x-5"
        )}
      />
    </button>
  );
}

/** Linha com título/descrição à esquerda e switch à direita (padrão dos sheets). */
function LinhaSwitch({
  titulo,
  descricao,
  checked,
  onCheckedChange,
  disabled,
  className,
}: {
  titulo: string;
  descricao?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}) {
  const id = React.useId();
  return (
    <div className={cn("flex min-h-12 items-center gap-3", className)}>
      <div className="min-w-0 flex-1">
        <p id={`${id}-t`} className="text-body-l font-medium text-text-1">
          {titulo}
        </p>
        {descricao && (
          <p id={`${id}-d`} className="text-[13px] leading-[18px] text-text-3">
            {descricao}
          </p>
        )}
      </div>
      <Switch
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        aria-labelledby={`${id}-t`}
        aria-describedby={descricao ? `${id}-d` : undefined}
      />
    </div>
  );
}

export { Switch, LinhaSwitch };
