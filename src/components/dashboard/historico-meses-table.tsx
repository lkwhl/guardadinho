import { CardLista, ListaCards } from "@/components/ui/lista-cards";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { MesDashboard } from "@/lib/queries/dashboard";
import { formatarMesLabel } from "@/lib/utils";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

/**
 * Últimos 12 meses, do mais recente ao mais antigo: recebido, pago e sobra,
 * só com transações confirmadas (RF06, ADR-003, spec 033). Mês sem nenhuma
 * confirmação aparece como "sem registros", não como sobra zero (RF07).
 */
export function HistoricoMesesTable({ meses }: { meses: MesDashboard[] }) {
  const passados = meses.filter((mes) => mes.periodo === "passado").reverse();

  return (
    <>
      <div className="hidden min-[980px]:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Mês</TableHead>
              <TableHead className="text-right">Recebido</TableHead>
              <TableHead className="text-right">Pago</TableHead>
              <TableHead className="text-right">Sobrou</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {passados.map((mes) => (
              <TableRow key={mes.mes_referencia}>
                <TableCell>{formatarMesLabel(mes.mes_referencia)}</TableCell>
                {mes.sem_dados ? (
                  <TableCell colSpan={3} className="text-right text-ink-muted-text">
                    Sem registros
                  </TableCell>
                ) : (
                  <>
                    <TableCell className="text-right">
                      {formatterMoeda.format(mes.receita_realizada)}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatterMoeda.format(mes.despesa_realizada)}
                    </TableCell>
                    <TableCell
                      className={
                        mes.sobra_realizada < 0
                          ? "text-right font-medium text-warn"
                          : "text-right font-medium text-ink"
                      }
                    >
                      {formatterMoeda.format(mes.sobra_realizada)}
                    </TableCell>
                  </>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ListaCards>
        {passados.map((mes) => (
          <CardLista
            key={mes.mes_referencia}
            titulo={formatarMesLabel(mes.mes_referencia)}
            subtitulo={mes.sem_dados ? "Sem registros" : undefined}
            destaque={
              mes.sem_dados ? undefined : (
                <span className={mes.sobra_realizada < 0 ? "text-warn" : undefined}>
                  {formatterMoeda.format(mes.sobra_realizada)}
                </span>
              )
            }
            campos={
              mes.sem_dados
                ? undefined
                : [
                    { rotulo: "Recebido", valor: formatterMoeda.format(mes.receita_realizada) },
                    { rotulo: "Pago", valor: formatterMoeda.format(mes.despesa_realizada) },
                  ]
            }
          />
        ))}
      </ListaCards>
    </>
  );
}
