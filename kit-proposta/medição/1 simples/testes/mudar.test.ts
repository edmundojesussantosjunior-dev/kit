import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { preparar } from "./apoio.ts";

const { local, gastos } = preparar();
const ler = () => JSON.parse(readFileSync(local.arquivo, "utf8")).gastos;
const semear = () => {
  gastos("adicionar", "10,00", "casa", "luz", "--data", "2026-12-01");
  gastos("adicionar", "20,00", "mercado", "feira", "--data", "2026-12-02");
};

test("corrigir muda só o campo pedido", () => {
  semear();
  const antes = ler();
  assert.equal(gastos("corrigir", "1", "--valor", "12,50").codigo, 0);
  assert.deepEqual(ler(), [{ ...antes[0], centavos: 1250 }, antes[1]]);
  gastos("corrigir", "#2", "--categoria", "Lazer", "--descricao=", "--data", "2026-11-30");
  assert.deepEqual(ler()[1], { id: 2, data: "2026-11-30", centavos: 2000, categoria: "lazer", descricao: "" });
});

test("corrigir recusa sem gravar: sem campo, número errado, valor ruim", () => {
  semear();
  const antes = ler();
  for (const [args, esperado] of [
    [["1"], /o que corrigir/i], [["9", "--valor", "1,00"], /#9/], [["abc", "--valor", "1,00"], /número/i],
    [["1.5", "--valor", "1,00"], /número/i], [[], /número/i], [["1", "--valor", "0"], /valor/i],
    [["1", "--categoria="], /categoria/i], [["1", "--data="], /data/i],
  ] as [string[], RegExp][]) {
    const r = gastos("corrigir", ...args);
    assert.equal(r.codigo, 1, args.join(" "));
    assert.match(r.erro, esperado, args.join(" "));
  }
  assert.deepEqual(ler(), antes);
});

test("corrigir também avisa do limite", () => {
  semear();
  gastos("limite", "casa", "15,00");
  assert.match(gastos("corrigir", "1", "--valor", "16,00").saida, /passou do limite/);
});

test("apagar mostra o que saiu, e o número não volta", () => {
  semear();
  assert.match(gastos("apagar", "2").saida, /#2.*R\$ 20,00.*mercado.*feira/);
  assert.match(gastos("apagar", "2").erro, /#2/);
  gastos("adicionar", "1,00", "casa");
  assert.deepEqual(ler().map((g: { id: number }) => g.id), [1, 3]);
});
