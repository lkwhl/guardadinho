import * as React from "react";

import { cn } from "@/lib/utils";

/** Classes do campo do DS (52px, raio 14, 16px — RNF04), compartilhadas com Select/DateInput. */
export const classesCampo = cn(
  "flex h-[52px] w-full rounded-[14px] border border-border bg-surface-field px-4 text-body-l text-text-1",
  "placeholder:text-text-3",
  "transition-colors duration-[200ms]",
  "focus-visible:border-2 focus-visible:border-focus focus-visible:bg-surface-card focus-visible:px-[15px] focus-visible:outline-none",
  "disabled:cursor-not-allowed disabled:opacity-50",
  "aria-invalid:border-2 aria-invalid:border-negative-fill aria-invalid:px-[15px]"
);

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return <input type={type} ref={ref} className={cn(classesCampo, className)} {...props} />;
  }
);
Input.displayName = "Input";

export { Input };
