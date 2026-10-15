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
import { Campo, ErroCampo, Label } from "@/components/ui/label";
import { useCriarCenario } from "@/hooks/use-simulador";
import { CenarioNomeInputSchema, type CenarioNomeInput } from "@/lib/schemas/simulador.schema";

interface CenarioFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCriado: (id: string) => void;
}

const VALORES_PADRAO: CenarioNomeInput = { nome: "" };

/** Cria um cenário vazio (RF01); alterações são adicionadas na página de detalhe. */
export function CenarioFormDialog({ open, onOpenChange, onCriado }: CenarioFormDialogProps) {
  const criar = useCriarCenario();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CenarioNomeInput>({
    resolver: zodResolver(CenarioNomeInputSchema),
    defaultValues: VALORES_PADRAO,
  });

  useEffect(() => {
    if (open) reset(VALORES_PADRAO);
  }, [open, reset]);

  function onSubmit(data: CenarioNomeInput) {
    criar.mutate(data, {
      onSuccess: (cenario) => {
        toast.success("Cenário criado");
        onOpenChange(false);
        onCriado(cenario.id);
      },
      onError: (error) => toast.error(error.message),
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <DialogHeader>
            <DialogTitle>Novo cenário</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <Campo>
              <Label htmlFor="nome">Nome</Label>
              <Input
                id="nome"
                placeholder="Ex.: Quitar carro antes de financiar reforma"
                aria-invalid={!!errors.nome}
                {...register("nome")}
              />
              <ErroCampo>{errors.nome?.message}</ErroCampo>
            </Campo>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" carregando={criar.isPending}>
              Criar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
