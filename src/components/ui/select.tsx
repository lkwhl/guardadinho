import * as React from "react";
import { ChevronDown } from "lucide-react";

import { classesCampo } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const Select = React.forwardRef<HTMLSelectElement, React.ComponentProps<"select">>(
  ({ className, children, ...props }, ref) => {
    return (
      <div className="relative">
        <select
          ref={ref}
          className={cn(classesCampo, "appearance-none pr-11", className)}
          {...props}
        >
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-4 top-1/2 size-5 -translate-y-1/2 text-text-3" />
      </div>
    );
  }
);
Select.displayName = "Select";

export { Select };
