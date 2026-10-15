"use client";

import { useState } from "react";
import { Tags } from "lucide-react";

import { CategoriaFormDialog } from "@/components/categorias/categoria-form-dialog";
import { AppBar } from "@/components/ui/app-bar";
import { BannerOffline, Esqueleto, EstadoErro, EstadoVazio } from "@/components/ui/estados";
import { Fab } from "@/components/ui/fab";
import { CabecalhoGrupo, CartaoLista, LinhaLista } from "@/components/ui/lista";
import { Segmentado } from "@/components/ui/segmentado";
import { useCategorias } from "@/hooks/use-categorias";
import {
  SUBTIPO_LABEL,
  SUBTIPOS_POR_TIPO,
  type Categoria,
} from "@/lib/schemas/categoria.schema";

type Tipo = Categoria["tipo"];

function EsqueletoCategorias() {
  return (
    <div role="status" aria-label="Carregando" className="flex flex-col gap-4">
      {[3, 2].map((linhas, grupo) => (
        <div key={grupo} className="flex flex-col gap-2">
          <Esqueleto className="h-4 w-24 rounded-md" />
          <div className="overflow-hidden rounded-[14px] border border-border bg-surface-card">
            {Array.from({ length: linhas }, (_, i) => (
              <div key={i} className="flex h-[68px] items-center border-b border-divider px-4 last:border-b-0">
                <Esqueleto className="h-3.5 w-2/5 rounded-md" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Categorias (spec 038, RF53): segmentado Despesas/Receitas, grupos por
 * subtipo e formulário em sheet com editar e excluir.
 */
export default function CategoriasPage() {
  const { data: categorias, isLoading, isError, refetch, dataUpdatedAt } = useCategorias();

  const [tipo, setTipo] = useState<Tipo>("despesa");
  const [formAberto, setFormAberto] = useState(false);
  const [categoriaEmEdicao, setCategoriaEmEdicao] = useState<Categoria | null>(null);

  function abrirNova() {
    setCategoriaEmEdicao(null);
    setFormAberto(true);
  }

  function abrirEdicao(categoria: Categoria) {
    setCategoriaEmEdicao(categoria);
    setFormAberto(true);
  }

  const doTipo = (categorias ?? []).filter((c) => c.tipo === tipo);
  // Ordem dos grupos = ordem dos subtipos no schema.
  const grupos = SUBTIPOS_POR_TIPO[tipo]
    .map((subtipo) => ({
      subtipo,
      itens: doTipo
        .filter((c) => c.subtipo === subtipo)
        .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
    }))
    .filter((grupo) => grupo.itens.length > 0);

  return (
    <div className="flex flex-1 flex-col">
      <AppBar titulo="Categorias" />

      <div className="flex flex-col gap-4 pb-16 pt-2">
        <BannerOffline atualizadoEm={dataUpdatedAt || undefined} />

        <Segmentado
          rotulo="Tipo de categoria"
          opcoes={[
            { valor: "despesa", rotulo: "Despesas" },
            { valor: "receita", rotulo: "Receitas" },
          ]}
          valor={tipo}
          onChange={setTipo}
        />

        {isLoading && <EsqueletoCategorias />}

        {isError && <EstadoErro conteudo="as categorias" onTentarDeNovo={() => refetch()} />}

        {categorias && grupos.length === 0 && (
          <EstadoVazio
            icone={Tags}
            titulo={tipo === "despesa" ? "Nenhuma categoria de despesa" : "Nenhuma categoria de receita"}
            descricao="Toque em “Nova categoria” para criar a primeira."
          />
        )}

        {grupos.map((grupo) => (
          <section key={grupo.subtipo} className="flex flex-col gap-2">
            <CabecalhoGrupo titulo={`${SUBTIPO_LABEL[grupo.subtipo]} · ${grupo.itens.length}`} />
            <CartaoLista>
              {grupo.itens.map((categoria) => (
                <LinhaLista
                  key={categoria.id}
                  titulo={categoria.nome}
                  onClick={() => abrirEdicao(categoria)}
                />
              ))}
            </CartaoLista>
          </section>
        ))}
      </div>

      <Fab rotulo="Nova categoria" onClick={abrirNova} />

      <CategoriaFormDialog
        open={formAberto}
        onOpenChange={setFormAberto}
        categoria={categoriaEmEdicao}
        tipoInicial={tipo}
        permitirExcluir
      />
    </div>
  );
}
