"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { CardLista, ListaCards } from "@/components/ui/lista-cards";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCategorias } from "@/hooks/use-categorias";
import { useSimularCompra } from "@/hooks/use-compras";
import {
  SimularCompraInputSchema,
  type PlanoCompra,
  type SimularCompraInput,
  type SimularCompraResultado,
} from "@/lib/schemas/compra.schema";

const formatterMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const TIPO_LABEL: Record<PlanoCompra["tipo"], string> = {
  a_vista: "À vista",
  fracionado: "Fracionado",
};

const VALORES_PADRAO: SimularCompraInput = {
  nome: "",
  valor_total: 0,
  categoria_id: "",
  num_itens: null,
};

export default function ComprasPage() {
  const { data: categorias } = useCategorias();
  const simular = useSimularCompra();
  const [resultado, setResultado] = useState<SimularCompraResultado | null>(null);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<SimularCompraInput>({
    resolver: zodResolver(SimularCompraInputSchema),
    defaultValues: VALORES_PADRAO,
  });

  function onSubmit(data: SimularCompraInput) {
    simular.mutate(data, {
      onSuccess: (dados) => setResultado(dados),
      onError: (error) => toast.error(error.message),
    });
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div>
        <h1 className="font-serif text-[26px] font-semibold text-ink">Compras</h1>
        <p className="mt-1 text-sm text-ink-muted-text">
          Simule se é melhor comprar tudo de uma vez num mês futuro ou
          fracionar a compra em itens menores, sem comprometer seu saldo
          livre — sem cartão de crédito, sem juros.
        </p>
      </div>

      <div className="grid gap-6 min-[980px]:grid-cols-[340px_1fr]">
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex h-fit flex-col gap-4 rounded-[14px] border border-border bg-card-bg p-6"
        >
          <div className="space-y-1.5">
            <Label htmlFor="nome">Nome da compra</Label>
            <Input id="nome" aria-invalid={!!errors.nome} {...register("nome")} />
            {errors.nome && (
              <p className="text-sm text-destructive">{errors.nome.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="valor_total">Valor total</Label>
            <Controller
              control={control}
              name="valor_total"
              render={({ field }) => (
                <CurrencyInput
                  id="valor_total"
                  aria-invalid={!!errors.valor_total}
                  value={field.value}
                  onChange={(value) => field.onChange(value ?? 0)}
                />
              )}
            />
            {errors.valor_total && (
              <p className="text-sm text-destructive">{errors.valor_total.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="categoria_id">Categoria</Label>
            <Select
              id="categoria_id"
              aria-invalid={!!errors.categoria_id}
              {...register("categoria_id")}
            >
              <option value="">Selecione</option>
              {categorias?.map((categoria) => (
                <option key={categoria.id} value={categoria.id}>
                  {categoria.nome}
                </option>
              ))}
            </Select>
            {errors.categoria_id && (
              <p className="text-sm text-destructive">{errors.categoria_id.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="num_itens">Número de itens divisíveis (opcional)</Label>
            <Input
              id="num_itens"
              type="number"
              min={2}
              max={12}
              {...register("num_itens", {
                setValueAs: (value) => (value === "" ? null : Number(value)),
              })}
            />
            {errors.num_itens && (
              <p className="text-sm text-destructive">{errors.num_itens.message}</p>
            )}
          </div>

          <Button type="submit" disabled={simular.isPending}>
            {simular.isPending ? "Simulando..." : "Simular"}
          </Button>
        </form>

        <div className="space-y-3">
          {resultado && resultado.aviso && (
            <p className="text-sm text-destructive">{resultado.aviso}</p>
          )}

          {resultado && resultado.planos.length > 0 && (
            <>
              <div className="hidden min-[980px]:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Plano</TableHead>
                    <TableHead>Parcelas</TableHead>
                    <TableHead>Valor por vez</TableHead>
                    <TableHead>Conclusão</TableHead>
                    <TableHead>Viável</TableHead>
                    <TableHead>Recomendado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {resultado.planos.map((plano, index) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium">{TIPO_LABEL[plano.tipo]}</TableCell>
                      <TableCell>{plano.num_parcelas}x</TableCell>
                      <TableCell className="font-semibold">
                        {formatterMoeda.format(plano.valor_por_parcela)}
                      </TableCell>
                      <TableCell>{plano.mes_conclusao}</TableCell>
                      <TableCell>{plano.viavel ? "Sim" : "Não"}</TableCell>
                      <TableCell>
                        {plano.recomendado && <span className="text-gold-indicator">★</span>}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              </div>
              <ListaCards>
                {resultado.planos.map((plano, index) => (
                  <CardLista
                    key={index}
                    titulo={
                      <>
                        {TIPO_LABEL[plano.tipo]}
                        {plano.recomendado && <span className="ml-1.5 text-gold-indicator">★</span>}
                      </>
                    }
                    subtitulo={`${plano.num_parcelas}x · conclusão ${plano.mes_conclusao}`}
                    destaque={formatterMoeda.format(plano.valor_por_parcela)}
                    campos={[{ rotulo: "Viável", valor: plano.viavel ? "Sim" : "Não" }]}
                  />
                ))}
              </ListaCards>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
