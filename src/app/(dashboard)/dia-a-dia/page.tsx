"use client";

import { useId, useState } from "react";

import { useDiaADia } from "@/hooks/use-dia-a-dia";
import type { CicloGasto } from "@/lib/queries/dia-a-dia";
import { cn, formatarDataIso } from "@/lib/utils";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const PASSO_GUARDAR = 10;

interface CicloCardProps {
  ciclo: CicloGasto;
  guardar: number;
  onGuardar: (valor: number) => void;
}

function CicloCard({ ciclo, guardar, onGuardar }: CicloCardProps) {
  const idGuardar = useId();
  const atual = ciclo.rotulo === "atual";
  const negativo = ciclo.disponivel < 0;
  const ultimoDia = formatarDataIso(ciclo.fim).slice(0, 5);
  const maximoGuardar = Math.max(0, Math.floor(ciclo.disponivel / PASSO_GUARDAR) * PASSO_GUARDAR);
  const paraGastar = ciclo.disponivel - guardar;

  return (
    <div
      className={cn(
        "rounded-2xl px-7 py-7",
        atual ? "relative overflow-hidden bg-primary" : "border border-border bg-card-bg"
      )}
    >
      {atual && (
        <div className="pointer-events-none absolute -right-16 -top-24 size-[220px] rounded-full bg-accent/[0.18]" />
      )}
      <p className={cn("relative text-[13px]", atual ? "text-nav-inactive" : "text-ink-muted-text")}>
        {atual
          ? `Por dia até ${ultimoDia} — ${ciclo.dias_restantes} dia(s) restante(s)`
          : `${ciclo.rotulo === "proximo" ? "Próximo ciclo" : "Ciclo"}: ${formatarDataIso(ciclo.inicio).slice(0, 5)} a ${ultimoDia} — ${ciclo.dias} dias`}
      </p>
      <p
        className={cn(
          "relative font-serif font-semibold",
          atual ? "text-[44px]" : "text-[30px]",
          negativo ? "text-warn" : atual ? "text-primary-foreground" : "text-ink"
        )}
      >
        {formatterMoeda.format(paraGastar / ciclo.dias_restantes)}
      </p>
      <p className={cn("relative mt-2.5 text-sm", atual ? "text-nav-inactive" : "text-ink-muted-text")}>
        Receita {formatterMoeda.format(ciclo.receita)} − contas {formatterMoeda.format(ciclo.contas)}{" "}
        = {formatterMoeda.format(ciclo.disponivel)} no ciclo
      </p>
      {maximoGuardar > 0 && (
        <div className="relative mt-5">
          <label
            htmlFor={idGuardar}
            className={cn("text-[13px]", atual ? "text-nav-inactive" : "text-ink-muted-text")}
          >
            Guardar {formatterMoeda.format(guardar)} — sobram {formatterMoeda.format(paraGastar)}{" "}
            para gastar até {ultimoDia}
          </label>
          <input
            id={idGuardar}
            type="range"
            min={0}
            max={maximoGuardar}
            step={PASSO_GUARDAR}
            value={guardar}
            onChange={(e) => onGuardar(Number(e.target.value))}
            className={cn(
              "mt-2 block w-full",
              atual ? "accent-primary-foreground" : "accent-accent"
            )}
          />
        </div>
      )}
      {negativo && (
        <p className={cn("relative mt-1 text-[13px]", atual ? "text-nav-inactive" : "text-ink-muted-text")}>
          As contas superam a receita deste ciclo — confira se a projeção do mês foi gerada.
        </p>
      )}
    </div>
  );
}

/** Quanto dá para gastar por dia em cada ciclo de salário, do atual até dezembro (spec 031). */
export default function DiaADiaPage() {
  const { data, isLoading, error } = useDiaADia();
  /** Quanto guardar em cada ciclo, por `inicio` do ciclo. */
  const [guardar, setGuardar] = useState<Record<string, number>>({});

  const ano = data?.hoje.slice(0, 4);
  const ciclosDoAno = data?.ciclos.filter((c) => c.inicio.slice(0, 4) <= ano!) ?? [];
  const guardadoNoAno = ciclosDoAno.reduce((s, c) => s + (guardar[c.inicio] ?? 0), 0);

  function renderCiclo(ciclo: CicloGasto) {
    return (
      <CicloCard
        key={ciclo.inicio}
        ciclo={ciclo}
        guardar={guardar[ciclo.inicio] ?? 0}
        onGuardar={(valor) => setGuardar((atual) => ({ ...atual, [ciclo.inicio]: valor }))}
      />
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div>
        <h1 className="font-serif text-[26px] font-semibold text-ink">Dia a dia</h1>
        <p className="mt-1 text-sm text-ink-muted-text">
          Receita do ciclo menos as contas com vencimento no ciclo e o que você quer guardar,
          dividido pelos dias até o próximo recebimento — gastando isso por dia, o ciclo fecha
          em zero. É o orçamento planejado — gastos avulsos não entram no app.
        </p>
      </div>

      {isLoading && <p className="text-sm text-ink-muted-text">Calculando...</p>}
      {error && <p className="text-sm text-destructive">{error.message}</p>}

      {data && (
        <>
          <div className="rounded-2xl bg-accent-soft-bg px-7 py-8">
            <p className="text-[13px] text-accent-soft-text">Guardado até dezembro de {ano}</p>
            <p className="font-serif text-[56px] font-semibold leading-tight text-accent-soft-text">
              {formatterMoeda.format(guardadoNoAno)}
            </p>
            <p className="mt-1 text-sm text-accent-soft-text">
              Soma do que você escolheu guardar nos {ciclosDoAno.length} ciclo(s) até o fim do ano.
            </p>
          </div>

          <div className="grid gap-4 min-[980px]:grid-cols-[1.3fr_1fr]">
            {data.ciclos.slice(0, 2).map(renderCiclo)}
          </div>

          {data.ciclos.length > 2 && (
            <div>
              <h2 className="font-serif text-lg font-semibold text-ink">Até o fim do ano</h2>
              <div className="mt-3 grid gap-4 min-[980px]:grid-cols-2">
                {data.ciclos.slice(2).map(renderCiclo)}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
