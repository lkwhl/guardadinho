"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useAnaliseIA } from "@/hooks/use-analise-ia";

interface AnaliseIACardProps {
  mesInicial: string;
  meses: number;
}

/** Botão "Analisar com IA" (RF03-RF08, spec 006) — chamada única por clique, sem persistir o resultado. */
export function AnaliseIACard({ mesInicial, meses }: AnaliseIACardProps) {
  const analisar = useAnaliseIA();
  const [texto, setTexto] = useState<string | null>(null);

  function handleClick() {
    analisar.mutate(
      { mes_inicial: mesInicial, meses },
      {
        onSuccess: (resultado) => setTexto(resultado.texto),
        onError: (error) => toast.error(error.message),
      }
    );
  }

  return (
    <div className="space-y-3 rounded-md border border-border p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium text-muted-foreground">
          Análise com IA
        </h2>
        <Button
          type="button"
          size="sm"
          onClick={handleClick}
          disabled={analisar.isPending}
        >
          <Sparkles className="size-4" />
          {analisar.isPending ? "Analisando..." : "Analisar com IA"}
        </Button>
      </div>

      {texto && (
        <p className="whitespace-pre-line text-sm text-foreground">{texto}</p>
      )}
    </div>
  );
}
