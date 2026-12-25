import { ErroDeUso } from "./erros.ts";

const dois = (n: number) => String(n).padStart(2, "0");

/** AAAA-MM-DD que existe no calendário. Sem texto, o dia de hoje no horário local. */
export function lerData(texto?: string, agora = new Date()): string {
  if (texto === undefined) return `${agora.getFullYear()}-${dois(agora.getMonth() + 1)}-${dois(agora.getDate())}`;
  if (!dataExiste(texto)) throw new ErroDeUso(`Data "${texto}" não existe. Use AAAA-MM-DD (ex.: 2026-12-24).`);
  return texto;
}

export function dataExiste(texto: string): boolean {
  if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(texto)) return false;
  const data = new Date(`${texto}T00:00:00Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().startsWith(texto);
}

export function lerMes(texto: string): string {
  if (!/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(texto)) throw new ErroDeUso(`Mês "${texto}" não existe. Use AAAA-MM (ex.: 2026-12).`);
  return texto;
}
