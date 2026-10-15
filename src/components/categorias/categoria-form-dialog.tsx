"use client";

import { useEffect, useId } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useAtualizarCategoria, useCriarCategoria } from "@/hooks/use-categorias";
import {
  CategoriaInputSchema,
  SUBTIPO_LABEL,
  SUBTIPOS_POR_TIPO,
  type Categoria,
  type CategoriaInput,
} from "@/lib/schemas/categoria.schema";

interface CategoriaFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categoria?: Categoria | null;
  tipoInicial?: CategoriaInput["tipo"];
  /** Pré-seleciona o subtipo em categoria nova (ex.: criada a partir da Casa). */
  subtipoInicial?: CategoriaInput["subtipo"];
  onSaved?: (categoria: Categoria) => void;
}

export function CategoriaFormDialog({
  open,
  onOpenChange,
  categoria,
  tipoInicial,
  subtipoInicial,
  onSaved,
}: CategoriaFormDialogProps) {
  const criar = useCriarCategoria();
  const atualizar = useAtualizarCategoria();
  const isEditing = !!categoria;
  const isPending = criar.isPending || atualizar.isPending;
  const nomeId = useId();
  const tipoId = useId();
  const subtipoId = useId();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CategoriaInput>({
    resolver: zodResolver(CategoriaInputSchema),
  });
  const tipoSelecionado = watch("tipo") ?? "despesa";

  useEffect(() => {
    if (open) {
      reset({
        nome: categoria?.nome ?? "",
        tipo: categoria?.tipo ?? tipoInicial ?? "despesa",
        // Sem subtipo pré-selecionado em categoria nova: força a escolha (RF07),
        // salvo quando a tela que abriu já define o subtipo (spec 036).
        subtipo: categoria?.subtipo ?? subtipoInicial ?? ("" as CategoriaInput["subtipo"]),
      });
    }
  }, [open, categoria, tipoInicial, subtipoInicial, reset]);

  function onSubmit(data: CategoriaInput) {
    const onSuccess = (categoriaSalva: Categoria) => {
      toast.success(isEditing ? "Categoria atualizada" : "Categoria criada");
      onSaved?.(categoriaSalva);
      onOpenChange(false);
    };
    const onError = (error: Error) => toast.error(error.message);

    if (isEditing && categoria) {
      atualizar.mutate({ id: categoria.id, input: data }, { onSuccess, onError });
    } else {
      criar.mutate(data, { onSuccess, onError });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <DialogHeader>
            <DialogTitle>
              {isEditing ? "Editar categoria" : "Nova categoria"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor={nomeId}>Nome</Label>
              <Input
                id={nomeId}
                aria-invalid={!!errors.nome}
                {...register("nome")}
              />
              {errors.nome && (
                <p className="text-sm text-destructive">{errors.nome.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor={tipoId}>Tipo</Label>
              <Select
                id={tipoId}
                aria-invalid={!!errors.tipo}
                {...register("tipo", {
                  // RF09: trocar o tipo invalida o subtipo escolhido.
                  onChange: () =>
                    setValue("subtipo", "" as CategoriaInput["subtipo"]),
                })}
              >
                <option value="receita">Receita</option>
                <option value="despesa">Despesa</option>
              </Select>
              {errors.tipo && (
                <p className="text-sm text-destructive">{errors.tipo.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor={subtipoId}>Subtipo</Label>
              <Select
                id={subtipoId}
                aria-invalid={!!errors.subtipo}
                {...register("subtipo")}
              >
                <option value="">Selecione</option>
                {SUBTIPOS_POR_TIPO[tipoSelecionado].map((subtipo) => (
                  <option key={subtipo} value={subtipo}>
                    {SUBTIPO_LABEL[subtipo]}
                  </option>
                ))}
              </Select>
              {errors.subtipo && (
                <p className="text-sm text-destructive">{errors.subtipo.message}</p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
