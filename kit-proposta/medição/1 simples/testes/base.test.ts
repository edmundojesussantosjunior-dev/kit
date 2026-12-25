import assert from "node:assert/strict";
import { test } from "node:test";
import { lerData, lerMes } from "../src/datas.ts";
import { formatarValor, lerValor } from "../src/dinheiro.ts";

test("valor em português vira centavos exatos", () => {
  const casos: [string, number][] = [
    ["12,50", 1250], ["12", 1200], ["0,01", 1], ["12,5", 1250],
    ["1.234,56", 123456], ["1234,56", 123456], ["0,29", 29], [" 7,00 ", 700], ["R$ 7,00", 700],
  ];
  for (const [texto, centavos] of casos) assert.equal(lerValor(texto), centavos, texto);
});

test("valor inválido ou ambíguo é recusado", () => {
  for (const texto of ["", "abc", "12.50", "1.23,00", "-5", "0", "0,00", "1,234", "1e3", "NaN", "Infinity", "99999999999"]) {
    assert.throws(() => lerValor(texto), /valor/i, texto);
  }
});

test("centavos voltam como texto em reais", () => {
  assert.equal(formatarValor(123456), "R$ 1.234,56");
  assert.equal(formatarValor(5), "R$ 0,05");
  assert.equal(formatarValor(100000000), "R$ 1.000.000,00");
});

test("data precisa existir no calendário", () => {
  assert.equal(lerData("2026-02-28"), "2026-02-28");
  assert.equal(lerData("2028-02-29"), "2028-02-29");
  for (const texto of ["2026-02-30", "2026-13-01", "24/12/2026", "2026-1-2", "", "ontem", "0000-01-01"]) {
    assert.throws(() => lerData(texto), /data/i, texto);
  }
});

test("sem data, vale o dia local e não o de Greenwich", () => {
  assert.equal(lerData(undefined, new Date(2026, 11, 31, 23, 30)), "2026-12-31");
  assert.equal(lerData(undefined, new Date(2026, 0, 1, 0, 5)), "2026-01-01");
});

test("mês precisa existir", () => {
  assert.equal(lerMes("2026-12"), "2026-12");
  for (const texto of ["2026-13", "2026-00", "12/2026", "2026"]) assert.throws(() => lerMes(texto), /mês/i, texto);
});
