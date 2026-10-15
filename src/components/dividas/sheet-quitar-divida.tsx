"use client";

import { useState } from "react";

import { PreviaQuitacao } from "@/components/dividas/previa-quitacao";
import { Button } from "@/components/ui/button";
import { Sheet, SheetCabecalho, SheetCorpo, SheetRodape, useSheet } from "@/components/ui/sheet";
import { TecladoNumerico, ValorDigitado } from "@/components/ui/teclado-numerico";
import { useAcaoDesfazivel } from "@/hooks/use-acao-desfazivel";
import { useQuitarAntecipadamente } from "@/hooks/use-dividas";
import { useValorCentavos } from "@/hooks/use-valor-centavos";
import { formatarMoeda } from "@/lib/formatacao";
import type { DividaComStatus } from "@/lib/queries/dividas";
import type { EstrategiaQuitacaoAntecipada } from "@/lib/schemas/quitacao-antecipada.schema";
import { calcularPlanoQuitacaoAntecipada } from "@/lib/utils";

function ConteudoQuitar({ divida }: { divida: DividaComStatus }) {
  const { fechar } = useSheet();
  const agendar = useAcaoDesfazivel();
  const quitarAntecipadamente = useQuitarAntecipadamente();
  const { valor, digitar, apagar, definir } = useValorCentavos();
  const [estrategia, setEstrategia] =
    useState<EstrategiaQuitacaoAntecipada>("manter_quantidade_parcelas");

  const saldoDevedor = divida.valor_restante;

  function abater() {
    if (valor <= 0) return;
    const plano = calcularPlanoQuitacaoAntecipada({
      parcelasRestantesAntes: divida.parcelas_restantes,
      valorParcelaAtual: divida.valor_parcela,
      valorAbatido: valor,
      incluiTransacaoAtual: false,
      estrategia,
    });

    fechar();
    agendar({
      mensagem: plano.quitada
        ? `${divida.nome} quitada`
        : `Parcelas de ${divida.nome} recalculadas`,
      chaves: [["dividas"], ["transacoes"], ["projecao"]],
      aplicar: (queryClient) =>
        queryClient.setQueryData<DividaComStatus[]>(["dividas"], (lista) =>
          lista?.map((d) => {
            if (d.id !== divida.id) return d;
            if (plano.quitada) {
              return { ...d, quitada: true, parcelas_restantes: 0, valor_restante: 0 };
            }
            const restantes = plano.quantidade_parcelas_restantes;
            return {
              ...d,
              valor_parcela: plano.valor_parcela,
              parcelas_restantes: restantes,
              quantidade_parcelas: d.parcelas_pagas + restantes,
              valor_restante: restantes * plano.valor_parcela,
            };
          })
        ),
      // Mesmo payload do diálogo anterior (spec 023, RF10/RF11): sem
      // `transacao_id` e sem estratégia quando o valor quita a dívida.
      executar: () =>
        quitarAntecipadamente.mutateAsync({
          id: divida.id,
          input: { valor, estrategia: plano.quitada ? undefined : estrategia },
        }),
      mensagemErro: "Não deu para quitar a dívida. Tente de novo.",
    });
  }

  return (
    <>
      <SheetCabecalho titulo="Quitar antecipadamente" />
      <SheetCorpo className="flex flex-col gap-3 pb-2">
        <div className="rounded-[14px] bg-surface-field px-3.5 py-3">
          <p className="truncate text-body-l font-semibold text-text-1">{divida.nome}</p>
          <p className="valor mt-0.5 truncate text-[13px] leading-[18px] text-text-3">
            {divida.parcelas_pagas} de {divida.quantidade_parcelas} pagas · parcela{" "}
            {formatarMoeda(divida.valor_parcela)}
          </p>
        </div>

        <div className="flex flex-col items-center pb-0.5 pt-1">
          <ValorDigitado rotulo="Valor extra para abater" valor={valor} />
          <button
            type="button"
            onClick={() => definir(saldoDevedor)}
            className="valor mt-1.5 inline-flex min-h-8 items-center rounded-full bg-divider px-3 text-[13px] font-semibold text-text-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            Saldo devedor {formatarMoeda(saldoDevedor)}
          </button>
        </div>

        <PreviaQuitacao
          estrategia={estrategia}
          onEstrategia={setEstrategia}
          parcelasRestantes={divida.parcelas_restantes}
          valorParcela={divida.valor_parcela}
          valorAbatido={valor}
          incluiTransacaoAtual={false}
          prefixo="Novo plano"
        />

        <TecladoNumerico onDigitar={digitar} onApagar={apagar} />
      </SheetCorpo>
      <SheetRodape>
        <Button size="lg" disabled={valor <= 0} onClick={abater}>
          {valor > 0 ? `Abater ${formatarMoeda(valor)}` : "Digite um valor"}
        </Button>
      </SheetRodape>
    </>
  );
}

/**
 * Quitação antecipada independente (spec 038, RF44; spec 023, RF10/RF11):
 * abate o saldo de uma dívida ativa sem marcar transação como paga. Ação
 * desfazível — o envio só acontece ao fim do snackbar (ADR-004).
 */
export function SheetQuitarDivida({
  divida,
  open,
  onOpenChange,
}: {
  divida: DividaComStatus | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Sheet open={open && !!divida} onOpenChange={onOpenChange}>
      {divida && <ConteudoQuitar key={divida.id} divida={divida} />}
    </Sheet>
  );
}
