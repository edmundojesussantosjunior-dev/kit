import type { Dados } from "./arquivo.ts";
import { formatarValor } from "./dinheiro.ts";
import { ErroDeUso } from "./erros.ts";
import { colunas, doMes, somar } from "./gastos.ts";

/** Percentuais inteiros que somam 100: a sobra do arredondamento vai para as maiores frações. */
export function participacao(partes: number[]): number[] {
  const total = partes.reduce((a, b) => a + b, 0);
  const exatos = partes.map((p) => (p * 100) / total);
  const inteiros = exatos.map(Math.floor);
  const sobra = 100 - inteiros.reduce((a, b) => a + b, 0);
  exatos.map((e, i) => ({ i, fracao: e - Math.floor(e) }))
    .sort((a, b) => b.fracao - a.fracao)
    .slice(0, sobra)
    .forEach(({ i }) => { inteiros[i] = (inteiros[i] ?? 0) + 1; });
  return inteiros;
}

export function resumo(dados: Dados, mes: string): string {
  const porCategoria = new Map<string, number>();
  for (const g of doMes(dados, mes)) porCategoria.set(g.categoria, (porCategoria.get(g.categoria) ?? 0) + g.centavos);
  if (porCategoria.size === 0) return `Nenhum gasto em ${mes}.`;
  const linhas = [...porCategoria].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const partes = participacao(linhas.map(([, centavos]) => centavos));
  const texto = colunas(linhas.map(([categoria, centavos], i) => {
    const limite = limiteDe(dados, categoria);
    const passou = limite !== undefined && centavos > limite ? ", passou" : "";
    return [categoria, formatarValor(centavos), `${partes[i]}%`, limite === undefined ? "" : `limite ${formatarValor(limite)}${passou}`];
  }), [1, 2]);
  const total = linhas.reduce((soma, [, centavos]) => soma + centavos, 0);
  return [`Resumo de ${mes}`, ...texto, `Total: ${formatarValor(total)}`].join("\n");
}

const limiteDe = (dados: Dados, categoria: string) => dados.limites.find((l) => l.categoria === categoria)?.centavos;

export function mudarLimite(dados: Dados, categoria: string, centavos: number | undefined): void {
  const outros = dados.limites.filter((l) => l.categoria !== categoria);
  if (centavos === undefined && outros.length === dados.limites.length) throw new ErroDeUso(`A categoria "${categoria}" não tem limite.`);
  dados.limites = centavos === undefined ? outros : [...outros, { categoria, centavos }];
}

export function listarLimites(dados: Dados): string {
  if (dados.limites.length === 0) return "Nenhum limite. Exemplo: limite mercado 800,00";
  const linhas = dados.limites.toSorted((a, b) => a.categoria.localeCompare(b.categoria));
  return colunas(linhas.map((l) => [l.categoria, formatarValor(l.centavos)]), [1]).join("\n");
}

/** Aviso depois de lançar, com a conta do mês do gasto. Vazio quando está tudo bem ou não há limite. */
export function avisoDeLimite(dados: Dados, categoria: string, mes: string): string {
  const limite = limiteDe(dados, categoria);
  if (limite === undefined) return "";
  const gasto = somar(doMes(dados, mes).filter((g) => g.categoria === categoria));
  if (gasto > limite) return `Atenção: ${categoria} passou do limite de ${mes} em ${formatarValor(gasto - limite)}.`;
  if (gasto * 100 > limite * 80) return `Atenção: ${categoria} chegou a ${Math.floor((gasto * 100) / limite)}% do limite de ${mes}.`;
  return "";
}
