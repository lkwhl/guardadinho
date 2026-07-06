---
name: tanstack
description: >-
  TanStack Query (data fetching/cache) e TanStack Table (listagens) no
  Guardadinho. Use ao buscar dados de um Route Handler no client, ao
  invalidar cache após uma mutation, ou ao montar uma tabela de
  transações/regras. Não use para decidir onde a query roda no servidor
  (ver skill arquitetura).
---

# TanStack Query + Table

## Visão geral

Todo dado do servidor chega ao client via TanStack Query, consumindo os
Route Handlers do projeto (nunca o client Supabase direto). TanStack Table
monta as listagens (transações, regras recorrentes).

## Regras (faça)

- Uma `queryKey` por recurso + parâmetro relevante, para invalidação
  precisa.

  ```ts
  function useTransacoes(mesReferencia: string) {
    return useQuery({
      queryKey: ["transacoes", mesReferencia],
      queryFn: () => fetch(`/api/transacoes?mes=${mesReferencia}`).then((r) => r.json()),
    });
  }
  ```

- Após uma mutation bem-sucedida, invalide as `queryKey`s afetadas em vez
  de atualizar o cache manualmente, a menos que a tela exija resposta
  otimista.

  ```ts
  const mutation = useMutation({
    mutationFn: criarTransacao,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["transacoes", variables.mes_referencia] });
    },
  });
  ```

- Use `columnHelper` tipado do TanStack Table com o tipo inferido do schema
  zod da entidade (`z.infer<typeof TransacaoSchema>`), para manter as
  colunas em sincronia com o schema.
- Trate estado de erro (`isError`) e carregamento (`isLoading`) de toda
  `useQuery` explicitamente na UI — não deixe a tela em branco silenciosa.

## Anti-padrões (não faça)

- Não busque dado direto do client Supabase dentro de um `queryFn` — o
  `queryFn` sempre chama um Route Handler (`fetch("/api/...")`).
- Não duplique lógica de invalidação de cache espalhada — centralize as
  `queryKey`s usadas por uma entidade num único lugar (ex: um objeto
  `transacoesKeys` por arquivo de hooks) para evitar strings mágicas
  divergentes entre queries e invalidações.
- Não use `useEffect` + `fetch` manual para dado que já é responsabilidade
  do TanStack Query.

## Referências

- PRD: `.spec/prd.md` → Stack técnica
- Skills relacionadas: `.agents/skills/arquitetura/`
