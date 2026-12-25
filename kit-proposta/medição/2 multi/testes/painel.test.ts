// Painel: contagem de movimentos em 30 dias locais completos, "Antes", estornos, estoque baixo e desempenho.
import assert from "node:assert/strict";
import type { DatabaseSync } from "node:sqlite";
import { test, type TestContext } from "node:test";
import { abrirBanco, emTransacao } from "../src/banco/conexao.ts";
import { montarPainel } from "../src/regras/painel.ts";

/** Segunda-feira, 15/06/2026 às 10h30 no fuso local. */
const AGORA = new Date(2026, 5, 15, 10, 30, 0, 0);

function preparar(t: TestContext): DatabaseSync {
  const db = abrirBanco(":memory:");
  t.after(() => { if (db.isOpen) db.close(); });
  db.prepare("INSERT INTO usuarios (usuario, nome, papel, senha_hash, ativo, criado_em) VALUES ('ana', 'Ana', 'admin', 'hash', 1, '2026-01-01T12:00:00.000Z')").run();
  return db;
}

let sequenciaSku = 0;
let sequenciaChave = 0;

const semAcento = (valor: string) => valor.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const doisDigitos = (numero: number) => String(numero).padStart(2, "0");
const rotuloDoDia = (numero: number) => {
  const dia = new Date(2026, 4, 16 + numero, 12);
  return `${dia.getFullYear()}-${doisDigitos(dia.getMonth() + 1)}-${doisDigitos(dia.getDate())}`;
};

function novoProduto(db: DatabaseSync, nome: string, dados: { sku?: string; saldo?: number; ativo?: boolean; minimo?: number } = {}): number {
  const sku = dados.sku ?? `SKU-${++sequenciaSku}`;
  const { saldo = 0, ativo = true, minimo = 0 } = dados;
  const { lastInsertRowid } = db.prepare("INSERT INTO produtos (sku, nome, busca, unidade, minimo, saldo, versao, ativo, criado_em) VALUES (?, ?, ?, 'un', ?, ?, 1, ?, ?)")
    .run(sku, nome, semAcento(nome) + "\n" + semAcento(sku), minimo, saldo, ativo ? 1 : 0, "2026-01-01T12:00:00.000Z");
  return Number(lastInsertRowid);
}

function movimento(db: DatabaseSync, produtoId: number, tipo: "entrada" | "saida", quantidade: number, quando: Date, estornoDe: number | null = null): number {
  const chave = `chave-${String(++sequenciaChave).padStart(6, "0")}`;
  const { lastInsertRowid } = db.prepare("INSERT INTO movimentos (produto_id, usuario_id, tipo, quantidade, motivo, chave, estorno_de, criado_em) VALUES (?, 1, ?, ?, '', ?, ?, ?)")
    .run(produtoId, tipo, quantidade, chave, estornoDe, quando.toISOString());
  return Number(lastInsertRowid);
}

test("Painel: período local até ontem, antes, estorno e estornado fora, arquivado conta", (t) => {
  const db = preparar(t);
  const parafuso = novoProduto(db, "Parafuso", { sku: "PAR-1", saldo: 100, minimo: 5 });
  novoProduto(db, "Baixo igual", { sku: "BAI-1", saldo: 5, minimo: 5 });
  novoProduto(db, "Baixo zerado", { sku: "BAI-2", saldo: 0, minimo: 5 });
  novoProduto(db, "Mínimo zero", { sku: "MIN-0", saldo: 0, minimo: 0 });
  novoProduto(db, "Acima", { sku: "ACI-1", saldo: 6, minimo: 5 });
  const arquivado = novoProduto(db, "Arquivado", { sku: "ARQ-1", saldo: 0, ativo: false, minimo: 5 });

  // Ontem às 23h59 entra; hoje à meia-noite não entra.
  movimento(db, parafuso, "saida", 1, new Date(2026, 5, 14, 23, 59, 0, 0));
  movimento(db, parafuso, "entrada", 1, new Date(2026, 5, 14, 12, 0, 0, 0));
  movimento(db, parafuso, "saida", 1, new Date(2026, 5, 15, 0, 0, 0, 0));
  movimento(db, parafuso, "entrada", 1, AGORA);

  // Primeiro dia do período à meia-noite entra; um minuto antes cai em "Antes".
  movimento(db, parafuso, "saida", 1, new Date(2026, 4, 16, 0, 0, 0, 0));
  movimento(db, parafuso, "entrada", 1, new Date(2026, 4, 16, 0, 0, 0, 0));
  movimento(db, parafuso, "saida", 1, new Date(2026, 4, 15, 23, 59, 0, 0));

  // Primeiro dia de "Antes" entra; o dia anterior a ele fica fora.
  movimento(db, parafuso, "entrada", 1, new Date(2026, 3, 16, 0, 0, 0, 0));
  movimento(db, parafuso, "entrada", 1, new Date(2026, 3, 15, 23, 59, 0, 0));

  // Saída estornada dentro do período e o estorno (entrada) no próprio período: nenhum conta.
  const estornadaDentro = movimento(db, parafuso, "saida", 2, new Date(2026, 5, 1, 9, 0, 0, 0));
  movimento(db, parafuso, "entrada", 2, new Date(2026, 5, 1, 10, 0, 0, 0), estornadaDentro);

  // Entrada estornada dentro do período: nem a entrada nem o estorno (saída) contam.
  const entradaEstornada = movimento(db, parafuso, "entrada", 3, new Date(2026, 5, 5, 9, 0, 0, 0));
  movimento(db, parafuso, "saida", 3, new Date(2026, 5, 5, 10, 0, 0, 0), entradaEstornada);

  // Saída do período estornada em "Antes", e saída de "Antes" estornada no período.
  const estornadaDepois = movimento(db, parafuso, "saida", 4, new Date(2026, 4, 20, 9, 0, 0, 0));
  movimento(db, parafuso, "entrada", 4, new Date(2026, 3, 20, 9, 0, 0, 0), estornadaDepois);
  const estornadaAntes = movimento(db, parafuso, "saida", 5, new Date(2026, 3, 20, 9, 0, 0, 0));
  movimento(db, parafuso, "entrada", 5, new Date(2026, 4, 20, 10, 0, 0, 0), estornadaAntes);

  // Movimento de produto arquivado conta.
  movimento(db, arquivado, "saida", 7, new Date(2026, 5, 10, 9, 0, 0, 0));

  const painel = montarPainel(db, AGORA);
  assert.deepEqual(painel, {
    dias: 30,
    de: "2026-05-16",
    ate: "2026-06-14",
    produtos: 5,
    baixos: 2,
    entradas: 2,
    saidas: 3,
    entradasAntes: 1,
    saidasAntes: 1,
    porDia: Array.from({ length: 30 }, (_, i) => ({
      dia: rotuloDoDia(i),
      saidas: i === 0 || i === 25 || i === 29 ? 1 : 0,
    })),
  });
});

test("Painel: banco vazio devolve zeros e 30 dias, inclusive na virada do ano", (t) => {
  const db = preparar(t);
  assert.deepEqual(montarPainel(db, AGORA), {
    dias: 30,
    de: "2026-05-16",
    ate: "2026-06-14",
    produtos: 0,
    baixos: 0,
    entradas: 0,
    saidas: 0,
    entradasAntes: 0,
    saidasAntes: 0,
    porDia: Array.from({ length: 30 }, (_, i) => ({ dia: rotuloDoDia(i), saidas: 0 })),
  });

  const virada = montarPainel(db, new Date(2026, 0, 15, 8, 0, 0, 0));
  assert.deepEqual([virada.de, virada.ate], ["2025-12-16", "2026-01-14"]);
  assert.equal(virada.porDia.length, 30);
  assert.deepEqual([virada.porDia[0], virada.porDia[29]], [{ dia: "2025-12-16", saidas: 0 }, { dia: "2026-01-14", saidas: 0 }]);
});

test("Painel: 50 mil produtos e 200 mil movimentos numa passada só", (t) => {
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
  let painel: ReturnType<typeof montarPainel> | undefined;
  for (let i = 0; i < 5; i++) {
    const comeco = performance.now();
    painel = montarPainel(db, AGORA);
    tempos.push(performance.now() - comeco);
  }
  const decorrido = tempos[0] ?? Infinity;
  t.diagnostic(`tempos: ${tempos.map((t) => t.toFixed(1)).join(", ")}`);
  assert.ok(painel !== undefined);
  assert.equal(painel.produtos, PRODUTOS);
  assert.equal(painel.baixos, 0);
  assert.equal(painel.de, "2026-05-16");
  assert.equal(painel.ate, "2026-06-14");
  assert.equal(painel.entradas, 10_000);
  assert.equal(painel.saidas, 190_000);
  assert.equal(painel.porDia.reduce((soma, dia) => soma + dia.saidas, 0), 190_000);
  assert.ok(decorrido < 1000, `levou ${decorrido.toFixed(1)} ms`);
});
