import type { DatabaseSync } from "node:sqlite";
import { emTransacao } from "../banco/conexao.ts";
import { ErroDeRegra } from "../erros.ts";
import type { Pagina, Produto } from "../tipos.ts";
import { codigo, comMilhar, inteiro, objeto, opcao, semInvisivel, texto } from "./validar.ts";

const POR_PAGINA = 20;
const COLUNAS = "SELECT id, sku, nome, unidade, minimo, saldo, versao FROM produtos";
/** Cada ordem tem o seu índice; o `id` desempata e mantém a página estável. */
const ORDENS = {
  nome: { asc: " ORDER BY busca, id", desc: " ORDER BY busca DESC, id DESC", indice: "produtos_por_nome" },
  sku: { asc: " ORDER BY sku COLLATE NOCASE, id", desc: " ORDER BY sku COLLATE NOCASE DESC, id DESC", indice: "produtos_por_sku" },
  saldo: { asc: " ORDER BY saldo, id", desc: " ORDER BY saldo DESC, id DESC", indice: "produtos_por_saldo" },
} as const;
export type Ordem = keyof typeof ORDENS;
export type Sentido = "asc" | "desc";
const SITUACOES = {
  todos: " WHERE ativo = 1",
  baixo: " WHERE ativo = 1 AND minimo > 0 AND saldo <= minimo",
};

const semAcento = (valor: string) => semInvisivel(valor).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
/**
 * O nome vem primeiro porque este texto também ordena a lista. A quebra de linha não existe em SKU, nome nem busca:
 * separa os dois sem deixar a busca casar com a emenda, e ordena "Água" antes de "Água mineral".
 */
const textoDeBusca = (sku: string, nome: string) => semAcento(nome) + "\n" + semAcento(sku);

export function listarProdutos(db: DatabaseSync, filtro: { busca?: string; situacao?: "todos" | "baixo"; ordem?: Ordem; sentido?: Sentido; pagina?: number }): Pagina<Produto> {
  const campos = objeto(filtro, ["busca", "situacao", "ordem", "sentido", "pagina"]);
  const busca = campos.busca === undefined ? "" : semAcento(texto(campos, "busca", "Busca", 0, 120));
  const situacao = campos.situacao === undefined ? "todos" : opcao(campos, "situacao", "Situação", ["todos", "baixo"]);
  const ordem = campos.ordem === undefined ? "nome" : opcao(campos, "ordem", "Ordem", ["nome", "sku", "saldo"]);
  const sentido = campos.sentido === undefined ? "asc" : opcao(campos, "sentido", "Sentido", ["asc", "desc"]);
  const onde = SITUACOES[situacao] + (busca === "" ? "" : " AND instr(busca, ?) > 0");
  return paginar(db, "SELECT count(*) AS total FROM produtos" + onde, COLUNAS + ` INDEXED BY ${ORDENS[ordem].indice}` + onde + ORDENS[ordem][sentido] + " LIMIT ? OFFSET ?", busca === "" ? [] : [busca], campos.pagina, (linha) => linha as unknown as Produto);
}

/** Roda a contagem e, se a página existir, a consulta da lista, que termina em `LIMIT ? OFFSET ?`. */
export function paginar<T>(db: DatabaseSync, contagem: string, lista: string, valores: (string | number)[], pedida: unknown, ler: (linha: Record<string, unknown>) => T): Pagina<T> {
  const pagina = pedida === undefined ? 1 : inteiro({ pagina: pedida }, "pagina", "Página", 1, Number.MAX_SAFE_INTEGER);
  const total = Number(db.prepare(contagem).get(...valores)?.total);
  const inicio = (pagina - 1) * POR_PAGINA;
  // Sem consultar além do fim: um OFFSET enorme é erro no SQLite, não lista vazia.
  const linhas = inicio < total ? db.prepare(lista).all(...valores, POR_PAGINA, inicio) : [];
  return { itens: linhas.map((linha) => ler({ ...linha })), total, pagina, porPagina: POR_PAGINA };
}

/** Produto arquivado conta como não encontrado. */
export function acharProduto(db: DatabaseSync, id: number): Produto {
  const linha = db.prepare(COLUNAS + " WHERE id = ? AND ativo = 1").get(id);
  if (linha === undefined) throw new ErroDeRegra("nao-encontrado", "Produto não encontrado.");
  return { ...linha } as unknown as Produto;
}

export type Cadastro = { sku: string; nome: string; unidade: string; minimo: number };

export function lerCadastro(dados: unknown): Cadastro {
  const campos = objeto(dados, ["sku", "nome", "unidade", "minimo"]);
  // Duas vezes porque a maiúscula pode ser mais longa que a minúscula ("ß" vira "SS").
  const sku = texto({ sku: codigo(campos, "sku", "SKU", 1, 30).toUpperCase() }, "sku", "SKU", 1, 30);
  return { sku, ...cadastro(campos) };
}

export function criarProduto(db: DatabaseSync, dados: unknown): Produto {
  const novo = lerCadastro(dados);
  return emTransacao(db, () => {
    if (db.prepare("SELECT 1 FROM produtos WHERE sku = ?").get(novo.sku) !== undefined) {
      throw new ErroDeRegra("sku-repetido", `O SKU ${novo.sku} já está em uso, talvez por um produto arquivado.`, "sku");
    }
    return inserirProduto(db, novo);
  });
}

/** Quem chama já abriu a transação e já viu que o SKU está livre. */
export function inserirProduto(db: DatabaseSync, { sku, nome, unidade, minimo }: Cadastro): Produto {
  const { lastInsertRowid } = db.prepare("INSERT INTO produtos (sku, nome, busca, unidade, minimo, saldo, versao, ativo, criado_em) VALUES (?, ?, ?, ?, ?, 0, 1, 1, ?)")
    .run(sku, nome, textoDeBusca(sku, nome), unidade, minimo, new Date().toISOString());
  return acharProduto(db, Number(lastInsertRowid));
}

/** Volta um produto arquivado, com o cadastro novo. Só a importação usa; quem chama já abriu a transação e já viu que pode. */
export function reativarProduto(db: DatabaseSync, id: number, { sku, nome, unidade, minimo }: Cadastro): Produto {
  db.prepare("UPDATE produtos SET nome = ?, busca = ?, unidade = ?, minimo = ?, ativo = 1, versao = versao + 1 WHERE id = ?")
    .run(nome, textoDeBusca(sku, nome), unidade, minimo, id);
  return acharProduto(db, id);
}

export function mudarProduto(db: DatabaseSync, id: number, dados: unknown): Produto {
  const campos = objeto(dados, ["nome", "unidade", "minimo", "versao"]);
  const { nome, unidade, minimo } = cadastro(campos);
  const versao = inteiro(campos, "versao", "Versão", 1, Number.MAX_SAFE_INTEGER);
  return emTransacao(db, () => {
    const atual = acharProduto(db, id);
    if (atual.versao !== versao) throw new ErroDeRegra("versao-antiga", "Este produto foi alterado por outra pessoa.");
    db.prepare("UPDATE produtos SET nome = ?, busca = ?, unidade = ?, minimo = ?, versao = versao + 1 WHERE id = ?")
      .run(nome, textoDeBusca(atual.sku, nome), unidade, minimo, id);
    return acharProduto(db, id);
  });
}

export function arquivarProduto(db: DatabaseSync, id: number): void {
  emTransacao(db, () => arquivarNaTransacao(db, id));
}

/** Quem chama já abriu a transação. */
export function arquivarNaTransacao(db: DatabaseSync, id: number): void {
  const { saldo } = acharProduto(db, id);
  if (saldo !== 0) throw new ErroDeRegra("tem-saldo", `Só dá para arquivar produto com saldo 0; este tem ${comMilhar(saldo)}.`);
  db.prepare("UPDATE produtos SET ativo = 0 WHERE id = ?").run(id);
}

function cadastro(campos: Record<string, unknown>) {
  return {
    nome: texto(campos, "nome", "Nome", 1, 120),
    unidade: codigo(campos, "unidade", "Unidade", 1, 10),
    minimo: inteiro(campos, "minimo", "Estoque mínimo", 0, 1_000_000),
  };
}
