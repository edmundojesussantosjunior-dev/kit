// Número inteiro em português: "1.000" é mil (FR11). Quem mostra e quem lê ficam juntos para não discordarem.

export const formatarNumero = (numero: number) => numero.toLocaleString("pt-BR");

/** `NaN` quando não é inteiro com o ponto só separando milhar. "0.500" fica de fora: parece meio, não quinhentos. */
export function lerNumero(digitado: string): number {
  const limpo = digitado.trim();
  return /^(\d+|[1-9]\d{0,2}(\.\d{3})+)$/.test(limpo) ? Number(limpo.replaceAll(".", "")) : NaN;
}

/** O que dizer junto do campo, ou "" quando o número serve. */
export function erroDoNumero(digitado: string, min: number, max: number): string {
  const numero = lerNumero(digitado);
  if (Number.isNaN(numero)) return "Escreva um número inteiro, como 1000 ou 1.000.";
  return numero < min || numero > max ? `Use um número de ${formatarNumero(min)} a ${formatarNumero(max)}.` : "";
}
