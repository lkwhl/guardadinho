# Guardadinho — Visão Geral de Funcionalidades

> Documento para pesquisa de mercado. Descreve o que cada funcionalidade faz e
> por que existe, sem detalhes de implementação técnica. Onde relevante, inclui
> como os cálculos financeiros funcionam, pois são o diferencial do produto.

## O problema que o produto resolve

O Guardadinho é um app pessoal de planejamento financeiro voltado a quem é
**PJ (Pessoa Jurídica) via Microempresa/Simples Nacional** e recebe renda por
nota fiscal — um perfil comum entre desenvolvedores, consultores e outros
profissionais autônomos que faturam via empresa própria. Esse público tem uma
dor específica: sabe quanto **já gastou**, mas não sabe com segurança quanto
vai **sobrar nos próximos meses**, porque sua renda líquida depende de
cálculo de impostos (INSS + Simples Nacional) que varia mês a mês conforme o
valor faturado, e suas despesas incluem uma mistura de contas fixas, contas
que variam (luz, água), dívidas parceladas e receita de fontes diferentes.

A maioria dos apps financeiros (Mobills, Organizze, GuiaBolso, etc.) é boa em
registrar o passado (um "livro-caixa"). O Guardadinho aposta no oposto:
**projetar o futuro** — quanto vai entrar, quanto vai sair, quanto vai sobrar,
mês a mês, com o mesmo rigor de quem faz planejamento financeiro pessoal
avançado, mas adaptado à realidade de quem fatura como PJ.

---

## 1. Conta e acesso

### Login, cadastro e recuperação de senha
Qualquer pessoa pode criar sua própria conta (email/senha), com confirmação
de email obrigatória antes de poder usar o app. Existe fluxo completo de
"esqueci minha senha" e troca de senha autenticado. Cada conta enxerga
**somente os próprios dados** — nada é compartilhado entre usuários, mesmo
que várias pessoas usem o mesmo app.

Por segurança, o sistema nunca revela se um email já tem cadastro ou não
(tanto no cadastro quanto na recuperação de senha) — evita que alguém
descubra quem usa o app testando emails.

---

## 2. Categorias

Cada tipo de gasto ou receita tem sua própria categoria (ex.: "Aluguel",
"Luz", "Internet", "Nota fiscal Cliente X") — não uma categoria genérica
"contas fixas". Isso é proposital: o produto existe para mostrar *onde*
exatamente o gasto está variando, e uma categoria genérica esconderia esse
sinal. Categorias podem ser criadas na hora, direto de qualquer formulário
que peça uma categoria (regra recorrente, dívida, fonte de renda), sem
precisar sair da tela para cadastrar antes.

---

## 3. Contas recorrentes (fixas e variáveis)

O usuário cadastra suas contas que se repetem todo mês: aluguel,
contabilidade, internet, luz, água, assinaturas, etc. Cada conta tem um dia
de vencimento e uma frequência.

Existem dois tipos:
- **Fixas** — valor sempre igual (ex.: aluguel R$ 2.000).
- **Variáveis** — valor muda todo mês (ex.: luz, água). Para essas, o sistema
  **não pede um valor fixo**: ele estima automaticamente o valor do próximo
  mês calculando a **média das últimas transações reais já pagas** daquela
  conta. Ou seja, quanto mais meses de histórico real o usuário registra,
  mais precisa fica a estimativa.

Contas podem ser pausadas (ex.: uma assinatura sazonal) sem perder o
histórico — não existe "excluir" de verdade, só "desativar", justamente para
não quebrar o vínculo com lançamentos já feitos.

---

## 4. Dívidas e financiamentos

Empréstimos, financiamentos ou compras já parceladas são cadastrados como
"dívida": valor da parcela, quantidade total de parcelas e dia de
vencimento. O produto **não calcula juros** — assume-se que a parcela já é
fixa e conhecida (decisão deliberada para manter o cálculo simples e
previsível).

- **Quantas parcelas já foram pagas** é sempre calculado contando os
  pagamentos confirmados, nunca um número digitado manualmente — evita
  divergência entre "o que o usuário acha que pagou" e o que realmente foi
  confirmado no app.
- **Quitação antecipada**: o usuário pode informar que quer abater um valor
  extra numa dívida ativa e escolher entre duas estratégias — manter o valor
  da parcela (reduzindo quantas parcelas ainda faltam) ou manter a
  quantidade de parcelas (reduzindo o valor de cada uma). O sistema mostra
  uma prévia do novo plano antes de confirmar. Todas as parcelas restantes
  recalculadas ficam com o mesmo valor (pode sobrar uma diferença de poucos
  centavos, que é aceita como simplificação).

---

## 5. Fontes de renda (PJ, MEI, CLT, outros)

O usuário cadastra de onde vem sua renda. O produto reconhece quatro
formatos, porque cada um se comporta de um jeito diferente na hora de virar
dinheiro líquido no bolso:

- **PJ (ME) / Nota Fiscal** — a renda "bruta" da nota fiscal sofre desconto
  de impostos (ver seção 6) até virar o valor líquido. Pode ser um valor
  fixo por mês ou variável (estimado pela média das últimas notas fiscais
  recebidas, mesmo mecanismo das contas variáveis).
- **MEI** — também pode ser fixo ou variável. Diferente da nota fiscal PJ,
  não passa por cálculo de imposto automático — o usuário informa
  diretamente o valor já líquido recebido. Quando variável, a estimativa usa
  a média do **valor líquido** histórico (não há bruto a recalcular).
- **CLT** e **Outros** (ex.: aluguel recebido, freelance avulso) — sempre
  valor fixo mensal, já líquido, informado manualmente. Fazem sentido para
  quem tem uma segunda fonte de renda estável além do PJ.

Cada fonte de renda pode ser pausada (mesmo princípio das contas
recorrentes) sem perder histórico.

---

## 6. Configuração tributária e pró-labore

Esta é a peça mais específica do produto para quem é PJ Simples Nacional. O
usuário configura, uma vez, os percentuais de imposto que incidem sobre sua
renda de nota fiscal:

- **Simples Nacional** — percentual aplicado sobre o valor total da nota
  fiscal.
- **INSS** — percentual aplicado sobre a parte do valor que é retirada como
  **pró-labore**.
- **Valor do pró-labore** — um valor fixo em reais (não um percentual da nota
  fiscal), porque na prática o pró-labore costuma ser mantido baixo e
  estável por otimização de INSS, e o restante é retirado como
  **distribuição de lucros**, que é isenta de imposto de renda. Ou seja: o
  sistema calcula automaticamente **quanto do valor recebido é pró-labore
  (tributado pelo INSS) e quanto é distribuição de lucros (isenta)**, mês a
  mês, a partir desses três números configurados.

Essas configurações são **versionadas por data de vigência** — se o usuário
mudar o percentual do Simples Nacional hoje, isso não recalcula meses
passados; só vale a partir de agora. Isso é essencial porque o Simples
Nacional muda de faixa/alíquota ao longo do ano conforme o faturamento
acumulado, e o produto precisa manter o cálculo de cada mês fiel à alíquota
que valia naquele momento.

Em meses de nota fiscal baixa, o valor de pró-labore configurado pode até
ultrapassar o valor da nota, gerando uma "distribuição de lucros negativa"
naquele mês — o sistema não bloqueia isso, apenas exibe o resultado do
cálculo.

---

## 7. Transações (lançamentos reais)

É o registro do que de fato aconteceu: uma receita recebida, uma conta paga.
O usuário pode lançar manualmente ou confirmar uma transação que o sistema já
havia projetado (ver seção 8). Ao confirmar o pagamento de uma projeção, só o
valor é editável (a data permanece a originalmente prevista) — isso mantém a
integridade do agrupamento por mês usado em todos os gráficos do dashboard.

Também é possível **editar em massa** o valor de várias transações de
receita futura de uma vez (por exemplo, se o usuário sabe que vai faturar
mais nos próximos 3 meses e quer atualizar a projeção sem editar mês a mês).

O sistema guarda, para toda conta ou renda variável, o **valor originalmente
estimado** ao lado do valor real confirmado depois — isso alimenta um
indicador de "o quanto a estimativa costuma errar" por categoria/fonte.

---

## 8. Motor de projeção financeira

É o núcleo do produto. Sob comando do usuário ("gerar projeção"), o sistema
olha todas as contas recorrentes, dívidas e fontes de renda ativas e
**cria automaticamente os lançamentos futuros** para os próximos meses (o
usuário escolhe entre 1 e 12 meses de cada vez):

- Contas fixas e parcelas de dívida entram pelo valor exato cadastrado.
- Contas e rendas variáveis entram pelo valor **estimado pela média
  histórica** (seção 3/5).
- Renda de nota fiscal entra já com o valor líquido calculado (seção 6).
- O sistema nunca duplica um lançamento já gerado para o mesmo mês/conta.
- Se uma conta ou renda variável é nova e ainda não tem nenhum histórico
  real, ela é **pulada** naquele mês (com um aviso explicando o motivo) em
  vez de travar toda a projeção — o usuário precisa confirmar ao menos um
  pagamento real dela antes que entre nas projeções futuras.

Existe também um modo de **cenário hipotético avulso**: simular "e se eu
recebesse R$ X este mês" sem precisar cadastrar uma fonte de renda
permanente — útil para testar uma proposta de projeto pontual, por exemplo.

Assim que o usuário cadastra uma conta/dívida nova (ou reativa uma pausada),
o sistema já materializa automaticamente as parcelas/lançamentos futuros
dela até o mesmo horizonte que as demais já cobrem — sem precisar rodar a
projeção de novo manualmente para esse item específico.

---

## 9. Dashboard financeiro

A tela principal do app, organizada em abas:

- **Visão geral** — saldo projetado por mês (receita líquida menos despesa),
  em gráfico, para os próximos 12 meses.
- **Projeção** — variação percentual de gastos por categoria e no total,
  comparando cada mês com a **média móvel dos 3 a 6 meses anteriores** — o
  coração do "quanto meus gastos estão mudando" que o produto promete.
  Também mostra a divergência entre o que foi estimado e o que realmente
  aconteceu, para contas/rendas variáveis.
- **Categorias & dívidas** — comparação de quanto do gasto do ano vem de
  dívidas parceladas versus contas recorrentes normais, mês a mês e total
  anual; e cards específicos de "pago este mês" vs. "projetado para o mês
  que vem" para essa comparação.

Cards adicionais sempre visíveis:
- **Saldo do próximo mês** e **receita/despesa do próximo mês** — resposta
  direta e imediata a "quanto vai sobrar mês que vem", buscada de forma
  independente do horizonte de 12 meses das abas.
- **Meta de reserva de emergência** — o usuário define um percentual-alvo de
  reserva; o dashboard mostra a projeção de quanto essa reserva cresceria
  seguindo o saldo projetado.
- **Comprometido vs. livre** — quanto do saldo do mês já está "tomado" por
  contas fixas e parcelas de dívida (compromissos certos), deixando claro
  qual fatia do saldo é realmente livre para gastar ou guardar. Despesas
  variáveis (estimativas, não compromissos certos) ficam de fora desse
  cálculo por design.

A geração da projeção (seção 8) é sempre uma ação manual e explícita do
usuário — o dashboard não materializa nada sozinho ao ser aberto, para que o
usuário tenha controle total sobre quando os dados futuros são (re)criados.

---

## 10. Gerenciamento de projeções

Uma tela dedicada para revisar e, se necessário, **excluir em lote**
lançamentos futuros já gerados que ainda não foram confirmados como pagos —
útil quando o usuário quer "limpar e regerar" a projeção depois de mudar
várias contas de uma vez, por exemplo.

---

## 11. Simulador de cenários (planejamento de longo prazo)

O módulo mais avançado do produto: permite ao usuário criar **até 10
cenários hipotéticos salvos**, cada um projetando até **10 anos** (120
meses) à frente — bem além do horizonte de 12 meses do dashboard normal, que
é pensado para o curto prazo.

Cada cenário nasce automaticamente da situação financeira real atual do
usuário (contas, dívidas e rendas já cadastradas) — o usuário não recria
tudo do zero, só adiciona as **hipóteses** que quer testar sobre essa base,
como camadas independentes:

- **Nova dívida hipotética** — "e se eu financiasse algo de R$ X em N
  parcelas a partir de tal mês?"
- **Quitar uma dívida real** — "e se essa dívida deixasse de pesar a partir
  de tal mês?" (simplificado: zera as parcelas restantes daquele mês em
  diante, sem simular o mecanismo de abatimento financeiro exato).
- **Informar uma renda real que falta** — corrige o cálculo quando uma
  fonte de renda variável ainda não tem histórico suficiente para entrar na
  conta (evita que o simulador subestime a renda real do usuário).
- **Item genérico** — qualquer receita ou despesa hipotética avulsa, única
  ou recorrente, com valor já líquido informado direto (ex.: "e se eu
  ganhasse um bônus de R$ 5.000 em março?" ou "e se eu passasse a gastar R$
  300/mês a mais com algo?").

O grande diferencial de UX aqui é o **feedback imediato**: o gráfico do
cenário se atualiza a cada alteração feita no formulário, antes mesmo de o
usuário salvar — só precisa salvar se quiser guardar aquela combinação de
hipóteses para comparar depois com outros cenários. Contas e rendas
variáveis entram no cálculo de longo prazo com sua média histórica atual
"congelada" (não tenta prever como essa média vai evoluir ao longo de 10
anos). Quando algum dado necessário está ausente (ex.: uma conta variável
sem histórico, ou um mês sem configuração tributária vigente), o simulador
avisa explicitamente em vez de simplesmente ignorar o item em silêncio.

---

## 12. Simulação de compras parceladas

Um módulo de apoio à decisão de compra, para quem **não usa cartão de
crédito**: o usuário informa uma compra (valor, e opcionalmente em quantas
partes quer fracioná-la) e o sistema simula diferentes formas de encaixar
essa compra no saldo projetado dos próximos meses — sempre assumindo que
cada parte é paga integralmente à vista, na medida em que o saldo livre
permite (não é um financiamento com parcelas fixas e juros).

O sistema recomenda o plano mais rápido dentre os que **nunca deixam o saldo
livre acumulado ficar negativo** em nenhum mês — prioriza segurança
financeira antes de velocidade. Essa simulação não é salva; existe só na
tela até o usuário rodar outra.

---

## Resumo dos diferenciais de mercado

1. **Foco em projeção, não em histórico** — a maioria dos concorrentes é um
   livro-caixa; o Guardadinho é uma ferramenta de "quanto vai sobrar".
2. **Cálculo tributário nativo para PJ Simples Nacional** — separação
   automática de pró-labore (INSS) vs. distribuição de lucros (isenta), com
   versionamento histórico dos percentuais.
3. **Estimativa inteligente de valores variáveis** — contas e rendas que
   variam mês a mês são estimadas pela média real, não exigem que o usuário
   adivinhe um valor fixo.
4. **Visão de "comprometido vs. livre"** e **meta de reserva de emergência**
   integradas ao mesmo painel da projeção.
5. **Simulador de cenários de longo prazo** com comparação de múltiplas
   hipóteses salvas e feedback em tempo real — algo incomum em apps
   financeiros pessoais focados no curto prazo.
6. **Modelo de dívida e parcelamento sem juros/cartão de crédito**, refletindo
   um perfil de usuário que não opera com crédito rotativo.
