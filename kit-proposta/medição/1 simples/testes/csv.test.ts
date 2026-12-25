import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { preparar } from "./apoio.ts";

const { local, gastos } = preparar();
const lancar = (descricao: string, data = "2026-12-01") => gastos("adicionar", "1234,50", "Pão", descricao, "--data", data);

test("CSV para planilha em português: BOM, ponto e vírgula, vírgula decimal e aspas", () => {
  lancar('pão "francês"; grande');
  assert.match(gastos("exportar", "saida.csv").saida, /1 gasto/);
  assert.equal(readFileSync(join(local.pasta, "saida.csv"), "utf8"),
    '\uFEFFnumero;data;categoria;descricao;valor\r\n1;2026-12-01;pão;"pão ""francês""; grande";1234,50\r\n');
});

test("texto que a planilha leria como fórmula sai como texto", () => {
  for (const perigo of ["=1+1", "+1", "-5 de desconto", "@SOMA(A1)"]) assert.equal(lancar(perigo).codigo, 0, perigo);
  gastos("exportar", "saida.csv");
  const linhas = readFileSync(join(local.pasta, "saida.csv"), "utf8").trimEnd().split("\r\n").slice(1);
  assert.equal(linhas.length, 4);
  for (const linha of linhas) assert.match(linha.split(";")[3] ?? "", /^'/, linha);
});

test("não sobrescreve arquivo que existe, nem o de dados", () => {
  lancar("x");
  writeFileSync(join(local.pasta, "saida.csv"), "meu");
  assert.match(gastos("exportar", "saida.csv").erro, /já existe/);
  assert.equal(readFileSync(join(local.pasta, "saida.csv"), "utf8"), "meu");
  assert.match(gastos("exportar", local.arquivo).erro, /já existe/);
});

test("filtra por mês, e sem gasto ou sem nome não cria arquivo", () => {
  lancar("nov", "2026-11-01"); lancar("dez");
  gastos("exportar", "dez.csv", "--mes", "2026-12");
  assert.doesNotMatch(readFileSync(join(local.pasta, "dez.csv"), "utf8"), /nov/);
  assert.match(gastos("exportar", "nada.csv", "--mes", "2020-01").erro, /Nenhum gasto/);
  assert.equal(existsSync(join(local.pasta, "nada.csv")), false);
  assert.match(gastos("exportar").erro, /nome do arquivo/i);
  assert.match(gastos("exportar", "nao/existe/a.csv").erro, /Não consegui gravar/);
});
