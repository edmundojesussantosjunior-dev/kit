import { writeFileSync } from "node:fs";
import type { Gasto } from "./arquivo.ts";
import { ErroDeUso } from "./erros.ts";

/** CSV para planilha em português: BOM para os acentos, ";" entre campos e "," nos centavos. */
export function paraCsv(gastos: Gasto[]): string {
  const linhas = gastos.map((g) =>
    [g.id, g.data, texto(g.categoria), texto(g.descricao), (g.centavos / 100).toFixed(2).replace(".", ",")].join(";"));
  return `\uFEFF${["numero;data;categoria;descricao;valor", ...linhas].join("\r\n")}\r\n`;
}

/** O apóstrofo impede a planilha de executar como fórmula um texto que começa com = + - @. */
function texto(valor: string): string {
  const seguro = /^[=+\-@]/.test(valor) ? `'${valor}` : valor;
  return /[";]/.test(seguro) ? `"${seguro.replaceAll('"', '""')}"` : seguro;
}

export function gravarNovo(caminho: string, conteudo: string): void {
  try {
    writeFileSync(caminho, conteudo, { flag: "wx" });
  } catch (erro) {
    const { code, message } = erro as NodeJS.ErrnoException;
    throw new ErroDeUso(code === "EEXIST" ? `O arquivo ${caminho} já existe. Escolha outro nome.` : `Não consegui gravar ${caminho}: ${message}`);
  }
}
