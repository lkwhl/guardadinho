"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { CurrencyInput } from "@/components/ui/currency-input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useDividas } from "@/hooks/use-dividas";
import { compararEstrategias, type ResultadoEstrategia } from "@/lib/estrategia-dividas";
import { cn, formatarMesLabel, gerarMesesReferencia, mesAtualSaoPaulo } from "@/lib/utils";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

function EstrategiaCard({
  resultado,
  labelMes,
}: {
  resultado: ResultadoEstrategia;
  labelMes: (mes: number) => string;
}) {
  return (
    <div
      className={cn(
        "rounded-[14px] border bg-card-bg p-6",
        resultado.recomendada ? "border-accent" : "border-border"
      )}
    >
      <div className="mb-1 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-ink">{resultado.nome}</h2>
        {resultado.recomendada && (
          <span className="inline-block rounded-full bg-accent-soft-bg px-2.5 py-0.5 text-xs font-semibold text-accent-soft-text">
            Recomendada
          </span>
        )}
      </div>
      <p className="mb-4 text-[13px] text-ink-muted-text">{resultado.descricao}</p>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>#</TableHead>
            <TableHead>Dívida</TableHead>
            <TableHead>Quita em</TableHead>
            <TableHead>Sem aporte</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {resultado.quitacoes.map((q, i) => (
            <TableRow key={q.divida_id}>
              <TableCell>{i + 1}</TableCell>
              <TableCell>{q.nome}</TableCell>
              <TableCell className="font-medium text-ink">{labelMes(q.mes_com_aporte)}</TableCell>
              <TableCell className="text-ink-muted-text">{labelMes(q.mes_sem_aporte)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <div className="mt-4 grid grid-cols-2 gap-3 text-[13px]">
        <div>
          <p className="text-ink-muted-text">Tudo quitado em</p>
          <p className="font-semibold text-ink">{labelMes(resultado.mes_final)}</p>
        </div>
        <div>
          <p className="text-ink-muted-text">Caixa liberado acumulado</p>
          <p className="font-semibold text-ink">
            {formatterMoeda.format(resultado.caixa_liberado_acumulado)}
          </p>
        </div>
      </div>
    </div>
  );
}

/** Compara três ordens de ataque às dívidas ativas dado um aporte extra mensal (spec 030). */
export default function EstrategiaDividasPage() {
  const { data, isLoading, isError } = useDividas();
  const [aporte, setAporte] = useState<number | null>(null);

  const elegiveis = useMemo(
    () => (data ?? []).filter((d) => d.ativo && !d.quitada),
    [data]
  );
  const resultados = useMemo(
    () => compararEstrategias(elegiveis, aporte ?? 0),
    [elegiveis, aporte]
  );

  const mesAtual = mesAtualSaoPaulo();
  const maxMes = Math.max(1, ...resultados.map((r) => r.mes_final));
  const meses = useMemo(() => gerarMesesReferencia(mesAtual, maxMes), [mesAtual, maxMes]);
  const labelMes = (mes: number) => formatarMesLabel(meses[Math.min(mes, meses.length) - 1]);

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div>
        <Link
          href="/dividas"
          className="mb-2 inline-flex items-center gap-1 text-[13px] text-ink-muted-text hover:text-ink"
        >
          <ArrowLeft className="size-3.5" />
          Dívidas
        </Link>
        <h1 className="font-serif text-[26px] font-semibold text-ink">
          Estratégia de pagamento
        </h1>
        <p className="mt-1 text-sm text-ink-muted-text">
          Sem juros cadastrados, o total pago é o mesmo em qualquer ordem — o que muda é
          quando cada dívida acaba e quanto caixa mensal você libera no caminho. A parcela
          de uma dívida quitada passa a somar no aporte dos meses seguintes.
        </p>
      </div>

      <div className="max-w-[260px] space-y-2">
        <Label htmlFor="aporte">Aporte extra por mês</Label>
        <CurrencyInput id="aporte" value={aporte} onChange={setAporte} placeholder="R$ 0,00" />
      </div>

      {isLoading && <p className="text-sm text-ink-muted-text">Carregando dívidas...</p>}
      {isError && (
        <p className="text-sm text-destructive">
          Não foi possível carregar as dívidas. Tente novamente.
        </p>
      )}

      {data && elegiveis.length === 0 && (
        <p className="text-sm text-ink-muted-text">
          Nenhuma dívida ativa em aberto — não há o que planejar.
        </p>
      )}

      {elegiveis.length > 0 && (
        <div className="grid gap-5 min-[980px]:grid-cols-3">
          {resultados.map((r) => (
            <EstrategiaCard key={r.chave} resultado={r} labelMes={labelMes} />
          ))}
        </div>
      )}
    </div>
  );
}
