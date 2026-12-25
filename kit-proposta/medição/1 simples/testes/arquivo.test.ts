import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import { abrir, alterar, gravar, vazio } from "../src/arquivo.ts";
import { tabela } from "../src/gastos.ts";

let pasta = "";
beforeEach(() => { pasta = mkdtempSync(join(tmpdir(), "gastos-")); });
afterEach(() => rmSync(pasta, { recursive: true, force: true }));

const gasto = { id: 1, data: "2026-12-24", centavos: 1250, categoria: "mercado", descricao: "pão" };

test("arquivo que não existe começa vazio e não é criado só por ler", () => {
  assert.deepEqual(abrir(join(pasta, "g.json")), vazio());
  assert.deepEqual(readdirSync(pasta), []);
});

test("o que foi gravado volta igual, sem sobra na pasta", () => {
  const caminho = join(pasta, "g.json");
  gravar(caminho, { ...vazio(), proximoId: 2, gastos: [gasto] });
  assert.deepEqual(abrir(caminho).gastos, [gasto]);
  assert.deepEqual(readdirSync(pasta), ["g.json"]);
});

test("arquivo estragado é recusado e fica como estava", () => {
  const caminho = join(pasta, "g.json");
  for (const ruim of ["{", "[]", "null", '{"versao":99}', '{"versao":1,"proximoId":2,"gastos":[{"id":1}]}',
    '{"versao":1,"proximoId":1,"gastos":[{"id":1,"data":"2026-12-24","centavos":1.5,"categoria":"a","descricao":""}]}',
    '{"versao":1,"proximoId":1,"gastos":[{"id":1,"data":"2026-12-24","centavos":100,"categoria":"a","descricao":""}]}',
    '{"versao":1,"proximoId":2,"gastos":[{"id":1,"data":"2026-12-24","centavos":100,"categoria":"a","descricao":""},{"id":1,"data":"2026-12-24","centavos":100,"categoria":"a","descricao":""}]}']) {
    writeFileSync(caminho, ruim);
    assert.throws(() => abrir(caminho), /g\.json/, ruim);
    assert.equal(readFileSync(caminho, "utf8"), ruim);
  }
});

test("com outro comando no meio, espera; se ele não sai, recusa sem gravar", () => {
  const caminho = join(pasta, "g.json");
  writeFileSync(`${caminho}.trava`, "");
  assert.throws(() => alterar(caminho, (d) => d.gastos.push(gasto), 60), /\.trava/);
  assert.deepEqual(readdirSync(pasta), ["g.json.trava"]);
});

test("a trava sai mesmo quando a mudança falha", () => {
  const caminho = join(pasta, "g.json");
  assert.throws(() => alterar(caminho, () => { throw new Error("falhou"); }), /falhou/);
  assert.deepEqual(readdirSync(pasta), []);
});

test("arquivo com 200 mil gastos abre e vira tabela", () => {
  const caminho = join(pasta, "g.json");
  const gastos = Array.from({ length: 200_000 }, (_, i) => ({ ...gasto, id: i + 1 }));
  writeFileSync(caminho, JSON.stringify({ ...vazio(), proximoId: 200_001, gastos }));
  const lidos = abrir(caminho).gastos;
  assert.equal(lidos.length, 200_000);
  assert.match(tabela(lidos), /em 200000 gastos$/);
});
