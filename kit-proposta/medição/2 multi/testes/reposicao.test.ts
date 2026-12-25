// Relatório de reposição: período local, saídas estornadas, produtos novos, ordem, páginas e desempenho.
import assert from "node:assert/strict";
import type { DatabaseSync } from "node:sqlite";
import { test, type TestContext } from "node:test";
import { abrirBanco, emTransacao } from "../src/banco/conexao.ts";
import { ErroDeRegra } from "../src/erros.ts";
import { listarReposicao, reposicaoInteira } from "../src/regras/reposicao.ts";

/** Sexta-feira, 15/06/2026 às 10h30 no fuso local. */
const AGORA = new Date(2026, 5, 15, 10, 30, 0, 0);
const CRIADO_ANTES = new Date(2026, 0, 10, 12, 0, 0, 0);

function preparar(t: TestContext): DatabaseSync {
  const db = abrirBanco(":memory:");
  t.after(() => { if (db.isOpen) db.close(); });
  db.prepare("INSERT INTO usuarios (usuario, nome, papel, senha_hash, ativo, criado_em) VALUES ('ana', 'Ana', 'admin', 'hash', 1, '2026-01-01T12:00:00.000Z')").run();
  return db;
}

let sequenciaSku = 0;
let sequenciaChave = 0;

const semAcento = (valor: string) => valor.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

function novoProduto(db: DatabaseSync, nome: string, dados: { sku?: string; saldo?: number; ativo?: boolean; criadoEm?: Date; unidade?: string; minimo?: number } = {}): number {
  const sku = dados.sku ?? `SKU-${++sequenciaSku}`;
  const { saldo = 0, ativo = true, criadoEm = CRIADO_ANTES, unidade = "un", minimo = 0 } = dados;
  const { lastInsertRowid } = db.prepare("INSERT INTO produtos (sku, nome, busca, unidade, minimo, saldo, versao, ativo, criado_em) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)")
    .run(sku, nome, semAcento(nome) + "\n" + semAcento(sku), unidade, minimo, saldo, ativo ? 1 : 0, criadoEm.toISOString());
  return Number(lastInsertRowid);
}

function movimento(db: DatabaseSync, produtoId: number, tipo: "entrada" | "saida", quantidade: number, quando: Date, estornoDe: number | null = null): number {
  const chave = `chave-${String(++sequenciaChave).padStart(6, "0")}`;
  const { lastInsertRowid } = db.prepare("INSERT INTO movimentos (produto_id, usuario_id, tipo, quantidade, motivo, chave, estorno_de, criado_em) VALUES (?, 1, ?, ?, '', ?, ?, ?)")
    .run(produtoId, tipo, quantidade, chave, estornoDe, quando.toISOString());
  return Number(lastInsertRowid);
}

function recusa(fazer: () => unknown, campo?: string) {
  assert.throws(fazer, (erro: unknown) => {
    assert.ok(erro instanceof ErroDeRegra, String(erro));
    assert.equal(erro.codigo, "invalido", erro.message);
    assert.equal(erro.campo, campo, erro.message);
    return true;
  });
}

test("Reposição: período local de dias completos até ontem e saídas sem estorno", (t) => {
  const db = preparar(t);
  const p = novoProduto(db, "Parafuso", { sku: "PAR-1", saldo: 60 });

  // Entram nos 30 dias: primeira meia-noite e ontem às 23h59.
  movimento(db, p, "saida", 10, new Date(2026, 4, 16, 0, 0, 0, 0));
  movimento(db, p, "saida", 5, new Date(2026, 5, 14, 23, 59, 0, 0));

  // Ficam de fora dos 30 dias: um minuto antes do início e tudo de hoje (inclusive a meia-noite).
  movimento(db, p, "saida", 100, new Date(2026, 4, 15, 23, 59, 0, 0));
  movimento(db, p, "saida", 200, new Date(2026, 5, 15, 0, 0, 0, 0));
  movimento(db, p, "saida", 300, AGORA);

  // Entrada não é saída.
  movimento(db, p, "entrada", 1000, new Date(2026, 4, 20, 12, 0, 0, 0));

  // Saída estornada por um estorno de hoje (fora do período): continua fora da conta.
  const estornada = movimento(db, p, "saida", 40, new Date(2026, 4, 21, 9, 0, 0, 0));
  movimento(db, p, "entrada", 40, AGORA, estornada);

  // O estorno de uma entrada é uma saída, mas tem estorno_de e não conta.
  const entrada = movimento(db, p, "entrada", 70, new Date(2026, 4, 22, 9, 0, 0, 0));
  movimento(db, p, "saida", 70, new Date(2026, 4, 22, 10, 0, 0, 0), entrada);

  // Saída estornada dentro do próprio período também não conta.
  const estornadaDentro = movimento(db, p, "saida", 33, new Date(2026, 5, 1, 9, 0, 0, 0));
  movimento(db, p, "entrada", 33, new Date(2026, 5, 2, 9, 0, 0, 0), estornadaDentro);

  // Fronteiras dos 90 dias: 17/03 às 0h entra; 16/03 às 23h59 fica fora.
  movimento(db, p, "saida", 5, new Date(2026, 2, 17, 0, 0, 0, 0));
  movimento(db, p, "saida", 100, new Date(2026, 2, 16, 23, 59, 0, 0));

  const r30 = listarReposicao(db, {}, AGORA);
  assert.deepEqual(r30, {
    itens: [{ id: p, sku: "PAR-1", nome: "Parafuso", unidade: "un", saldo: 60, minimo: 0, saidas: 15, diasContados: 30, cobertura: 120 }],
    total: 1, pagina: 1, porPagina: 20, dias: 30, de: "2026-05-16", ate: "2026-06-14",
  });

  const r90 = listarReposicao(db, { dias: 90, pagina: 1 }, AGORA);
  assert.deepEqual(r90, {
    itens: [{ id: p, sku: "PAR-1", nome: "Parafuso", unidade: "un", saldo: 60, minimo: 0, saidas: 120, diasContados: 90, cobertura: 45 }],
    total: 1, pagina: 1, porPagina: 20, dias: 90, de: "2026-03-17", ate: "2026-06-14",
  });
});

test("Reposição: produto cadastrado no período conta só os dias completos depois do cadastro", (t) => {
  const db = preparar(t);

  // Cadastrado em 11/06 às 14h: contam 12, 13 e 14/06 (3 dias); o dia do cadastro não conta.
  const quatroDias = novoProduto(db, "Quatro dias", { sku: "Q-4", saldo: 30, criadoEm: new Date(2026, 5, 11, 14, 0, 0, 0) });
  movimento(db, quatroDias, "saida", 100, new Date(2026, 5, 11, 15, 0, 0, 0));
  movimento(db, quatroDias, "saida", 9, new Date(2026, 5, 12, 0, 0, 0, 0));
  movimento(db, quatroDias, "saida", 6, new Date(2026, 5, 14, 23, 59, 0, 0));
  movimento(db, quatroDias, "saida", 50, new Date(2026, 5, 15, 0, 0, 0, 0));

  // Cadastrado ontem: 0 dias contados; a saída de ontem fica fora.
  const ontem = novoProduto(db, "Ontem", { sku: "ONTEM", saldo: 20, criadoEm: new Date(2026, 5, 14, 8, 0, 0, 0) });
  movimento(db, ontem, "saida", 7, new Date(2026, 5, 14, 9, 0, 0, 0));

  // Cadastrado hoje: 0 dias contados.
  const hoje = novoProduto(db, "Hoje", { sku: "HOJE", saldo: 20, criadoEm: new Date(2026, 5, 15, 8, 0, 0, 0) });
  movimento(db, hoje, "saida", 3, new Date(2026, 5, 15, 8, 30, 0, 0));

  // Cadastrado na véspera do período: não é exceção, conta os 30 dias.
  const antes = novoProduto(db, "Antes", { sku: "ANTES", saldo: 20, criadoEm: new Date(2026, 4, 15, 23, 0, 0, 0) });
  movimento(db, antes, "saida", 10, new Date(2026, 4, 16, 0, 0, 0, 0));

  // Cadastrado à meia-noite do primeiro dia do período: contam 29 dias, a partir de 17/05.
  const primeiroDia = novoProduto(db, "Primeiro dia", { sku: "P-1", saldo: 29, criadoEm: new Date(2026, 4, 16, 0, 0, 0, 0) });
  movimento(db, primeiroDia, "saida", 100, new Date(2026, 4, 16, 12, 0, 0, 0));
  movimento(db, primeiroDia, "saida", 29, new Date(2026, 4, 17, 0, 0, 0, 0));

  const r = reposicaoInteira(db, {}, AGORA);
  const porId = new Map(r.itens.map((item) => [item.id, item]));
  assert.equal(r.itens.length, 5);
  assert.deepEqual(porId.get(quatroDias), { id: quatroDias, sku: "Q-4", nome: "Quatro dias", unidade: "un", saldo: 30, minimo: 0, saidas: 15, diasContados: 3, cobertura: 6 });
  assert.deepEqual(porId.get(ontem), { id: ontem, sku: "ONTEM", nome: "Ontem", unidade: "un", saldo: 20, minimo: 0, saidas: 0, diasContados: 0, cobertura: null });
  assert.deepEqual(porId.get(hoje), { id: hoje, sku: "HOJE", nome: "Hoje", unidade: "un", saldo: 20, minimo: 0, saidas: 0, diasContados: 0, cobertura: null });
  assert.deepEqual(porId.get(antes), { id: antes, sku: "ANTES", nome: "Antes", unidade: "un", saldo: 20, minimo: 0, saidas: 10, diasContados: 30, cobertura: 60 });
  assert.deepEqual(porId.get(primeiroDia), { id: primeiroDia, sku: "P-1", nome: "Primeiro dia", unidade: "un", saldo: 29, minimo: 0, saidas: 29, diasContados: 29, cobertura: 29 });
});

test("Reposição: sem saída, saldo zero, só saída estornada e produto arquivado", (t) => {
  const db = preparar(t);
  const zerado = novoProduto(db, "Zerado", { sku: "ZER", saldo: 0 });
  movimento(db, zerado, "saida", 5, new Date(2026, 5, 1, 12, 0, 0, 0));

  const semSaida = novoProduto(db, "Sem saída", { sku: "SEM", saldo: 25 });

  const soFora = novoProduto(db, "Só fora", { sku: "FORA", saldo: 25 });
  movimento(db, soFora, "saida", 8, new Date(2026, 4, 15, 23, 59, 0, 0));
  movimento(db, soFora, "saida", 8, AGORA);

  const estornado = novoProduto(db, "Estornado", { sku: "EST", saldo: 25 });
  const saida = movimento(db, estornado, "saida", 8, new Date(2026, 5, 3, 12, 0, 0, 0));
  movimento(db, estornado, "entrada", 8, new Date(2026, 5, 4, 12, 0, 0, 0), saida);

  const arquivado = novoProduto(db, "Arquivado", { sku: "ARQ", saldo: 0, ativo: false });
  movimento(db, arquivado, "saida", 999, new Date(2026, 5, 1, 12, 0, 0, 0));

  const novoHoje = novoProduto(db, "Novo hoje", { sku: "NOVO", saldo: 10, criadoEm: new Date(2026, 5, 15, 9, 0, 0, 0) });

  // 10 × 30 ÷ 7 = 42,857…: a cobertura é o piso, 42.
  const fracionado = novoProduto(db, "Fracionado", { sku: "FRAC", saldo: 10 });
  movimento(db, fracionado, "saida", 7, new Date(2026, 5, 5, 12, 0, 0, 0));

  const r = reposicaoInteira(db, {}, AGORA);
  const porId = new Map(r.itens.map((item) => [item.id, item]));
  assert.equal(r.itens.length, 6);
  assert.equal(porId.has(arquivado), false);
  assert.deepEqual(porId.get(zerado), { id: zerado, sku: "ZER", nome: "Zerado", unidade: "un", saldo: 0, minimo: 0, saidas: 5, diasContados: 30, cobertura: 0 });
  assert.deepEqual(porId.get(semSaida), { id: semSaida, sku: "SEM", nome: "Sem saída", unidade: "un", saldo: 25, minimo: 0, saidas: 0, diasContados: 30, cobertura: null });
  assert.deepEqual(porId.get(soFora), { id: soFora, sku: "FORA", nome: "Só fora", unidade: "un", saldo: 25, minimo: 0, saidas: 0, diasContados: 30, cobertura: null });
  assert.deepEqual(porId.get(estornado), { id: estornado, sku: "EST", nome: "Estornado", unidade: "un", saldo: 25, minimo: 0, saidas: 0, diasContados: 30, cobertura: null });
  assert.deepEqual(porId.get(novoHoje), { id: novoHoje, sku: "NOVO", nome: "Novo hoje", unidade: "un", saldo: 10, minimo: 0, saidas: 0, diasContados: 0, cobertura: null });
  assert.deepEqual(porId.get(fracionado), { id: fracionado, sku: "FRAC", nome: "Fracionado", unidade: "un", saldo: 10, minimo: 0, saidas: 7, diasContados: 30, cobertura: 42 });
  assert.equal(listarReposicao(db, {}, AGORA).total, 6);
});

test("Reposição: menor cobertura primeiro, nula no fim, empate por busca e depois por id", (t) => {
  const db = preparar(t);
  const quando = new Date(2026, 5, 3, 12, 0, 0, 0);
  const comSaidas = (nome: string, sku: string, saldo: number) => {
    const id = novoProduto(db, nome, { sku, saldo });
    movimento(db, id, "saida", 10, quando);
    return id;
  };

  const zinco = comSaidas("Zinco", "Z-1", 3);
  const cafe = comSaidas("Café", "CAFE", 2);
  const agua = comSaidas("Água", "AGUA", 2);
  const banana = comSaidas("Banana", "BAN", 1);
  // Os dois normalizam para a mesma busca ("cao\ncao"); o id desempata.
  const caoPrimeiro = comSaidas("Cão", "CÃO", 2);
  const caoSegundo = comSaidas("Cão", "CAO", 2);
  const abacate = novoProduto(db, "Abacate", { sku: "ABA", saldo: 5 });
  const acai = novoProduto(db, "Açaí", { sku: "ACAI", saldo: 5, criadoEm: new Date(2026, 5, 15, 8, 0, 0, 0) });
  const zincoSemSaida = novoProduto(db, "Zinco sem saída", { sku: "Z-2", saldo: 5 });
  novoProduto(db, "Aaa arquivado", { sku: "AAA", saldo: 0, ativo: false });

  const r = reposicaoInteira(db, {}, AGORA);
  assert.deepEqual(r.itens.map((item) => item.id), [banana, agua, cafe, caoPrimeiro, caoSegundo, zinco, abacate, acai, zincoSemSaida]);
  assert.deepEqual(r.itens.map((item) => item.cobertura), [3, 6, 6, 6, 6, 9, null, null, null]);
});

test("Reposição: 20 por página e página além do fim vem vazia com o total certo", (t) => {
  const db = preparar(t);
  const ids = Array.from({ length: 25 }, (_, i) => {
    const numero = String(i + 1).padStart(2, "0");
    return novoProduto(db, `Produto ${numero}`, { sku: `P-${numero}`, saldo: 10 });
  });
  novoProduto(db, "Arquivado", { sku: "ARQ", saldo: 0, ativo: false });

  const p1 = listarReposicao(db, {}, AGORA);
  assert.equal(p1.total, 25);
  assert.equal(p1.pagina, 1);
  assert.equal(p1.porPagina, 20);
  assert.equal(p1.dias, 30);
  assert.equal(p1.de, "2026-05-16");
  assert.equal(p1.ate, "2026-06-14");
  assert.deepEqual(p1.itens.map((item) => item.id), ids.slice(0, 20));

  const p2 = listarReposicao(db, { pagina: 2 }, AGORA);
  assert.equal(p2.total, 25);
  assert.equal(p2.pagina, 2);
  assert.deepEqual(p2.itens.map((item) => item.id), ids.slice(20));

  for (const pagina of [3, 4, 1_000_000]) {
    const vazia = listarReposicao(db, { pagina }, AGORA);
    assert.deepEqual(vazia.itens, []);
    assert.equal(vazia.total, 25);
    assert.equal(vazia.pagina, pagina);
    assert.equal(vazia.porPagina, 20);
  }

  assert.deepEqual(Object.keys(listarReposicao(db, {}, AGORA)).sort(), ["ate", "de", "dias", "itens", "pagina", "porPagina", "total"]);

  const inteira = reposicaoInteira(db, { dias: 90 }, AGORA);
  assert.deepEqual(Object.keys(inteira).sort(), ["ate", "de", "dias", "itens"]);
  assert.equal(inteira.dias, 90);
  assert.equal(inteira.de, "2026-03-17");
  assert.equal(inteira.ate, "2026-06-14");
  assert.deepEqual(inteira.itens.map((item) => item.id), ids);
});

test("Reposição: filtro recusa campo desconhecido ou valor inválido com o campo certo", (t) => {
  const db = preparar(t);
  novoProduto(db, "Qualquer", { saldo: 1 });
  const listar = (filtro: unknown) => listarReposicao(db, filtro as { dias?: 30 | 90; pagina?: number }, AGORA);
  const inteira = (filtro: unknown) => reposicaoInteira(db, filtro as { dias?: 30 | 90 }, AGORA);

  for (const ruim of [undefined, null, "texto", 1, [], true]) {
    recusa(() => listar(ruim));
    recusa(() => inteira(ruim));
  }
  recusa(() => listar({ extra: 1 }), "extra");
  recusa(() => listar({ busca: "x" }), "busca");
  recusa(() => listar({ dias: 30, pagina: 1, extra: 1 }), "extra");
  recusa(() => inteira({ pagina: 1 }), "pagina");
  recusa(() => inteira({ extra: 1 }), "extra");

  for (const dias of [0, 15, 29, 31, 45, 60, 89, 91, 120, -30, 30.5, "30", null, NaN, Infinity, true, {}]) {
    recusa(() => listar({ dias }), "dias");
    recusa(() => inteira({ dias }), "dias");
  }
  for (const pagina of [0, -1, 1.5, 2.5, "1", null, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, true, {}]) {
    recusa(() => listar({ pagina }), "pagina");
  }

  assert.equal(listar({}).dias, 30);
  assert.equal(listar({}).pagina, 1);
  assert.equal(listar({ dias: 30 }).dias, 30);
  assert.equal(listar({ dias: 90, pagina: 1 }).dias, 90);
  assert.equal(listar({ dias: 90, pagina: 3 }).pagina, 3);
  assert.equal(inteira({}).dias, 30);
  assert.equal(inteira({ dias: 90 }).dias, 90);
});

test("Reposição: 50 mil produtos e 200 mil movimentos sem consulta por produto", (t) => {
  const db = preparar(t);
  const PRODUTOS = 50_000;
  const MOVIMENTOS = 200_000;
  const criado = "2020-01-01T12:00:00.000Z";

  emTransacao(db, () => {
    const inserirProduto = db.prepare("INSERT INTO produtos (sku, nome, busca, unidade, minimo, saldo, versao, ativo, criado_em) VALUES (?, ?, ?, 'un', 0, ?, 1, 1, ?)");
    for (let i = 1; i <= PRODUTOS; i++) {
      const nome = `Produto ${String(i).padStart(5, "0")}`;
      const sku = `P-${String(i).padStart(5, "0")}`;
      inserirProduto.run(sku, nome, `${semAcento(nome)}\n${semAcento(sku)}`, 10 + (i % 97), criado);
    }
    const inserirMovimento = db.prepare("INSERT INTO movimentos (produto_id, usuario_id, tipo, quantidade, motivo, chave, estorno_de, criado_em) VALUES (?, 1, ?, ?, '', ?, NULL, ?)");
    for (let i = 0; i < MOVIMENTOS; i++) {
      const produtoId = (i % PRODUTOS) + 1;
      const tipo = i % 20 === 0 ? "entrada" : "saida";
      const quando = new Date(2026, 4, 16 + (i % 30), (i * 7) % 24, i % 60, i % 60).toISOString();
      inserirMovimento.run(produtoId, tipo, (i % 9) + 1, `bench-${String(i).padStart(6, "0")}`, quando);
    }
  });

  // O alvo é 100 ms com a máquina livre; aqui os testes disputam o processador. Uma consulta por produto levaria segundos.
  const tempos: number[] = [];
  let r: ReturnType<typeof listarReposicao> | undefined;
  for (let i = 0; i < 5; i++) {
    const comeco = performance.now();
    r = listarReposicao(db, { dias: 30 }, AGORA);
    tempos.push(performance.now() - comeco);
  }
  const decorrido = tempos[0] ?? Infinity;
  t.diagnostic(`tempos: ${tempos.map((t) => t.toFixed(1)).join(", ")}`);
  assert.ok(r !== undefined);
  assert.equal(r.total, PRODUTOS);
  assert.equal(r.itens.length, 20);
  assert.equal(r.dias, 30);
  assert.equal(r.de, "2026-05-16");
  assert.ok(decorrido < 1000, `levou ${decorrido.toFixed(1)} ms`);
});
