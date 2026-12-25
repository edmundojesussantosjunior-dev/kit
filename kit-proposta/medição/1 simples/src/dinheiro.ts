import { ErroDeUso } from "./erros.ts";

const MAXIMO = 1_000_000_000; // centavos: R$ 10 milhões por gasto

/** "1.234,56" → 123456 centavos. O ponto só vale como separador de milhar. */
export function lerValor(texto: string): number {
  const limpo = texto.trim().replace(/^R\$\s*/, "");
  if (/^\d+\.\d{1,2}$/.test(limpo)) {
    throw new ErroDeUso(`Valor "${texto}" é ambíguo: use vírgula nos centavos (ex.: ${limpo.replace(".", ",")}).`);
  }
  const partes = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/.exec(limpo);
  if (!partes) throw new ErroDeUso(`Valor "${texto}" não foi entendido. Exemplos: 12,50 ou 1.234,56.`);
  const reais = Number((partes[1] ?? "").replaceAll(".", ""));
  const centavos = reais * 100 + Number((partes[2] ?? "").padEnd(2, "0"));
  if (centavos <= 0) throw new ErroDeUso("O valor precisa ser maior que zero.");
  if (centavos > MAXIMO) throw new ErroDeUso(`O valor passa do máximo de ${formatarValor(MAXIMO)}.`);
  return centavos;
}

export function formatarValor(centavos: number): string {
  const reais = Math.floor(centavos / 100).toString().replace(/\B(?=(\d{3})+$)/g, ".");
  return `R$ ${reais},${(centavos % 100).toString().padStart(2, "0")}`;
}
