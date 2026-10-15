"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { AppBar } from "@/components/ui/app-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Input } from "@/components/ui/input";
import { Campo, ErroCampo, Label } from "@/components/ui/label";
import { CartaoLista, LinhaLista, ValorLinha } from "@/components/ui/lista";
import { Select } from "@/components/ui/select";
import { useCategorias } from "@/hooks/use-categorias";
import { useSimularCompra } from "@/hooks/use-compras";
import {
  SimularCompraInputSchema,
  type PlanoCompra,
  type SimularCompraInput,
  type SimularCompraResultado,
} from "@/lib/schemas/compra.schema";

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
    <>
      <AppBar titulo="Compras" />
      <div className="flex flex-1 flex-col gap-4 pb-6 pt-2">
        <p className="text-body-m text-text-2">
          Simule se é melhor comprar tudo de uma vez num mês futuro ou fracionar a compra em
          itens menores, sem comprometer seu saldo livre. Sem cartão de crédito, sem juros.
        </p>

        <div className="grid gap-4 min-[980px]:grid-cols-[340px_1fr]">
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="flex h-fit flex-col gap-4 rounded-[14px] border border-border bg-surface-card p-4"
          >
            <Campo>
              <Label htmlFor="nome">Nome da compra</Label>
              <Input id="nome" aria-invalid={!!errors.nome} {...register("nome")} />
              <ErroCampo>{errors.nome?.message}</ErroCampo>
            </Campo>

            <Campo>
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
              <ErroCampo>{errors.valor_total?.message}</ErroCampo>
            </Campo>

            <Campo>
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
              <ErroCampo>{errors.categoria_id?.message}</ErroCampo>
            </Campo>

            <Campo>
              <Label htmlFor="num_itens">Número de itens divisíveis (opcional)</Label>
              <Input
                id="num_itens"
                type="number"
                inputMode="numeric"
                min={2}
                max={12}
                {...register("num_itens", {
                  setValueAs: (value) => (value === "" ? null : Number(value)),
                })}
              />
              <ErroCampo>{errors.num_itens?.message}</ErroCampo>
            </Campo>

            <Button type="submit" size="lg" carregando={simular.isPending}>
              Simular
            </Button>
          </form>

          <div className="flex flex-col gap-3">
            {resultado && resultado.aviso && (
              <p
                role="status"
                className="rounded-[14px] bg-negative-bg px-4 py-3 text-body-m text-negative"
              >
                {resultado.aviso}
              </p>
            )}

            {resultado && resultado.planos.length > 0 && (
              <CartaoLista>
                {resultado.planos.map((plano, index) => (
                  <LinhaLista
                    key={index}
                    titulo={TIPO_LABEL[plano.tipo]}
                    badge={plano.recomendado ? <Badge tom="essencial">Recomendado</Badge> : undefined}
                    meta={
                      <>
                        {plano.num_parcelas}x · conclusão {plano.mes_conclusao} ·{" "}
                        <span className={plano.viavel ? "text-positive" : "text-negative"}>
                          {plano.viavel ? "viável" : "não viável"}
                        </span>
                      </>
                    }
                    fim={<ValorLinha valor={plano.valor_por_parcela} legenda="por vez" />}
                  />
                ))}
              </CartaoLista>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
