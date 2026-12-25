import { lerCsv } from "./csv.js";
import { erroDoNumero, lerNumero } from "./numero.js";
import type { LinhaDeImportacao } from "./api.js";

/** O arquivo inteiro não serve; a mensagem diz o que corrigir e vai para a tela como está. */
export class ErroDePlanilha extends Error {}

export interface Planilha {
  /** Linhas com algum conteúdo, sem o cabeçalho: `linhas` mais `recusadas`. */
  lidas: number;
  linhas: LinhaDeImportacao[];
  recusadas: { linha: number; motivo: string }[];
  /** Soma dos saldos de `linhas`. */
  unidades: number;
  /** Títulos de coluna que a importação não usa. */
  ignoradas: string[];
  /** O arquivo como veio, para devolver as recusadas: a posição 0 é o cabeçalho. */
  original: string[][];
}

function normalizarTitulo(titulo: string): string {
  return titulo.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

// Espelha `texto` e `codigo` de src/regras/validar.ts; planilha.test.ts compara os dois.
const semInvisivel = (valor: string) => valor.replace(/[\p{Cf}\p{Default_Ignorable_Code_Point}]/gu, "");
function limparTexto(valor: string): string {
  const limpo = valor.toWellFormed().replace(/(?![\u200C\u200D])\p{Cf}/gu, "").normalize("NFC").replace(/[\p{Cc}\p{Zl}\p{Zp}\s]+/gu, " ").trim();
  return semInvisivel(limpo).trim() === "" ? "" : limpo;
}
const limparCodigo = (valor: string) => limparTexto(semInvisivel(valor));

const COLUNAS = [
  { chave: "sku", titulo: "SKU" },
  { chave: "nome", titulo: "Nome" },
  { chave: "unidade", titulo: "Unidade" },
  { chave: "minimo", titulo: "Mínimo" },
  { chave: "saldo", titulo: "Saldo" },
] as const;

export function decodificar(bytes: Uint8Array): string {
  let texto: string;
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    texto = new TextDecoder("utf-16le").decode(bytes);
  } else if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    texto = new TextDecoder("utf-16be").decode(bytes);
  } else {
    try {
      texto = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
      texto = new TextDecoder("windows-1252").decode(bytes);
    }
  }
  return texto.startsWith("\uFEFF") ? texto.slice(1) : texto;
}

export function lerPlanilha(texto: string): Planilha {
  let linhasCsv: string[][];
  try {
    linhasCsv = lerCsv(texto);
  } catch (erro) {
    throw new ErroDePlanilha((erro as Error).message);
  }

  if (linhasCsv.length === 0) {
    throw new ErroDePlanilha("O arquivo está vazio.");
  }

  const cabecalho = linhasCsv[0] ?? [];
  const indices = new Map<string, number>();
  const repetidas: string[] = [];
  const ignoradas: string[] = [];
  for (let i = 0; i < cabecalho.length; i++) {
    const titulo = cabecalho[i] ?? "";
    const chave = normalizarTitulo(titulo);
    if (chave === "") continue;
    const coluna = COLUNAS.find((c) => c.chave === chave);
    if (coluna === undefined) {
      ignoradas.push(titulo);
    } else if (indices.has(chave)) {
      repetidas.push(coluna.titulo);
    } else {
      indices.set(chave, i);
    }
  }

  const faltando = COLUNAS.filter((coluna) => !indices.has(coluna.chave)).map((coluna) => coluna.titulo);
  if (faltando.length > 0) {
    throw new ErroDePlanilha(`Coluna faltando: ${faltando.join(", ")}. Inclua na primeira linha da planilha.`);
  }
  if (repetidas.length > 0) {
    throw new ErroDePlanilha(`Coluna repetida: ${repetidas.join(", ")}. Deixe só uma de cada.`);
  }

  const indice = (chave: string) => indices.get(chave) ?? 0;
  const skuIdx = indice("sku");
  const nomeIdx = indice("nome");
  const unidadeIdx = indice("unidade");
  const minimoIdx = indice("minimo");
  const saldoIdx = indice("saldo");

  const linhas: LinhaDeImportacao[] = [];
  const recusadas: { linha: number; motivo: string }[] = [];
  const skusAceitos = new Map<string, number>();
  let unidades = 0;

  const dados = linhasCsv.slice(1);

  for (let r = 0; r < dados.length; r++) {
    const row = dados[r] ?? [];
    const linhaNumero = r + 2;
    const todosVazios = row.every((c) => (c ?? "").trim() === "");
    if (todosVazios) continue;

    const skuRaw = row[skuIdx] ?? "";
    const nomeRaw = row[nomeIdx] ?? "";
    const unidadeRaw = row[unidadeIdx] ?? "";
    const minimoRaw = row[minimoIdx] ?? "";
    const saldoRaw = row[saldoIdx] ?? "";

    // De novo depois da maiúscula, como lerCadastro: ela pode separar letra e acento.
    const sku = limparTexto(limparCodigo(skuRaw).toUpperCase());
    const nome = limparTexto(nomeRaw);
    const unidade = limparCodigo(unidadeRaw);

    if (sku === "") {
      recusadas.push({ linha: linhaNumero, motivo: "SKU: está vazio." });
      continue;
    }
    if (nome === "") {
      recusadas.push({ linha: linhaNumero, motivo: "Nome: está vazio." });
      continue;
    }
    if (unidade === "") {
      recusadas.push({ linha: linhaNumero, motivo: "Unidade: está vazia." });
      continue;
    }

    if (sku.length > 30) {
      recusadas.push({ linha: linhaNumero, motivo: "SKU: use no máximo 30 caracteres." });
      continue;
    }
    if (nome.length > 120) {
      recusadas.push({ linha: linhaNumero, motivo: "Nome: use no máximo 120 caracteres." });
      continue;
    }
    if (unidade.length > 10) {
      recusadas.push({ linha: linhaNumero, motivo: "Unidade: use no máximo 10 caracteres." });
      continue;
    }

    let minimo = 0;
    if (minimoRaw.trim() !== "") {
      const erro = erroDoNumero(minimoRaw, 0, 1_000_000);
      if (erro !== "") {
        recusadas.push({ linha: linhaNumero, motivo: `Mínimo: ${erro}` });
        continue;
      }
      minimo = lerNumero(minimoRaw);
    }

    if (saldoRaw.trim() === "") {
      recusadas.push({ linha: linhaNumero, motivo: "Saldo: está vazio. Escreva 0 se não há nada." });
      continue;
    }
    const erroSaldo = erroDoNumero(saldoRaw, 0, 1_000_000);
    if (erroSaldo !== "") {
      recusadas.push({ linha: linhaNumero, motivo: `Saldo: ${erroSaldo}` });
      continue;
    }
    const saldo = lerNumero(saldoRaw);

    const chaveSku = sku.toLowerCase();
    const anterior = skusAceitos.get(chaveSku);
    if (anterior !== undefined) {
      recusadas.push({ linha: linhaNumero, motivo: `SKU repetido: já está na linha ${anterior}.` });
      continue;
    }

    skusAceitos.set(chaveSku, linhaNumero);
    linhas.push({ linha: linhaNumero, sku, nome, unidade, minimo, saldo });
    unidades += saldo;
  }

  if (linhas.length === 0 && recusadas.length === 0) {
    throw new ErroDePlanilha("Sem linhas de dados.");
  }

  return {
    lidas: linhas.length + recusadas.length,
    linhas,
    recusadas,
    unidades,
    ignoradas,
    original: linhasCsv,
  };
}

