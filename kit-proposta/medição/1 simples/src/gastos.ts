import type { Dados, Gasto } from "./arquivo.ts";
import { formatarValor } from "./dinheiro.ts";
import { ErroDeUso } from "./erros.ts";

/** Uma linha só, sem caractere de controle (que forjaria a listagem) e com os acentos numa forma única. */
export const limpar = (texto: string) => texto.normalize("NFC").replace(/[\p{Cc}\p{Zl}\p{Zp}\s]+/gu, " ").trim();

export function lerCategoria(texto: string | undefined): string {
  const categoria = limpar(texto ?? "").toLowerCase();
  if (!categoria) throw new ErroDeUso("Falta a categoria. Exemplo: adicionar 12,50 mercado");
  return categoria;
}

export function adicionar(dados: Dados, novo: Omit<Gasto, "id">): Gasto {
  const gasto = { id: dados.proximoId, ...novo };
  dados.gastos.push(gasto);
  dados.proximoId += 1;
  return gasto;
}

export function lerNumero(texto: string | undefined): number {
  const numero = /^#?([1-9]\d{0,14})$/.exec(texto ?? "")?.[1];
  if (!numero) throw new ErroDeUso(`Informe o número do gasto, como aparece em listar (ex.: 3)${texto ? `; "${texto}" não serve` : ""}.`);
  return Number(numero);
}

function achar(dados: Dados, id: number): Gasto {
  const gasto = dados.gastos.find((g) => g.id === id);
  if (!gasto) throw new ErroDeUso(`Não existe gasto #${id}.`);
  return gasto;
}

export const corrigir = (dados: Dados, id: number, mudancas: Partial<Omit<Gasto, "id">>): Gasto =>
  Object.assign(achar(dados, id), mudancas);

export function apagar(dados: Dados, id: number): Gasto {
  const gasto = achar(dados, id);
  dados.gastos = dados.gastos.filter((g) => g !== gasto);
  return gasto;
}

export const descrever = (g: Gasto) => `#${g.id}: ${formatarValor(g.centavos)} em ${g.categoria}, ${g.data}${g.descricao && ` (${g.descricao})`}.`;

export function doMes(dados: Dados, mes?: string): Gasto[] {
  return dados.gastos
    .filter((g) => mes === undefined || g.data.startsWith(mes))
    .sort((a, b) => a.data.localeCompare(b.data) || a.id - b.id);
}

export const somar = (gastos: Gasto[]) => gastos.reduce((total, g) => total + g.centavos, 0);

/** Alinha as colunas; as de número (índices em `direita`) encostam à direita. */
export function colunas(linhas: string[][], direita: number[]): string[] {
  const largura = (linhas[0] ?? []).map((_, i) => linhas.reduce((maior, l) => Math.max(maior, (l[i] ?? "").length), 0));
  return linhas.map((l) =>
    l.map((c, i) => (direita.includes(i) ? c.padStart(largura[i] ?? 0) : c.padEnd(largura[i] ?? 0))).join("  ").trimEnd());
}

export function tabela(gastos: Gasto[]): string {
  if (gastos.length === 0) return "Nenhum gasto.";
  const linhas = gastos.map((g) => [`#${g.id}`, g.data, formatarValor(g.centavos), g.categoria, g.descricao]);
  const quantos = `${gastos.length} gasto${gastos.length === 1 ? "" : "s"}`;
  return [...colunas(linhas, [2]), `Total: ${formatarValor(somar(gastos))} em ${quantos}`].join("\n");
}
