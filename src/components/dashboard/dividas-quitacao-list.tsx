import { CardLista, ListaCards } from "@/components/ui/lista-cards";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { DividaComStatus } from "@/lib/queries/dividas";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const MESES_ABREVIADOS = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];

function formatarMesLabel(mesReferencia: string) {
  const [ano, mes] = mesReferencia.split("-");
  return `${MESES_ABREVIADOS[Number(mes) - 1]}/${ano}`;
}

interface DividasQuitacaoListProps {
  dividas: DividaComStatus[];
}

/**
 * Dívidas ativas e ainda não quitadas (RF07, RF08, spec 009; RF13, spec 033):
 * parcelas pagas (com ajuste da spec 032), meses até quitar, valor total e
 * restante.
 */
export function DividasQuitacaoList({ dividas }: DividasQuitacaoListProps) {
  const pendentes = dividas.filter((divida) => divida.ativo && !divida.quitada);

  if (pendentes.length === 0) {
    return (
      <p className="text-sm text-ink-muted-text">
        Nenhuma dívida ativa pendente de quitação.
      </p>
    );
  }

  return (
    <>
      <div className="hidden min-[980px]:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Parcelas</TableHead>
              <TableHead>Até quitar</TableHead>
              <TableHead>Quitação prevista</TableHead>
              <TableHead className="text-right">Valor total</TableHead>
              <TableHead className="text-right">Restante</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pendentes.map((divida) => (
              <TableRow key={divida.id}>
                <TableCell>{divida.nome}</TableCell>
                <TableCell>
                  {divida.parcelas_pagas}/{divida.quantidade_parcelas}
                </TableCell>
                <TableCell>
                  {divida.parcelas_restantes}{" "}
                  {divida.parcelas_restantes === 1 ? "mês" : "meses"}
                </TableCell>
                <TableCell>{formatarMesLabel(divida.data_quitacao_projetada)}</TableCell>
                <TableCell className="text-right">
                  {formatterMoeda.format(divida.quantidade_parcelas * divida.valor_parcela)}
                </TableCell>
                <TableCell className="text-right">
                  {formatterMoeda.format(divida.valor_restante)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ListaCards>
        {pendentes.map((divida) => (
          <CardLista
            key={divida.id}
            titulo={divida.nome}
            subtitulo={`${divida.parcelas_pagas}/${divida.quantidade_parcelas} parcelas · quita em ${formatarMesLabel(divida.data_quitacao_projetada)}`}
            destaque={formatterMoeda.format(divida.valor_restante)}
            campos={[
              {
                rotulo: "Até quitar",
                valor: `${divida.parcelas_restantes} ${divida.parcelas_restantes === 1 ? "mês" : "meses"}`,
              },
              {
                rotulo: "Valor total",
                valor: formatterMoeda.format(divida.quantidade_parcelas * divida.valor_parcela),
              },
            ]}
          />
        ))}
      </ListaCards>
    </>
  );
}
