"use client";

import { useEffect } from "react";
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
  type Categoria,
  type CategoriaInput,
} from "@/lib/schemas/categoria.schema";

interface CategoriaFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categoria?: Categoria | null;
}

export function CategoriaFormDialog({
  open,
  onOpenChange,
  categoria,
}: CategoriaFormDialogProps) {
  const criar = useCriarCategoria();
  const atualizar = useAtualizarCategoria();
  const isEditing = !!categoria;
  const isPending = criar.isPending || atualizar.isPending;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CategoriaInput>({
    resolver: zodResolver(CategoriaInputSchema),
  });

  useEffect(() => {
    if (open) {
      reset({ nome: categoria?.nome ?? "", tipo: categoria?.tipo ?? "despesa" });
    }
  }, [open, categoria, reset]);

  function onSubmit(data: CategoriaInput) {
    const onSuccess = () => {
      toast.success(isEditing ? "Categoria atualizada" : "Categoria criada");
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
              <Label htmlFor="nome">Nome</Label>
              <Input
                id="nome"
                aria-invalid={!!errors.nome}
                {...register("nome")}
              />
              {errors.nome && (
                <p className="text-sm text-destructive">{errors.nome.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="tipo">Tipo</Label>
              <Select id="tipo" aria-invalid={!!errors.tipo} {...register("tipo")}>
                <option value="receita">Receita</option>
                <option value="despesa">Despesa</option>
              </Select>
              {errors.tipo && (
                <p className="text-sm text-destructive">{errors.tipo.message}</p>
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
