import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * Botões do DS (spec 038): primário, tonal, contorno, texto e destrutivo;
 * grande 52 · médio 48 · compacto 36 (área de toque 48) · ícone 48.
 * `default`/`outline`/`ghost` e `sm`/`lg` seguem como apelidos da API antiga.
 */
const buttonVariants = cva(
  [
    "inline-flex shrink-0 items-center justify-center gap-2 font-semibold whitespace-nowrap select-none",
    "transition-[background-color,color,scale] duration-[120ms] ease-standard active:scale-[0.98]",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
    "disabled:pointer-events-none disabled:opacity-40",
  ],
  {
    variants: {
      variant: {
        default: "bg-action text-action-text hover:bg-action-hover active:bg-action-pressed",
        tonal: "bg-action-tonal text-action-tonal-text hover:brightness-95",
        outline:
          "border border-border-strong bg-surface-card text-text-1 hover:bg-divider active:bg-divider",
        texto: "text-link hover:bg-divider active:bg-divider",
        ghost: "text-text-1 hover:bg-divider active:bg-divider",
        destrutivo:
          "bg-negative-bg text-negative hover:bg-negative-fill hover:text-white active:bg-negative-fill active:text-white",
        perigo: "bg-negative-fill text-white hover:brightness-95",
      },
      size: {
        default: "h-12 rounded-[14px] px-5 text-label",
        lg: "h-[52px] rounded-[14px] px-7 text-body-l",
        sm: "alvo-toque h-9 rounded-[10px] px-3.5 text-body-m",
        icone: "size-12 rounded-full",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  /** Estado "Carregando": spinner + texto da ação em andamento ("Salvando…"). */
  carregando?: boolean;
}

function Spinner() {
  return (
    <span
      aria-hidden
      className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent"
    />
  );
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, carregando, disabled, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        disabled={disabled || carregando}
        aria-busy={carregando || undefined}
        {...props}
      >
        {carregando && <Spinner />}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
