// Regras de importação: bloco de linhas, ensaio, repetição e desfazer (protocolos/backend.md).
import assert from "node:assert/strict";
import type { DatabaseSync } from "node:sqlite";
import { test, type TestContext } from "node:test";
import { abrirBanco } from "../src/banco/conexao.ts";
import { ErroDeRegra, type CodigoDeErro } from "../src/erros.ts";
import { criarImportacao, desfazerImportacao, ensaiar, importarLinhas, listarImportacoes } from "../src/regras/importacao.ts";
import { listarMovimentos, movimentar } from "../src/regras/movimentos.ts";
import { acharProduto, arquivarProduto, criarProduto, listarProdutos, mudarProduto } from "../src/regras/produtos.ts";
import type { Papel, Usuario } from "../src/tipos.ts";

function novoUsuario(db: DatabaseSync, usuario: string, papel: Papel): Usuario {
  const { lastInsertRowid } = db.prepare("INSERT INTO usuarios (usuario, nome, papel, senha_hash, ativo, criado_em) VALUES (?, ?, ?, 'hash', 1, '2026-12-24T12:00:00.000Z')")
    .run(usuario, "Nome de " + usuario, papel);
  return { id: Number(lastInsertRowid), usuario, nome: "Nome de " + usuario, papel, ativo: true, versao: 1 };
}

function preparar(t: TestContext) {
  const db = abrirBanco(":memory:");
  t.after(() => { if (db.isOpen) db.close(); });
  return { db, admin: novoUsuario(db, "ana", "admin"), bia: novoUsuario(db, "bia", "operador") };
}

const produto = (mais = {}) => ({ sku: "PAR-1", nome: "Parafuso", unidade: "un", minimo: 5, ...mais });
const linhaDe = (linha: number, mais: Record<string, unknown> = {}) => ({ linha, sku: "PAR-1", nome: "Parafuso", unidade: "un", minimo: 5, saldo: 0, ...mais });
const bloco = (...linhas: unknown[]) => ({ linhas });

let sequencia = 0;
const novaImportacao = (db: DatabaseSync, autor: Usuario, mais: Record<string, unknown> = {}) =>
  criarImportacao(db, autor, { arquivo: "planilha.xlsx", chave: "imp-" + String(++sequencia).padStart(6, "0"), ...mais }).importacao;

const TABELAS = ["usuarios", "sessoes", "tentativas", "produtos", "movimentos", "importacoes", "importacao_linhas"];
const contagens = (db: DatabaseSync) => Object.fromEntries(TABELAS.map((t) => [t, Number(db.prepare(`SELECT count(*) AS n FROM ${t}`).get()?.n)]));

function recusa(fazer: () => unknown, codigo: CodigoDeErro, mais: { campo?: string; mensagem?: RegExp } = {}) {
  assert.throws(fazer, (erro) => {
    assert.ok(erro instanceof ErroDeRegra, String(erro));
    assert.equal(erro.codigo, codigo, erro.message);
    if (mais.campo !== undefined) assert.equal(erro.campo, mais.campo);
    if (mais.mensagem !== undefined) assert.match(erro.message, mais.mensagem);
    return true;
  });
}

/** Troca um campo de cada vez por valor de outro tipo, fora do limite ou ausente; e acrescenta um campo a mais. */
function recusaEntradas(fazer: (dados: unknown) => unknown, bom: Record<string, unknown>, ruins: Record<string, unknown[]>) {
  for (const dados of [undefined, null, "texto", 1, []]) recusa(() => fazer(dados), "invalido");
  recusa(() => fazer({ ...bom, extra: 1 }), "invalido", { campo: "extra" });
  for (const [campo, valores] of Object.entries(ruins)) {
    for (const valor of [undefined, null, {}, ...valores]) recusa(() => fazer({ ...bom, [campo]: valor }), "invalido", { campo });
  }
}

const idDoSku = (db: DatabaseSync, sku: string) => listarProdutos(db, { busca: sku }).itens.find((p) => p.sku === sku)!.id;

test("Importação: linha livre grava produto, saldo vira entrada e a linha guarda a versão", (t) => {
  const { db, admin } = preparar(t);
  const { importacao } = criarImportacao(db, admin, { arquivo: " planilha.xlsx ", chave: "import-0001" });
  assert.deepEqual(importacao, {
    id: importacao.id, arquivo: "planilha.xlsx", autor: admin.nome, criadaEm: importacao.criadaEm,
    desfeitaEm: null, gravadas: 0, puladas: 0, recusadas: 0, unidades: 0,
  });

  const { resultados, importacao: depois } = importarLinhas(db, admin, importacao.id, bloco(
    linhaDe(2, { sku: " par-1 ", nome: "  Parafuso   sextavado ", saldo: 12 }),
    linhaDe(3, { sku: "POR-2", nome: "Porca", unidade: "cx", minimo: 0, saldo: 0 }),
  ));
  assert.deepEqual(resultados, [
    { linha: 2, resultado: "gravada", motivo: null },
    { linha: 3, resultado: "gravada", motivo: null },
  ]);

  const parafuso = listarProdutos(db, { busca: "PAR-1" }).itens[0]!;
  assert.deepEqual(parafuso, { id: parafuso.id, sku: "PAR-1", nome: "Parafuso sextavado", unidade: "un", minimo: 5, saldo: 12, versao: 1 });
  const movimento = listarMovimentos(db, parafuso.id).itens[0]!;
  assert.deepEqual(
    { tipo: movimento.tipo, quantidade: movimento.quantidade, motivo: movimento.motivo, autorId: movimento.autorId, estornoDe: movimento.estornoDe },
    { tipo: "entrada", quantidade: 12, motivo: "Saldo inicial da importação " + importacao.id, autorId: admin.id, estornoDe: null },
  );
  const movimentoCru = db.prepare("SELECT chave FROM movimentos WHERE id = ?").get(movimento.id);
  assert.equal(movimentoCru?.chave, `importacao:${importacao.id}:2`);

  const porca = listarProdutos(db, { busca: "POR-2" }).itens[0]!;
  assert.equal(porca.saldo, 0);
  assert.equal(listarMovimentos(db, porca.id).total, 0);

  const linhas = db.prepare("SELECT linha, resultado, motivo, produto_id AS produtoId, versao, movimento_id AS movimentoId, desfeita FROM importacao_linhas WHERE importacao_id = ? ORDER BY linha")
    .all(importacao.id).map((l) => ({ ...l }));
  assert.deepEqual(linhas, [
    { linha: 2, resultado: "gravada", motivo: null, produtoId: parafuso.id, versao: 1, movimentoId: movimento.id, desfeita: 0 },
    { linha: 3, resultado: "gravada", motivo: null, produtoId: porca.id, versao: 1, movimentoId: null, desfeita: 0 },
  ]);
  assert.deepEqual({ ...depois, criadaEm: importacao.criadaEm }, { ...importacao, gravadas: 2, puladas: 0, recusadas: 0, unidades: 12 });
});

test("Bloco: formato errado ou linha inválida recusa o bloco inteiro", (t) => {
  const { db, admin } = preparar(t);
  const importacao = novaImportacao(db, admin);
  const ruins: unknown[] = [
    { linhas: [] },
    { linhas: Array.from({ length: 101 }, (_, i) => linhaDe(i + 2, { sku: "P" + i })) },
    { linhas: [null] },
    { linhas: [["PAR-1"]] },
    { linhas: [linhaDe(2)], extra: 1 },
    { linhas: [linhaDe(2, { linha: 1 })] },
    { linhas: [linhaDe(2, { linha: 1_000_001 })] },
    { linhas: [linhaDe(2, { linha: 1.5 })] },
    { linhas: [linhaDe(2, { linha: "2" })] },
    { linhas: [{ ...linhaDe(2), linha: undefined }] },
    { linhas: [linhaDe(2), linhaDe(2, { sku: "OUTRO" })] },
  ];
  for (const dados of ruins) {
    recusa(() => ensaiar(db, admin, dados), "invalido");
    recusa(() => importarLinhas(db, admin, importacao.id, dados), "invalido");
  }
  recusa(() => ensaiar(db, admin, undefined), "invalido");
  recusa(() => importarLinhas(db, admin, importacao.id, "texto"), "invalido");
  assert.deepEqual(contagens(db), { usuarios: 2, sessoes: 0, tentativas: 0, produtos: 0, movimentos: 0, importacoes: 1, importacao_linhas: 0 });
});

test("Bloco: aceita de 1 a 100 linhas e os limites de número de linha", (t) => {
  const { db, admin } = preparar(t);
  const importacao = novaImportacao(db, admin);
  const cem = Array.from({ length: 100 }, (_, i) => linhaDe(i + 2, { sku: "C" + i }));
  const resultados = importarLinhas(db, admin, importacao.id, bloco(...cem)).resultados;
  assert.equal(resultados.length, 100);
  assert.ok(resultados.every((r) => r.resultado === "gravada" && r.motivo === null));
  assert.equal(resultados.at(-1)!.linha, 101);

  const outra = novaImportacao(db, admin);
  const limites = importarLinhas(db, admin, outra.id, bloco(linhaDe(2, { sku: "L2" }), linhaDe(1_000_000, { sku: "LMAX" }))).resultados;
  assert.deepEqual(limites, [
    { linha: 2, resultado: "gravada", motivo: null },
    { linha: 1_000_000, resultado: "gravada", motivo: null },
  ]);
  assert.equal(listarProdutos(db, { busca: "LMAX" }).total, 1);
});

test("Linha: cadastro ou saldo inválido recusa só aquela linha; erro que não é de regra sobe", (t) => {
  const { db, admin } = preparar(t);
  const importacao = novaImportacao(db, admin);
  const { resultados, importacao: depois } = importarLinhas(db, admin, importacao.id, bloco(
    linhaDe(2, { sku: "" }),
    linhaDe(3, { sku: "OK-1", saldo: -1 }),
    linhaDe(4, { sku: "OK-2", saldo: 1_000_001 }),
    linhaDe(5, { sku: "OK-3", saldo: 5, nome: "x".repeat(121) }),
    linhaDe(6, { sku: "OK-4", extra: 1 }),
    linhaDe(7, { sku: "OK-5", nome: "Bom", saldo: 1_000_000 }),
    linhaDe(8, { sku: "OK-6", saldo: 0, minimo: 1_000_000 }),
  ));
  assert.deepEqual(resultados, [
    { linha: 2, resultado: "recusada", motivo: "SKU: preencha este campo." },
    { linha: 3, resultado: "recusada", motivo: "Saldo: use um número de 0 a 1.000.000." },
    { linha: 4, resultado: "recusada", motivo: "Saldo: use um número de 0 a 1.000.000." },
    { linha: 5, resultado: "recusada", motivo: "Nome: use no máximo 120 caracteres." },
    { linha: 6, resultado: "recusada", motivo: "Há um campo que este pedido não aceita." },
    { linha: 7, resultado: "gravada", motivo: null },
    { linha: 8, resultado: "gravada", motivo: null },
  ]);
  assert.equal(listarProdutos(db, { busca: "OK-5" }).itens[0]!.saldo, 1_000_000);
  assert.equal(listarProdutos(db, { busca: "OK-6" }).itens[0]!.saldo, 0);
  assert.equal(listarProdutos(db, {}).total, 2);
  assert.deepEqual({ ...depois, criadaEm: importacao.criadaEm, desfeitaEm: null }, {
    ...importacao, gravadas: 2, puladas: 0, recusadas: 5, unidades: 1_000_000,
  });
  const recusadas = db.prepare("SELECT linha, produto_id AS produtoId, versao, movimento_id AS movimentoId, desfeita FROM importacao_linhas WHERE importacao_id = ? AND resultado = 'recusada' ORDER BY linha")
    .all(importacao.id).map((l) => ({ ...l }));
  assert.equal(recusadas.length, 5);
  assert.ok(recusadas.every((l) => l.produtoId === null && l.versao === null && l.movimentoId === null && l.desfeita === 0));

  const defeito: Record<string, unknown> = { linha: 9, nome: "Defeito", unidade: "un", minimo: 0, saldo: 0 };
  let leituras = 0;
  Object.defineProperty(defeito, "sku", { enumerable: true, get() { if (++leituras > 0) throw new Error("defeito inesperado"); return "DEF-1"; } });
  assert.throws(() => importarLinhas(db, admin, importacao.id, bloco(linhaDe(10, { sku: "ANTES" }), defeito)), (erro) => {
    assert.ok(erro instanceof Error);
    assert.ok(!(erro instanceof ErroDeRegra));
    assert.equal(erro.message, "defeito inesperado");
    return true;
  });
  assert.equal(listarProdutos(db, { busca: "ANTES" }).total, 0);
  assert.equal(db.prepare("SELECT count(*) AS n FROM importacao_linhas WHERE importacao_id = ? AND linha IN (9, 10)").get(importacao.id)?.n, 0);
});

test("SKU de produto ativo é pulado com o motivo, sem mudar o cadastro nem o saldo", (t) => {
  const { db, admin } = preparar(t);
  const ativo = criarProduto(db, produto({ sku: "PAR-1", nome: "Original", unidade: "un", minimo: 5 }));
  movimentar(db, admin, { produtoId: ativo.id, tipo: "entrada", quantidade: 7, motivo: "compra", chave: "compra-0001" });
  const importacao = novaImportacao(db, admin);
  const { resultados, importacao: depois } = importarLinhas(db, admin, importacao.id, bloco(
    linhaDe(2, { sku: "par-1", nome: "Outro nome", unidade: "cx", minimo: 99, saldo: 50 }),
  ));
  assert.deepEqual(resultados, [{ linha: 2, resultado: "pulada", motivo: "Este SKU já existe; o cadastro dele não mudou." }]);
  assert.deepEqual(acharProduto(db, ativo.id), { ...ativo, saldo: 7 });
  assert.equal(listarMovimentos(db, ativo.id).total, 1);
  assert.deepEqual({ ...depois, criadaEm: importacao.criadaEm, desfeitaEm: null }, { ...importacao, gravadas: 0, puladas: 1, recusadas: 0, unidades: 0 });
  const linha = db.prepare("SELECT resultado, motivo, produto_id AS produtoId, versao, movimento_id AS movimentoId FROM importacao_linhas WHERE importacao_id = ? AND linha = 2").get(importacao.id);
  assert.deepEqual({ ...linha }, {
    resultado: "pulada", motivo: "Este SKU já existe; o cadastro dele não mudou.", produtoId: null, versao: null, movimentoId: null,
  });
});

test("SKU arquivado sem desfazer é recusado; inclusive quando a última importação não foi desfeita", (t) => {
  const { db, admin } = preparar(t);
  const arquivado = criarProduto(db, produto({ sku: "OLD-1" }));
  arquivarProduto(db, arquivado.id);
  const importacao = novaImportacao(db, admin);
  const { resultados } = importarLinhas(db, admin, importacao.id, bloco(linhaDe(2, { sku: "old-1", nome: "Novo" })));
  assert.deepEqual(resultados, [{ linha: 2, resultado: "recusada", motivo: "Este SKU é de um produto arquivado." }]);
  recusa(() => acharProduto(db, arquivado.id), "nao-encontrado");

  const primeira = novaImportacao(db, admin);
  importarLinhas(db, admin, primeira.id, bloco(linhaDe(2, { sku: "CAI-1", saldo: 5 })));
  const produtoImportado = idDoSku(db, "CAI-1");
  movimentar(db, admin, { produtoId: produtoImportado, tipo: "saida", quantidade: 5, motivo: "zerar", chave: "zerar-00001" });
  arquivarProduto(db, produtoImportado);
  const segunda = novaImportacao(db, admin);
  const depois = importarLinhas(db, admin, segunda.id, bloco(linhaDe(2, { sku: "CAI-1", nome: "Outro", saldo: 3 }))).resultados;
  assert.deepEqual(depois, [{ linha: 2, resultado: "recusada", motivo: "Este SKU é de um produto arquivado." }]);
  recusa(() => acharProduto(db, produtoImportado), "nao-encontrado");
});

test("Arquivado por desfazer volta com o cadastro da planilha, nova versão e saldo da linha", (t) => {
  const { db, admin } = preparar(t);
  const primeira = novaImportacao(db, admin, { arquivo: "v1.xlsx" });
  importarLinhas(db, admin, primeira.id, bloco(
    linhaDe(2, { sku: "RE-1", nome: "Antigo", unidade: "un", minimo: 1, saldo: 4 }),
    linhaDe(3, { sku: "RE-2", nome: "Antigo", unidade: "un", minimo: 1, saldo: 3 }),
  ));
  const antes = idDoSku(db, "RE-1");
  const desfeito = desfazerImportacao(db, admin, primeira.id);
  assert.equal(desfeito.desfeitos, 2);
  assert.deepEqual(desfeito.mantidos, []);
  recusa(() => acharProduto(db, antes), "nao-encontrado");

  const correcao = bloco(
    linhaDe(2, { sku: "re-1", nome: "Corrigido", unidade: "cx", minimo: 9, saldo: 8 }),
    linhaDe(3, { sku: "re-2", nome: "Corrigido", unidade: "cx", minimo: 2, saldo: 0 }),
  );
  const antesDoEnsaio = contagens(db);
  const ensaio = ensaiar(db, admin, correcao);
  assert.deepEqual(contagens(db), antesDoEnsaio);
  recusa(() => acharProduto(db, antes), "nao-encontrado");

  const segunda = novaImportacao(db, admin, { arquivo: "v2.xlsx" });
  const { resultados } = importarLinhas(db, admin, segunda.id, correcao);
  assert.deepEqual(resultados, ensaio);
  assert.deepEqual(resultados, [
    { linha: 2, resultado: "gravada", motivo: null },
    { linha: 3, resultado: "gravada", motivo: null },
  ]);

  const reativado = listarProdutos(db, { busca: "RE-1" }).itens[0]!;
  assert.deepEqual(reativado, { id: antes, sku: "RE-1", nome: "Corrigido", unidade: "cx", minimo: 9, saldo: 8, versao: 2 });
  const movimentos = listarMovimentos(db, reativado.id).itens;
  assert.equal(movimentos.length, 3);
  const novaEntrada = movimentos[0]!;
  assert.equal(novaEntrada.tipo, "entrada");
  assert.equal(novaEntrada.quantidade, 8);
  assert.equal(novaEntrada.motivo, "Saldo inicial da importação " + segunda.id);
  assert.equal(novaEntrada.estornoDe, null);
  assert.equal(db.prepare("SELECT chave FROM movimentos WHERE id = ?").get(novaEntrada.id)?.chave, `importacao:${segunda.id}:2`);

  const semSaldo = listarProdutos(db, { busca: "RE-2" }).itens[0]!;
  assert.deepEqual(semSaldo, { id: semSaldo.id, sku: "RE-2", nome: "Corrigido", unidade: "cx", minimo: 2, saldo: 0, versao: 2 });
  assert.equal(listarMovimentos(db, semSaldo.id).total, 2, "a entrada antiga e o estorno do desfazer, sem entrada nova");
  const versoes = db.prepare("SELECT linha, versao FROM importacao_linhas WHERE importacao_id = ? ORDER BY linha").all(segunda.id).map((l) => ({ ...l }));
  assert.deepEqual(versoes, [{ linha: 2, versao: 2 }, { linha: 3, versao: 2 }]);
});

test("Repetir o bloco devolve o mesmo resultado e não duplica saldo nem linhas", (t) => {
  const { db, admin } = preparar(t);
  const importacao = novaImportacao(db, admin);
  const mesmoBloco = bloco(
    linhaDe(2, { sku: "R-1", saldo: 10 }),
    linhaDe(3, { sku: "R-2", saldo: 0 }),
    linhaDe(4, { sku: "", saldo: 3 }),
    linhaDe(5, { sku: "R-1", saldo: 5 }),
  );
  const primeira = importarLinhas(db, admin, importacao.id, mesmoBloco);
  assert.deepEqual(primeira.resultados, [
    { linha: 2, resultado: "gravada", motivo: null },
    { linha: 3, resultado: "gravada", motivo: null },
    { linha: 4, resultado: "recusada", motivo: "SKU: preencha este campo." },
    { linha: 5, resultado: "pulada", motivo: "Este SKU já existe; o cadastro dele não mudou." },
  ]);
  assert.deepEqual({ ...primeira.importacao, criadaEm: importacao.criadaEm, desfeitaEm: null }, {
    ...importacao, gravadas: 2, puladas: 1, recusadas: 1, unidades: 10,
  });
  const estado = contagens(db);
  const saldoR1 = listarProdutos(db, { busca: "R-1" }).itens[0]!.saldo;

  const segunda = importarLinhas(db, admin, importacao.id, mesmoBloco);
  assert.deepEqual(segunda, primeira);
  assert.deepEqual(contagens(db), estado);
  assert.equal(listarProdutos(db, { busca: "R-1" }).itens[0]!.saldo, saldoR1);
  assert.equal(saldoR1, 10);
});

test("Continuar importação: linha já registrada devolve o que está gravado, mesmo com outro conteúdo", (t) => {
  const { db, admin } = preparar(t);
  const importacao = novaImportacao(db, admin);
  const primeiro = importarLinhas(db, admin, importacao.id, bloco(linhaDe(2, { sku: "CONT-1", saldo: 5 })));
  assert.deepEqual(primeiro.resultados, [{ linha: 2, resultado: "gravada", motivo: null }]);
  const segundo = importarLinhas(db, admin, importacao.id, bloco(
    linhaDe(2, { sku: "CONT-2", nome: "Outro", saldo: 99 }),
    linhaDe(3, { sku: "CONT-2", nome: "Novo", saldo: 7 }),
  ));
  assert.deepEqual(segundo.resultados, [
    { linha: 2, resultado: "gravada", motivo: null },
    { linha: 3, resultado: "gravada", motivo: null },
  ]);
  assert.equal(listarProdutos(db, { busca: "CONT-1" }).itens[0]!.saldo, 5);
  assert.equal(listarProdutos(db, { busca: "CONT-2" }).itens[0]!.saldo, 7);
  assert.equal(listarProdutos(db, {}).total, 2);
  assert.equal(db.prepare("SELECT count(*) AS n FROM movimentos").get()?.n, 2);
});

test("Ensaio: decide igual à carga e deixa as contagens de todas as tabelas iguais", (t) => {
  const { db, admin } = preparar(t);
  criarProduto(db, produto({ sku: "AT-1" }));
  const arquivado = criarProduto(db, produto({ sku: "AR-1" }));
  arquivarProduto(db, arquivado.id);
  const entrada = bloco(
    linhaDe(2, { sku: "NOVA-1", nome: "Nova", saldo: 10 }),
    linhaDe(3, { sku: "AT-1", saldo: 1 }),
    linhaDe(4, { sku: "AR-1", saldo: 1 }),
    linhaDe(5, { sku: "NOVA-2", nome: "", saldo: 1 }),
    linhaDe(6, { sku: "NOVA-3", nome: "Sem saldo", saldo: 0 }),
  );
  const antes = contagens(db);
  const ensaio = ensaiar(db, admin, entrada);
  assert.deepEqual(contagens(db), antes);
  assert.equal(listarProdutos(db, { busca: "NOVA-1" }).total, 0);
  assert.deepEqual(ensaio, [
    { linha: 2, resultado: "gravada", motivo: null },
    { linha: 3, resultado: "pulada", motivo: "Este SKU já existe; o cadastro dele não mudou." },
    { linha: 4, resultado: "recusada", motivo: "Este SKU é de um produto arquivado." },
    { linha: 5, resultado: "recusada", motivo: "Nome: preencha este campo." },
    { linha: 6, resultado: "gravada", motivo: null },
  ]);

  const importacao = novaImportacao(db, admin);
  const carga = importarLinhas(db, admin, importacao.id, entrada);
  assert.deepEqual(carga.resultados, ensaio);
  assert.equal(listarProdutos(db, { busca: "NOVA-1" }).itens[0]!.saldo, 10);
});

test("criarImportacao: campos, chave nos limites, repetição e chave-repetida", (t) => {
  const { db, admin, bia } = preparar(t);
  const bom = { arquivo: "planilha.xlsx", chave: "imp-00001" };
  recusaEntradas((dados) => criarImportacao(db, admin, dados), bom, {
    arquivo: ["", "   ", "x".repeat(201), 1],
    chave: ["curta-7", "x".repeat(65), "com espaço 1", "estorno:1", "chave_0001", "chavé-0001", 12345678],
  });
  assert.equal(db.prepare("SELECT count(*) AS n FROM importacoes").get()?.n, 0);

  const primeiro = criarImportacao(db, admin, { arquivo: " planilha.xlsx ", chave: "imp-00001" });
  assert.equal(primeiro.repetido, false);
  assert.equal(primeiro.importacao.arquivo, "planilha.xlsx");
  assert.equal(primeiro.importacao.autor, admin.nome);
  assert.deepEqual(criarImportacao(db, admin, { arquivo: "planilha.xlsx", chave: "imp-00001" }), { importacao: primeiro.importacao, repetido: true });
  recusa(() => criarImportacao(db, admin, { arquivo: "outra.xlsx", chave: "imp-00001" }), "chave-repetida", { campo: "chave" });
  recusa(() => criarImportacao(db, bia, { arquivo: "planilha.xlsx", chave: "imp-00001" }), "chave-repetida", { campo: "chave" });
  assert.equal(db.prepare("SELECT count(*) AS n FROM importacoes").get()?.n, 1);

  assert.doesNotThrow(() => criarImportacao(db, admin, { arquivo: "x".repeat(200), chave: "x".repeat(64) }));
  assert.doesNotThrow(() => criarImportacao(db, admin, { arquivo: "y", chave: "abcd-123" }));
});

test("Desfazer importação: estorna e arquiva intocado, mantém tocados, marca desfeita e é única", (t) => {
  const { db, admin } = preparar(t);
  const importacao = novaImportacao(db, admin);
  const { resultados } = importarLinhas(db, admin, importacao.id, bloco(
    linhaDe(2, { sku: "INT-1", saldo: 10 }),
    linhaDe(3, { sku: "INT-0", saldo: 0 }),
    linhaDe(4, { sku: "EDIT-1", saldo: 5 }),
    linhaDe(5, { sku: "MOV-1", saldo: 5 }),
    linhaDe(6, { sku: "ARQ-1", saldo: 5 }),
  ));
  assert.ok(resultados.every((r) => r.resultado === "gravada"));

  const idInt1 = idDoSku(db, "INT-1");
  const idInt0 = idDoSku(db, "INT-0");
  const idEdit = idDoSku(db, "EDIT-1");
  const idMov = idDoSku(db, "MOV-1");
  const idArq = idDoSku(db, "ARQ-1");

  const editado = mudarProduto(db, idEdit, { nome: "Editado", unidade: "un", minimo: 1, versao: 1 });
  movimentar(db, admin, { produtoId: idMov, tipo: "entrada", quantidade: 2, motivo: "extra", chave: "extra-00001" });
  movimentar(db, admin, { produtoId: idArq, tipo: "saida", quantidade: 5, motivo: "zerar", chave: "zerar-00001" });
  arquivarProduto(db, idArq);

  const antes = new Date().toISOString();
  const feito = desfazerImportacao(db, admin, importacao.id);
  assert.equal(feito.desfeitos, 2);
  assert.deepEqual(feito.mantidos, ["EDIT-1", "MOV-1", "ARQ-1"]);
  assert.ok(feito.importacao.desfeitaEm !== null && feito.importacao.desfeitaEm >= antes);
  assert.deepEqual({ ...feito.importacao, criadaEm: importacao.criadaEm, desfeitaEm: null }, {
    ...importacao, gravadas: 5, puladas: 0, recusadas: 0, unidades: 25,
  });

  const cru = (id: number) => ({ ...db.prepare("SELECT ativo, saldo, versao FROM produtos WHERE id = ?").get(id) });
  assert.deepEqual(cru(idInt1), { ativo: 0, saldo: 0, versao: 1 });
  assert.deepEqual(cru(idInt0), { ativo: 0, saldo: 0, versao: 1 });
  recusa(() => acharProduto(db, idInt1), "nao-encontrado");
  recusa(() => acharProduto(db, idInt0), "nao-encontrado");
  assert.deepEqual(acharProduto(db, idEdit), editado);
  assert.equal(acharProduto(db, idMov).saldo, 7);
  assert.deepEqual(cru(idArq), { ativo: 0, saldo: 0, versao: 1 });

  const movimentos = (id: number) => db.prepare("SELECT id, tipo, quantidade, motivo, estorno_de AS estornoDe, usuario_id AS autorId FROM movimentos WHERE produto_id = ? ORDER BY id").all(id).map((l) => ({ ...l }));
  const deInt1 = movimentos(idInt1);
  assert.equal(deInt1.length, 2);
  const original = deInt1[0]!;
  assert.equal(original.tipo, "entrada");
  assert.equal(original.quantidade, 10);
  assert.equal(original.motivo, "Saldo inicial da importação " + importacao.id);
  assert.equal(original.estornoDe, null);
  assert.deepEqual(deInt1[1], { id: deInt1[1]!.id, tipo: "saida", quantidade: 10, motivo: "Estorno do movimento " + original.id, estornoDe: original.id, autorId: admin.id });
  assert.equal(movimentos(idInt0).length, 0);
  assert.equal(movimentos(idEdit).length, 1);
  assert.equal(movimentos(idMov).length, 2);
  assert.equal(movimentos(idArq).length, 2);

  const linhas = db.prepare("SELECT linha, desfeita FROM importacao_linhas WHERE importacao_id = ? ORDER BY linha").all(importacao.id).map((l) => ({ ...l }));
  assert.deepEqual(linhas, [{ linha: 2, desfeita: 1 }, { linha: 3, desfeita: 1 }, { linha: 4, desfeita: 0 }, { linha: 5, desfeita: 0 }, { linha: 6, desfeita: 0 }]);

  const marcada = db.prepare("SELECT desfeita_em FROM importacoes WHERE id = ?").get(importacao.id)?.desfeita_em;
  recusa(() => desfazerImportacao(db, admin, importacao.id), "ja-desfeita", { mensagem: /^Esta importação já foi desfeita\.$/ });
  recusa(() => importarLinhas(db, admin, importacao.id, bloco(linhaDe(10, { sku: "DEPOIS" }))), "ja-desfeita", { mensagem: /^Esta importação já foi desfeita\.$/ });
  assert.equal(db.prepare("SELECT desfeita_em FROM importacoes WHERE id = ?").get(importacao.id)?.desfeita_em, marcada);
  assert.equal(listarProdutos(db, { busca: "DEPOIS" }).total, 0);
  recusa(() => desfazerImportacao(db, admin, 999), "nao-encontrado");
  recusa(() => importarLinhas(db, admin, 999, bloco(linhaDe(2))), "nao-encontrado");
});

test("Desfazer de novo o mesmo SKU reimportado não o mantém por causa da importação já desfeita", (t) => {
  const { db, admin } = preparar(t);
  const casos: [number, number][] = [[7, 7], [7, 0], [0, 0]];
  for (const [indice, [primeiroSaldo, segundoSaldo]] of casos.entries()) {
    const sku = "VOLTA-" + indice;
    const primeira = novaImportacao(db, admin, { arquivo: "primeira-" + indice + ".xlsx" });
    importarLinhas(db, admin, primeira.id, bloco(linhaDe(2, { sku, saldo: primeiroSaldo })));
    assert.deepEqual(desfazerImportacao(db, admin, primeira.id).mantidos, []);

    const segunda = novaImportacao(db, admin, { arquivo: "segunda-" + indice + ".xlsx" });
    importarLinhas(db, admin, segunda.id, bloco(linhaDe(2, { sku, saldo: segundoSaldo })));
    const feito = desfazerImportacao(db, admin, segunda.id);
    assert.equal(feito.desfeitos, 1, `saldo ${primeiroSaldo} -> ${segundoSaldo}`);
    assert.deepEqual(feito.mantidos, [], `saldo ${primeiroSaldo} -> ${segundoSaldo}`);
  }
});

test("Desfazer importação sem linhas gravadas marca desfeita sem mexer em produto", (t) => {
  const { db, admin } = preparar(t);
  const importacao = novaImportacao(db, admin);
  importarLinhas(db, admin, importacao.id, bloco(linhaDe(2, { sku: "" })));
  const feito = desfazerImportacao(db, admin, importacao.id);
  assert.equal(feito.desfeitos, 0);
  assert.deepEqual(feito.mantidos, []);
  assert.notEqual(feito.importacao.desfeitaEm, null);
  assert.equal(feito.importacao.recusadas, 1);
});

test("Listar importações: da mais nova para a mais velha, com contagens, unidades e páginas", (t) => {
  const { db, admin } = preparar(t);
  for (let i = 1; i <= 19; i++) criarImportacao(db, admin, { arquivo: "vazio.xlsx", chave: "vazio-" + String(i).padStart(4, "0") });
  criarProduto(db, produto({ sku: "BASE-1" }));

  const loteA = criarImportacao(db, admin, { arquivo: "a.xlsx", chave: "lote-a-0001" }).importacao;
  importarLinhas(db, admin, loteA.id, bloco(
    linhaDe(2, { sku: "L-1", saldo: 5 }),
    linhaDe(3, { sku: "BASE-1", saldo: 0 }),
    linhaDe(4, { sku: "", saldo: 1 }),
  ));
  const loteB = criarImportacao(db, admin, { arquivo: "b.xlsx", chave: "lote-b-0001" }).importacao;
  importarLinhas(db, admin, loteB.id, bloco(linhaDe(2, { sku: "L-2", saldo: 7 })));
  desfazerImportacao(db, admin, loteB.id);

  const pagina1 = listarImportacoes(db);
  assert.equal(pagina1.total, 21);
  assert.equal(pagina1.pagina, 1);
  assert.equal(pagina1.porPagina, 20);
  assert.deepEqual(pagina1.itens.map((i) => i.id), Array.from({ length: 20 }, (_, k) => 21 - k));
  assert.deepEqual(listarImportacoes(db, 2).itens.map((i) => i.id), [1]);
  assert.deepEqual(listarImportacoes(db, 3), { itens: [], total: 21, pagina: 3, porPagina: 20 });

  const b = pagina1.itens[0]!;
  assert.equal(b.id, loteB.id);
  assert.equal(b.arquivo, "b.xlsx");
  assert.equal(b.autor, admin.nome);
  assert.notEqual(b.desfeitaEm, null);
  assert.deepEqual({ gravadas: b.gravadas, puladas: b.puladas, recusadas: b.recusadas, unidades: b.unidades }, { gravadas: 1, puladas: 0, recusadas: 0, unidades: 7 });

  const a = pagina1.itens[1]!;
  assert.equal(a.id, loteA.id);
  assert.equal(a.arquivo, "a.xlsx");
  assert.equal(a.desfeitaEm, null);
  assert.deepEqual({ gravadas: a.gravadas, puladas: a.puladas, recusadas: a.recusadas, unidades: a.unidades }, { gravadas: 1, puladas: 1, recusadas: 1, unidades: 5 });

  const vazio = pagina1.itens[2]!;
  assert.deepEqual({ arquivo: vazio.arquivo, gravadas: vazio.gravadas, puladas: vazio.puladas, recusadas: vazio.recusadas, unidades: vazio.unidades, desfeitaEm: vazio.desfeitaEm }, {
    arquivo: "vazio.xlsx", gravadas: 0, puladas: 0, recusadas: 0, unidades: 0, desfeitaEm: null,
  });

  for (const pagina of [0, -1, 1.5, NaN]) recusa(() => listarImportacoes(db, pagina), "invalido", { campo: "pagina" });
});
