"use client";

import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { AcaoCard, CardLista, ListaCards } from "@/components/ui/lista-cards";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useExcluirAvulsa } from "@/hooks/use-transacoes";
import type { OrigemTransacaoCasa, TransacaoCasa } from "@/lib/queries/casa";
import { formatarDataIso } from "@/lib/utils";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const ORIGEM_LABEL: Record<OrigemTransacaoCasa, string> = {
  regra: "Recorrente",
  divida: "Dívida",
  avulsa: "Avulsa",
};

function StatusBadge({ pago }: { pago: boolean }) {
  return (
    <span
      className={
        pago
          ? "inline-block rounded-full bg-accent-soft-bg px-2.5 py-0.5 text-xs font-semibold text-accent-soft-text"
          : "inline-block rounded-full bg-warn-soft-bg px-2.5 py-0.5 text-xs font-semibold text-warn-soft-text"
      }
    >
      {pago ? "Pago" : "A pagar"}
    </span>
  );
}

const classeAcao =
  "alvo-toque rounded-md p-2 text-ink-muted-text hover:bg-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

interface CasaTransacoesListProps {
  transacoes: TransacaoCasa[];
  onEditar: (transacao: TransacaoCasa) => void;
}

/**
 * Lançamentos da Casa no mês (spec 036, RF03). Só avulsas a pagar têm
 * editar/excluir; nunca há "marcar como paga" aqui (RF13/RF14).
 */
export function CasaTransacoesList({ transacoes, onEditar }: CasaTransacoesListProps) {
  const excluir = useExcluirAvulsa();

  function handleExcluir(transacao: TransacaoCasa) {
    if (!window.confirm("Excluir esta despesa avulsa?")) return;

    excluir.mutate(transacao.id, {
      onSuccess: () => toast.success("Despesa excluída"),
      onError: (error) => toast.error(error.message),
    });
  }

  if (transacoes.length === 0) {
    return <p className="text-sm text-ink-muted-text">Nenhum lançamento da casa neste mês.</p>;
  }

  return (
    <>
      <div className="hidden min-[980px]:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Data</TableHead>
              <TableHead>Descrição</TableHead>
              <TableHead>Categoria</TableHead>
              <TableHead>Origem</TableHead>
              <TableHead>Valor</TableHead>
              <TableHead>Status</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {transacoes.map((transacao) => (
              <TableRow key={transacao.id}>
                <TableCell>{formatarDataIso(transacao.data)}</TableCell>
                <TableCell className="font-medium">{transacao.nome ?? "—"}</TableCell>
                <TableCell>{transacao.categoria_nome}</TableCell>
                <TableCell>{ORIGEM_LABEL[transacao.origem]}</TableCell>
                <TableCell className="font-semibold">
                  {formatterMoeda.format(transacao.valor)}
                </TableCell>
                <TableCell>
                  <StatusBadge pago={transacao.pago} />
                </TableCell>
                <TableCell>
                  {transacao.editavel && (
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        aria-label="Editar despesa"
                        onClick={() => onEditar(transacao)}
                        className={classeAcao}
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Excluir despesa"
                        onClick={() => handleExcluir(transacao)}
                        className={`${classeAcao} hover:text-destructive`}
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ListaCards>
        {transacoes.map((transacao) => (
          <CardLista
            key={transacao.id}
            titulo={transacao.nome ?? transacao.categoria_nome}
            subtitulo={`${formatarDataIso(transacao.data)} · ${transacao.categoria_nome} · ${
              ORIGEM_LABEL[transacao.origem]
            }`}
            destaque={formatterMoeda.format(transacao.valor)}
            campos={[{ rotulo: "Status", valor: <StatusBadge pago={transacao.pago} /> }]}
            acoes={
              transacao.editavel ? (
                <>
                  <AcaoCard
                    onClick={() => handleExcluir(transacao)}
                    className="text-destructive"
                  >
                    <Trash2 /> Excluir
                  </AcaoCard>
                  <AcaoCard onClick={() => onEditar(transacao)}>
                    <Pencil /> Editar
                  </AcaoCard>
                </>
              ) : undefined
            }
          />
        ))}
      </ListaCards>
    </>
  );
}
