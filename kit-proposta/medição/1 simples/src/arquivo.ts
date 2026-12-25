import { closeSync, openSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dataExiste } from "./datas.ts";
import { ErroDeUso } from "./erros.ts";

export interface Gasto {
  id: number;
  data: string;
  centavos: number;
  categoria: string;
  descricao: string;
}

export interface Limite {
  categoria: string;
  centavos: number;
}

export interface Dados {
  versao: 1;
  proximoId: number;
  gastos: Gasto[];
  limites: Limite[];
}

export const vazio = (): Dados => ({ versao: 1, proximoId: 1, gastos: [], limites: [] });

export function abrir(caminho: string): Dados {
  let texto: string;
  try {
    texto = readFileSync(caminho, "utf8");
  } catch (erro) {
    if ((erro as NodeJS.ErrnoException).code === "ENOENT") return vazio();
    throw new ErroDeUso(`Não consegui ler ${caminho}: ${(erro as Error).message}`);
  }
  const dados = interpretar(texto);
  if (!dados) throw new ErroDeUso(`O arquivo ${caminho} está estragado ou é de outra versão. Não mexi nele: corrija ou mova o arquivo.`);
  return dados;
}

/** Lê, muda e grava sem que outro comando entre no meio: sem a trava, o segundo a gravar apagaria o primeiro. */
export function alterar<T>(caminho: string, mudar: (dados: Dados) => T, esperaMs = 5000): T {
  const trava = `${caminho}.trava`;
  travar(trava, Date.now() + esperaMs);
  try {
    const dados = abrir(caminho);
    const resultado = mudar(dados);
    gravar(caminho, dados);
    return resultado;
  } finally {
    rmSync(trava, { force: true });
  }
}

function travar(trava: string, limite: number): void {
  for (;;) {
    try {
      closeSync(openSync(trava, "wx"));
      return;
    } catch (erro) {
      const codigo = (erro as NodeJS.ErrnoException).code ?? "";
      // No Windows, uma trava que está sendo apagada responde EPERM por um instante.
      if (!["EEXIST", "EPERM"].includes(codigo)) throw new ErroDeUso(`Não consegui gravar em ${trava}: ${(erro as Error).message}`);
      if (Date.now() >= limite) {
        throw new ErroDeUso(`Outro comando está usando os dados. Se nenhum estiver rodando, apague ${trava} e tente de novo.`);
      }
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20);
    }
  }
}

/** Grava ao lado e troca de uma vez: se cair no meio, o arquivo anterior continua inteiro. */
export function gravar(caminho: string, dados: Dados): void {
  const temporario = `${caminho}.${process.pid}.tmp`;
  try {
    writeFileSync(temporario, `${JSON.stringify(dados, null, 2)}\n`);
    renameSync(temporario, caminho);
  } catch (erro) {
    rmSync(temporario, { force: true });
    throw new ErroDeUso(`Não consegui gravar ${caminho}: ${(erro as Error).message}`);
  }
}

function interpretar(texto: string): Dados | undefined {
  let bruto: unknown;
  try {
    bruto = JSON.parse(texto);
  } catch {
    return undefined;
  }
  if (typeof bruto !== "object" || bruto === null) return undefined;
  const d = { limites: [], ...bruto } as Partial<Dados>; // arquivos antigos não têm limites
  if (d.versao !== 1 || !Number.isSafeInteger(d.proximoId) || !Array.isArray(d.gastos)) return undefined;
  if (!d.gastos.every(gastoValido) || !Array.isArray(d.limites) || !d.limites.every(limiteValido)) return undefined;
  const ids = new Set(d.gastos.map((g) => g.id));
  const proximoId = d.proximoId ?? 0;
  const inconsistente = ids.size !== d.gastos.length || d.gastos.some((g) => g.id >= proximoId);
  return inconsistente ? undefined : (d as Dados);
}

function limiteValido(bruto: unknown): bruto is Limite {
  if (typeof bruto !== "object" || bruto === null) return false;
  const l = bruto as Partial<Limite>;
  return typeof l.categoria === "string" && Number.isSafeInteger(l.centavos) && (l.centavos ?? 0) > 0;
}

function gastoValido(bruto: unknown): bruto is Gasto {
  if (typeof bruto !== "object" || bruto === null) return false;
  const g = bruto as Partial<Gasto>;
  return Number.isSafeInteger(g.id) && Number.isSafeInteger(g.centavos) && (g.centavos ?? 0) > 0 &&
    typeof g.data === "string" && dataExiste(g.data) && typeof g.categoria === "string" && typeof g.descricao === "string";
}
