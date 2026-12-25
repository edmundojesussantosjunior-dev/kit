import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { preparar } from "./apoio.ts";

const { local, gastos } = preparar();

test("adiciona e lista por data, com total", () => {
  assert.equal(gastos("adicionar", "12,50", "Mercado", "pão e leite", "--data", "2026-12-24").codigo, 0);
  assert.equal(gastos("adicionar", "7,00", "transporte", "--data", "2026-12-02").codigo, 0);
  const { codigo, saida } = gastos("listar");
  assert.equal(codigo, 0);
  assert.ok(saida.indexOf("2026-12-02") < saida.indexOf("2026-12-24"), saida);
  assert.match(saida, /mercado\s+pão e leite/);
  assert.match(saida, /Total: R\$ 19,50 em 2 gastos/);
});

test("lista só o mês pedido", () => {
  gastos("adicionar", "10,00", "casa", "--data", "2026-11-30");
  gastos("adicionar", "20,00", "casa", "--data", "2026-12-01");
  const { saida } = gastos("listar", "--mes", "2026-12");
  assert.doesNotMatch(saida, /2026-11-30/);
  assert.match(saida, /Total: R\$ 20,00 em 1 gasto\b/);
  assert.match(gastos("listar", "--mes", "2025-01").saida, /Nenhum gasto/);
});

test("entrada ruim: explica, sai com 1 e não grava", () => {
  const casos: [string[], RegExp][] = [
    [["adicionar", "12.50", "casa"], /vírgula/],
    [["adicionar", "-5", "casa"], /valor/i],
    [["adicionar", "5,00"], /categoria/i],
    [["adicionar", "5,00", "  "], /categoria/i],
    [["adicionar", "5,00", "casa", "--data", "2026-02-30"], /data/i],
    [["adicionar", "5,00", "casa", "pão", "leite"], /aspas/i],
    [["adicionar", "5,00", "casa", "--dia", "3"], /--dia/],
    [["voar"], /voar/],
  ];
  for (const [args, esperado] of casos) {
    const r = gastos(...args);
    assert.equal(r.codigo, 1, args.join(" "));
    assert.match(r.erro, esperado, args.join(" "));
    assert.doesNotMatch(r.erro, /\n\s+at |Error:/, args.join(" "));
  }
  assert.equal(existsSync(local.arquivo), false);
});

test("sem comando, mostra a ajuda", () => {
  const { codigo, saida } = gastos();
  assert.equal(codigo, 0);
  assert.match(saida, /adicionar/);
});
test("descrição pode começar com sinal de menos; só número negativo é recusado", () => {
  assert.equal(gastos("adicionar", "5,00", "casa", "-5 de desconto", "--data=2026-12-01").codigo, 0);
  assert.match(gastos("listar").saida, /2026-12-01.*-5 de desconto/);
  assert.match(gastos("adicionar", "5,00", "casa", "--data", "2026-12-01", "--data", "2026-12-02").erro, /repetida/);
  assert.match(gastos("adicionar", "5,00", "casa", "--data").erro, /Falta/);
  assert.match(gastos("adicionar", "-5,00", "casa").erro, /negativo/);
});

test("quebra de linha e código de terminal no texto não forjam a listagem", () => {
  gastos("adicionar", "5,00", "ca\nsa", "linha1\nTotal: R$ 0,00 \u001b[31mvermelho");
  const { saida } = gastos("listar");
  assert.equal(saida.trimEnd().split("\n").length, 2, saida);
  assert.equal(saida.includes("\u001b"), false);
});

test("a mesma categoria com acento composto ou separado é uma só", () => {
  gastos("adicionar", "1,00", "pa\u0303o");
  gastos("adicionar", "1,00", "P\u00e3o");
  const categorias = gastos("listar").saida.split("\n").slice(0, 2).map((l) => l.split(/\s{2,}/).at(-1));
  assert.deepEqual(categorias, ["p\u00e3o", "p\u00e3o"]);
});
