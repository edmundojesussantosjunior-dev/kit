import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { test } from "node:test";
import { preparar } from "./apoio.ts";
import { participacao } from "../src/resumo.ts";

const { local, gastos } = preparar();
const lancar = (valor: string, categoria: string, data = "2026-12-10") =>
  gastos("adicionar", valor, categoria, "--data", data);

test("participação sempre soma 100", () => {
  for (const partes of [[1, 1, 1], [1, 1, 1, 1, 1, 1, 1], [1, 999_999], [5], [333, 333, 334]]) {
    assert.equal(participacao(partes).reduce((a, b) => a + b, 0), 100, String(partes));
  }
  assert.deepEqual(participacao([]), []);
});

test("resumo do mês: maior primeiro, total igual ao da listagem", () => {
  lancar("10,00", "casa"); lancar("25,00", "mercado"); lancar("5,00", "mercado"); lancar("99,00", "casa", "2026-11-30");
  const { saida } = gastos("resumo", "--mes", "2026-12");
  assert.ok(saida.indexOf("mercado") < saida.indexOf("casa"), saida);
  assert.match(saida, /mercado\s+R\$ 30,00\s+75%/);
  assert.match(saida, /Total: R\$ 40,00/);
  assert.match(gastos("listar", "--mes", "2026-12").saida, /Total: R\$ 40,00/);
  assert.match(gastos("resumo", "--mes", "2025-01").saida, /Nenhum gasto em 2025-01/);
});

test("limite avisa acima de 80% e quando estoura, e nunca impede", () => {
  assert.equal(gastos("limite", "Mercado", "100,00").codigo, 0);
  assert.doesNotMatch(lancar("80,00", "mercado").saida, /limite/i);
  assert.match(lancar("0,01", "mercado").saida, /80% do limite/);
  assert.match(lancar("19,99", "mercado").saida, /100% do limite/);
  const estouro = lancar("0,01", "mercado");
  assert.equal(estouro.codigo, 0);
  assert.match(estouro.saida, /passou do limite.*R\$ 0,01/i);
  assert.match(gastos("resumo", "--mes", "2026-12").saida, /mercado.*limite R\$ 100,00.*passou/i);
  assert.doesNotMatch(lancar("1,00", "mercado", "2027-01-05").saida, /limite/i);
});

test("limite: mostra, troca, tira e recusa valor ruim", () => {
  gastos("limite", "casa", "50,00"); gastos("limite", "casa", "70,00");
  assert.match(gastos("limite").saida, /casa\s+R\$ 70,00/);
  assert.equal(gastos("limite", "casa", "nenhum").codigo, 0);
  assert.match(gastos("limite").saida, /Nenhum limite/);
  assert.match(gastos("limite", "casa", "nenhum").erro, /não tem limite/);
  assert.equal(gastos("limite", "casa", "0").codigo, 1);
  assert.equal(gastos("limite", "casa").codigo, 1);
});

test("nome de categoria não se confunde com a linguagem", () => {
  for (const nome of ["__proto__", "constructor", "toString"]) {
    assert.equal(gastos("limite", nome, "1,00").codigo, 0);
    assert.match(lancar("2,00", nome).saida, /passou do limite/i, nome);
  }
  assert.match(gastos("resumo", "--mes", "2026-12").saida, /Total: R\$ 6,00/);
});

test("arquivo da sprint 1, sem limites, abre e nada se perde", () => {
  const antigo = { versao: 1, proximoId: 2, gastos: [{ id: 1, data: "2026-12-01", centavos: 100, categoria: "casa", descricao: "x" }] };
  writeFileSync(local.arquivo, JSON.stringify(antigo));
  assert.match(gastos("resumo", "--mes", "2026-12").saida, /casa\s+R\$ 1,00\s+100%/);
  gastos("limite", "casa", "5,00");
  assert.deepEqual(JSON.parse(readFileSync(local.arquivo, "utf8")).gastos, antigo.gastos);
});
