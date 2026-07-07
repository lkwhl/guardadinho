/**
 * Fórmula de renda líquida PJ (RF05 da spec 004): pró-labore é retirado
 * do valor bruto da nota fiscal (sujeito a INSS); o restante, depois de
 * também descontar o Simples Nacional sobre o bruto, é distribuição de
 * lucros (isenta). Função pura — sem I/O — reusada na materialização da
 * projeção, no detalhamento exibido e na confirmação de pagamento.
 *
 * Não há tratamento especial quando `valorProlabore` supera `valorBruto`
 * (nota fiscal baixa): a distribuição de lucros fica negativa e o
 * `valor_liquido` reflete isso — expor o número real é mais seguro do que
 * mascarar um cenário que o usuário precisa perceber (spec 005).
 */

export interface PjTaxConfigVigente {
  inss_percentual: number;
  simples_percentual: number;
  valor_prolabore: number;
}

export interface ReceitaLiquidaResultado {
  inss: number;
  simples: number;
  prolabore_liquido: number;
  distribuicao_lucros: number;
  valor_liquido: number;
}

export function calcularReceitaLiquida(
  valorBruto: number,
  config: PjTaxConfigVigente
): ReceitaLiquidaResultado {
  const inss = config.valor_prolabore * config.inss_percentual;
  const simples = valorBruto * config.simples_percentual;
  const prolaboreLiquido = config.valor_prolabore - inss;
  const distribuicaoLucros = valorBruto - config.valor_prolabore - inss - simples;

  return {
    inss,
    simples,
    prolabore_liquido: prolaboreLiquido,
    distribuicao_lucros: distribuicaoLucros,
    valor_liquido: prolaboreLiquido + distribuicaoLucros,
  };
}
