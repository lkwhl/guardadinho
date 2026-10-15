"use client";

import { Monitor, Moon, Sun, SunMoon } from "lucide-react";

import { Segmentado } from "@/components/ui/segmentado";
import { useTema } from "@/hooks/use-tema";
import type { PreferenciaTema } from "@/lib/tema";
import { cn } from "@/lib/utils";

const OPCOES = [
  { valor: "sistema", rotulo: <Monitor className="size-[18px]" />, rotuloAcessivel: "Sistema" },
  { valor: "claro", rotulo: <Sun className="size-[18px]" />, rotuloAcessivel: "Claro" },
  { valor: "escuro", rotulo: <Moon className="size-[18px]" />, rotuloAcessivel: "Escuro" },
] satisfies { valor: PreferenciaTema; rotulo: React.ReactNode; rotuloAcessivel: string }[];

/** Linha "Tema" com segmentado Sistema/Claro/Escuro (spec 038, RF03). */
export function SeletorTema({ sobreMarca }: { sobreMarca?: boolean }) {
  const { preferencia, escolher } = useTema();

  return (
    <div className="flex min-h-14 items-center gap-3 px-3">
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-[12px]",
          sobreMarca ? "bg-white/10 text-on-brand" : "bg-divider text-text-2"
        )}
      >
        <SunMoon className="size-5" strokeWidth={1.8} />
      </span>
      <span
        className={cn(
          "flex-1 text-body-l font-medium",
          sobreMarca ? "text-on-brand" : "text-text-1"
        )}
      >
        Tema
      </span>
      <Segmentado
        rotulo="Tema"
        opcoes={OPCOES}
        valor={preferencia}
        onChange={escolher}
        className="w-[148px] shrink-0"
      />
    </div>
  );
}
