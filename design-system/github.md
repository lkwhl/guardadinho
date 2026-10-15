repo: lkwhl/guardadinho
branch: main

## Last sync
date: 2026-10-15T16:34:27Z

### Updated in this project
- UI mobile atual recriada a partir do código (navegação, telas e modais)
- Design system v1.0: tokens claro/escuro, componentes, padrões mobile e gráficos
- tokens/globals.css pronto para substituir src/app/globals.css (Tailwind v4)
- Protótipo Android da nova experiência com três variações do Início

## Screen map
| Tela no projeto | Arquivos do repositório |
|---|---|
| Guardadinho Atual.dc.html · shell | src/app/layout.tsx, src/app/(dashboard)/layout.tsx, src/components/layout/navegacao-mobile.tsx, src/components/layout/navegacao.ts, src/app/globals.css |
| Guardadinho Atual.dc.html · Dashboard | src/app/(dashboard)/page.tsx, src/components/dashboard/resumo-meses-cards.tsx, sobra-evolucao-chart.tsx, historico-meses-table.tsx, distribuicao-categorias.tsx, despesas-categoria-pizza.tsx, paleta-categorica.ts, painel-dividas.tsx, dividas-quitacao-list.tsx |
| Guardadinho Atual.dc.html · Transações e modais | src/app/(dashboard)/transacoes/page.tsx, src/components/transacoes/transacoes-table.tsx, confirmar-pagamento-dialog.tsx, gerar-projecao-dialog.tsx, src/components/ui/dialog.tsx, lista-cards.tsx, month-input.tsx, currency-input.tsx |
| Guardadinho Atual.dc.html · Dívidas, Regras, Fontes | src/app/(dashboard)/dividas/page.tsx, regras/page.tsx, fontes-renda/page.tsx, src/components/dividas/dividas-table.tsx, regras/regras-table.tsx, fontes-renda/fontes-renda-table.tsx, src/components/ui/switch.tsx |
| Guardadinho Atual.dc.html · Casa, Investimentos | src/app/(dashboard)/casa/page.tsx, src/components/casa/*, src/app/(dashboard)/investimentos/page.tsx, src/components/investimentos/investimentos-cards.tsx, ciclos-verba.tsx, movimentacoes-list.tsx |
| Guardadinho Design System.dc.html · tokens/globals.css | src/app/globals.css, src/app/layout.tsx, src/components/ui/button.tsx, input.tsx, select.tsx, sheet.tsx, public/guardadinho-*.svg |
| GuardadinhoApp.dc.html · Guardadinho Nova Experiência.dc.html | src/lib/queries/dashboard.ts, src/lib/utils.ts (cálculo de quitação antecipada), visao-geral-produto.md |
