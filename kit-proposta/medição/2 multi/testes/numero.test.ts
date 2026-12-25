// Número digitado e mostrado em português (FR11 de protocolos/front.md).
import assert from "node:assert/strict";
import { test } from "node:test";
import { erroDoNumero, formatarNumero, lerNumero } from "../web/src/numero.ts";

test("FR11: o ponto separa o milhar, e o número lido é o que a pessoa vê", () => {
  const casos: [string, number][] = [
    ["1.000", 1000], ["12.000", 12_000], ["1.500", 1500], ["1.000.000", 1_000_000], ["1000", 1000], ["0", 0], ["007", 7],
    ["  1.000 ", 1000], ["\t12\u00A0", 12],
  ];
  for (const [digitado, numero] of casos) {
    assert.equal(lerNumero(digitado), numero, digitado);
    assert.equal(erroDoNumero(digitado, 0, 1_000_000), "", digitado);
  }
});

test("FR11: o que não é inteiro nesse formato é recusado dizendo como escrever", () => {
  for (const digitado of ["1,5", "1,00", "1.00", "1.0000", "1.000,50", "-1", "1e3", "abc", "", "  ", "0.500", "0x10", "1000.000", ".5", "1.", "1 000", "+1", "Infinity"]) {
    assert.equal(lerNumero(digitado), NaN, digitado);
    assert.match(erroDoNumero(digitado, 0, 1_000_000), /1000 ou 1\.000/, digitado);
  }
});

test("FR11: fora do limite, a recusa diz os limites", () => {
  for (const digitado of ["0", "1000001", "1.000.001", "9".repeat(400)]) assert.equal(erroDoNumero(digitado, 1, 1_000_000), "Use um número de 1 a 1.000.000.", digitado);
  for (const digitado of ["1", "1.000.000"]) assert.equal(erroDoNumero(digitado, 1, 1_000_000), "", digitado);
});

test("FR11: ler o que foi formatado devolve o mesmo número", () => {
  for (const numero of [0, 1, 999, 1000, 1500, 12_000, 100_000, 999_999, 1_000_000, 1_000_000_000]) assert.equal(lerNumero(formatarNumero(numero)), numero);
  assert.equal(formatarNumero(12_000), "12.000");
});
