"use client";

import Link from "next/link";
import { Landmark } from "lucide-react";

import { Card, CardCabecalho, Destaque } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { CartaoLista, LinhaLista, ValorLinha } from "@/components/ui/lista";
import { BarraMes, BarraProgresso, MarcaLegenda } from "@/components/ui/progresso";
import { formatarMoeda, nomeMes, partesMoeda } from "@/lib/formatacao";
import type { DividaCasa } from "@/lib/queries/casa";
import type { DespesaCategoria } from "@/lib/queries/projecao";
import { cn } from "@/lib/utils";

/** Destaque "Casa em {mês}" com barra pago · a pagar (spec 038, RF49). */
export function DestaqueCasa({
  mes,
  pago,
  total,
}: {
  mes: string;
  pago: number;
  total: number;
}) {
  const { inteiro, centavos } = partesMoeda(total);
  const aPagar = Math.max(0, total - pago);

  return (
    <Destaque className="px-5 py-[18px]">
      <p className="text-[13px] leading-[18px] text-on-brand-2">Casa em {nomeMes(mes)}</p>
      <p className="valor mt-0.5 font-serif text-[36px] leading-[42px] font-semibold">
        {inteiro}
        <span className="text-[24px]">{centavos}</span>
      </p>
      <BarraMes pago={pago} aPagar={aPagar} total={total} sobreMarca className="mt-3 h-2" />
      <div className="valor mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px] leading-[18px] text-on-brand-2">
        <span className="flex items-center gap-1.5">
          <MarcaLegenda className="bg-hero-pago" />
          Pago {formatarMoeda(pago)}
        </span>
        <span className="flex items-center gap-1.5">
          <MarcaLegenda className="bg-hero-apagar" />A pagar {formatarMoeda(aPagar)}
        </span>
      </div>
    </Destaque>
  );
}

/** Paleta categórica de ordem fixa (DS); "Outras" fica neutra. */
const CORES = ["bg-data-1", "bg-data-2", "bg-data-3", "bg-data-4", "bg-data-5", "bg-data-6"];
const MAXIMO_CATEGORIAS = 6;

function agruparOutras(categorias: DespesaCategoria[]) {
  if (categorias.length <= MAXIMO_CATEGORIAS) return categorias;
  const principais = categorias.slice(0, MAXIMO_CATEGORIAS);
  const resto = categorias.slice(MAXIMO_CATEGORIAS);
  return [
    ...principais,
    {
      categoria_id: "outras",
      categoria_nome: "Outras",
      valor: resto.reduce((soma, c) => soma + c.valor, 0),
      percentual: resto.reduce((soma, c) => soma + c.percentual, 0),
    },
  ];
}

/**
 * Barras horizontais dos próximos 12 meses por categoria da Casa (RF49):
 * até 6 + "Outras", valor e % sempre em texto (RF62).
 */
export function CategoriasCasa({
  categorias,
  total,
}: {
  categorias: DespesaCategoria[];
  total: number;
}) {
  const itens = agruparOutras(categorias);
  const maior = Math.max(...itens.map((c) => c.valor), 0);

  return (
    <Card className="flex flex-col gap-3.5 p-4">
      <p className="valor text-[13px] leading-[18px] text-text-3">
        Próximos 12 meses · {formatarMoeda(total)}
      </p>
      {itens.length === 0 && (
        <p className="text-body-m text-text-2">
          Nenhuma conta da casa projetada nos próximos 12 meses.
        </p>
      )}
      {itens.map((categoria, i) => {
        const cor = categoria.categoria_id === "outras" ? "bg-border-strong" : CORES[i];
        return (
          <div key={categoria.categoria_id} className="flex flex-col gap-1.5">
            <div className="flex justify-between gap-3 text-body-m">
              <span className="flex min-w-0 items-center gap-2 text-text-1">
                <span aria-hidden className={cn("size-2.5 shrink-0 rounded-[3px]", cor)} />
                <span className="truncate">{categoria.categoria_nome}</span>
              </span>
              <span className="valor shrink-0">
                <strong className="font-semibold text-text-1">{formatarMoeda(categoria.valor)}</strong>{" "}
                <span className="text-text-3">{Math.round(categoria.percentual * 100)}%</span>
              </span>
            </div>
            <div aria-hidden className="h-2 overflow-hidden rounded-[4px] bg-divider">
              <div
                className={cn("h-full rounded-[4px] transition-[width] duration-[320ms] ease-standard", cor)}
                style={{ width: `${maior > 0 ? (categoria.valor / maior) * 100 : 0}%` }}
              />
            </div>
          </div>
        );
      })}
    </Card>
  );
}

/** Aviso tracejado ou lista curta das dívidas da Casa (RF49; spec 036, RF05). */
export function DividasCasa({ dividas }: { dividas: DividaCasa[] }) {
  if (dividas.length === 0) {
    return (
      <div className="flex items-center gap-3 rounded-[14px] border border-dashed border-border-strong px-4 py-3.5">
        <Landmark className="size-5 shrink-0 text-text-3" />
        <span className="flex-1 text-body-m text-text-2">Nenhuma dívida da casa em aberto.</span>
      </div>
    );
  }

  return (
    <Card className="overflow-hidden">
      <CardCabecalho
        titulo="Dívidas da casa"
        acao={
          <Link href="/dividas" className={buttonVariants({ variant: "texto", size: "sm" })}>
            Ver em Dívidas
          </Link>
        }
      />
      <CartaoLista className="rounded-none border-0 border-t border-divider">
        {dividas.map((divida) => (
          <LinhaLista
            key={divida.id}
            titulo={divida.nome}
            meta={`${divida.categoria_nome} · ${divida.parcelas_pagas}/${divida.quantidade_parcelas} parcelas`}
            fim={<ValorLinha valor={divida.valor_parcela} legenda="por mês" />}
            rodape={
              <div className="flex">
                <BarraProgresso
                  valor={divida.parcelas_pagas}
                  total={divida.quantidade_parcelas}
                  rotulo={`${divida.parcelas_pagas} de ${divida.quantidade_parcelas} parcelas pagas`}
                />
              </div>
            }
          />
        ))}
      </CartaoLista>
    </Card>
  );
}
