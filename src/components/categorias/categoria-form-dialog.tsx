"use client";

import { useEffect, useId, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Campo, ErroCampo, Label } from "@/components/ui/label";
import { Segmentado } from "@/components/ui/segmentado";
import { Select } from "@/components/ui/select";
import { SheetFormulario } from "@/components/ui/sheet-formulario";
import {
  useAtualizarCategoria,
  useCriarCategoria,
  useExcluirCategoria,
} from "@/hooks/use-categorias";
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
  /** Mostra "Excluir categoria" na edição (tela Categorias — spec 038, RF53). */
  permitirExcluir?: boolean;
}

/**
 * Formulário de categoria em sheet de tela cheia (spec 038, RF52). Excluir
 * confirma dentro do próprio sheet (RF29) e envia na hora — não é
 * desfazível porque o servidor pode recusar (categoria em uso) e a
 * mensagem dele precisa chegar ao usuário.
 */
export function CategoriaFormDialog({
  open,
  onOpenChange,
  categoria,
  tipoInicial,
  subtipoInicial,
  onSaved,
  permitirExcluir,
}: CategoriaFormDialogProps) {
  const criar = useCriarCategoria();
  const atualizar = useAtualizarCategoria();
  const excluir = useExcluirCategoria();
  const isEditing = !!categoria;
  const isPending = criar.isPending || atualizar.isPending;
  const nomeId = useId();
  const subtipoId = useId();
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);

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
      setConfirmandoExclusao(false);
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

  function confirmarExclusao() {
    if (!categoria) return;
    excluir.mutate(categoria.id, {
      onSuccess: () => {
        toast.success(`Categoria "${categoria.nome}" excluída`);
        onOpenChange(false);
      },
      onError: (error) => {
        setConfirmandoExclusao(false);
        toast.error(error.message);
      },
    });
  }

  return (
    <SheetFormulario
      open={open}
      onOpenChange={onOpenChange}
      titulo={isEditing ? "Editar categoria" : "Nova categoria"}
      // O formulário pode abrir de dentro de outro (CategoriaSelect): o submit
      // não pode subir para o formulário pai pela árvore do React.
      onSubmit={(event) => {
        event.stopPropagation();
        void handleSubmit(onSubmit)(event);
      }}
      salvando={isPending}
      rodapeExtra={
        isEditing && permitirExcluir && !confirmandoExclusao ? (
          <Button
            type="button"
            variant="destrutivo"
            size="lg"
            onClick={() => setConfirmandoExclusao(true)}
          >
            <Trash2 className="size-5" />
            Excluir
          </Button>
        ) : undefined
      }
    >
      {confirmandoExclusao && categoria && (
        <div role="alert" className="flex flex-col gap-4 rounded-[14px] bg-negative-bg p-4">
          <p className="text-body-l text-text-1 text-pretty">
            Excluir a categoria &ldquo;{categoria.nome}&rdquo;?
          </p>
          <div className="flex gap-2 [&>*]:flex-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmandoExclusao(false)}
              disabled={excluir.isPending}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="perigo"
              onClick={confirmarExclusao}
              carregando={excluir.isPending}
            >
              Excluir
            </Button>
          </div>
        </div>
      )}

      <Campo>
        <Label htmlFor={nomeId}>Nome</Label>
        <Input id={nomeId} aria-invalid={!!errors.nome} {...register("nome")} />
        <ErroCampo>{errors.nome?.message}</ErroCampo>
      </Campo>

      <Campo>
        <Label>Tipo</Label>
        <Segmentado
          rotulo="Tipo da categoria"
          opcoes={[
            { valor: "despesa", rotulo: "Despesa" },
            { valor: "receita", rotulo: "Receita" },
          ]}
          valor={tipoSelecionado}
          onChange={(tipo) => {
            if (tipo === tipoSelecionado) return;
            setValue("tipo", tipo);
            // RF09: trocar o tipo invalida o subtipo escolhido.
            setValue("subtipo", "" as CategoriaInput["subtipo"]);
          }}
        />
        <ErroCampo>{errors.tipo?.message}</ErroCampo>
      </Campo>

      <Campo>
        <Label htmlFor={subtipoId}>Subtipo</Label>
        <Select id={subtipoId} aria-invalid={!!errors.subtipo} {...register("subtipo")}>
          <option value="">Selecione</option>
          {SUBTIPOS_POR_TIPO[tipoSelecionado].map((subtipo) => (
            <option key={subtipo} value={subtipo}>
              {SUBTIPO_LABEL[subtipo]}
            </option>
          ))}
        </Select>
        <ErroCampo>{errors.subtipo?.message}</ErroCampo>
      </Campo>
    </SheetFormulario>
  );
}
