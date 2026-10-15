import * as React from "react";
import { CircleAlert } from "lucide-react";

import { cn } from "@/lib/utils";

function Label({ className, ...props }: React.ComponentProps<"label">) {
  return (
    <label
      className={cn(
        "text-[13px] leading-4 font-medium text-text-2 peer-disabled:cursor-not-allowed peer-disabled:opacity-70",
        className
      )}
      {...props}
    />
  );
}

/** Mensagem de erro de campo do DS: ícone + texto em `--negative` (RNF07). */
function ErroCampo({ className, children, ...props }: React.ComponentProps<"p">) {
  if (!children) return null;
  return (
    <p
      role="alert"
      className={cn("flex items-center gap-1.5 text-[13px] leading-[18px] text-negative", className)}
      {...props}
    >
      <CircleAlert className="size-[15px] shrink-0" />
      {children}
    </p>
  );
}

/** Campo = rótulo + controle + erro, com o espaçamento do DS. */
function Campo({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex flex-col gap-1.5", className)} {...props} />;
}

export { Label, ErroCampo, Campo };
