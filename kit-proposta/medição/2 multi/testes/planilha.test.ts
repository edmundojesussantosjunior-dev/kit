// Planilha de importação: codificação, cabeçalho, leitura das linhas e recusas.
import { lerCadastro } from "../src/regras/produtos.ts";
import { codigo, texto } from "../src/regras/validar.ts";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import type * as planilha from "../web/src/planilha.ts";

// Em web/src o import é com .js, para o navegador; no Node o fonte .ts é lido direto.
registerHooks({
  resolve(especificador, contexto, proximo) {
    if (especificador.startsWith("./") && especificador.endsWith(".js") && contexto.parentURL?.includes("/web/src/")) {
      return proximo(especificador.slice(0, -3) + ".ts", contexto);
    }
    return proximo(especificador, contexto);
  },
});

const endereco = "../web/src/planilha.ts";
const { decodificar, lerPlanilha, ErroDePlanilha } = await import(endereco) as typeof planilha;

const erroCom = (mensagem: string) => (erro: unknown) => {
  assert.ok(erro instanceof ErroDePlanilha, String(erro));
  assert.equal(erro.message, mensagem);
  return true;
};

const csv = (...linhas: string[]) => linhas.join("\n");

function utf16(texto: string, grande: boolean): Uint8Array {
  const bytes = new Uint8Array(2 + texto.length * 2);
  bytes[0] = grande ? 0xfe : 0xff;
  bytes[1] = grande ? 0xff : 0xfe;
  for (let i = 0; i < texto.length; i++) {
    const c = texto.charCodeAt(i);
    bytes[2 + i * 2] = grande ? c >> 8 : c & 0xff;
    bytes[3 + i * 2] = grande ? c & 0xff : c >> 8;
  }
  return bytes;
}

test("decodificar: Pão em UTF-16 LE/BE, UTF-8 e windows-1252", () => {
  const texto = "Pão";
  assert.equal(decodificar(utf16(texto, false)), texto);
  assert.equal(decodificar(utf16(texto, true)), texto);
  assert.equal(decodificar(new TextEncoder().encode(texto)), texto);
  assert.equal(decodificar(new Uint8Array([0xef, 0xbb, 0xbf, ...new TextEncoder().encode(texto)])), texto);
  assert.equal(decodificar(new Uint8Array([0x50, 0xe3, 0x6f])), texto);
});

test("lerPlanilha: colunas fora de ordem, acento e maiúscula, 0012, 1.000 e mínimo vazio", () => {
  const r = lerPlanilha(csv(
    "SALDO;MÍNIMO;UnIdAdE;Nome;SKU",
    "1.000;;kg;Pão;0012",
    "10;5;un;Arroz;0007",
  ));
  assert.deepEqual(r.linhas, [
    { linha: 2, sku: "0012", nome: "Pão", unidade: "kg", minimo: 0, saldo: 1000 },
    { linha: 3, sku: "0007", nome: "Arroz", unidade: "un", minimo: 5, saldo: 10 },
  ]);
  assert.deepEqual(r.recusadas, []);
  assert.deepEqual(r.ignoradas, []);
  assert.equal(r.unidades, 1010);
});

test("lerPlanilha: saldo vazio, decimal, negativo, texto e acima de 1.000.000", () => {
  const base = "SKU;Nome;Unidade;Mínimo;Saldo\n";
  const casos: [string, string][] = [
    ["", "Saldo: está vazio. Escreva 0 se não há nada."],
    ["1,5", "Saldo: Escreva um número inteiro, como 1000 ou 1.000."],
    ["0.500", "Saldo: Escreva um número inteiro, como 1000 ou 1.000."],
    ["-1", "Saldo: Escreva um número inteiro, como 1000 ou 1.000."],
    ["abc", "Saldo: Escreva um número inteiro, como 1000 ou 1.000."],
    ["1.000.001", "Saldo: Use um número de 0 a 1.000.000."],
  ];
  for (const [saldo, motivo] of casos) {
    const r = lerPlanilha(base + `X;Arroz;kg;0;${saldo}`);
    assert.deepEqual(r.linhas, [], saldo);
    assert.deepEqual(r.recusadas, [{ linha: 2, motivo }], saldo);
    assert.ok(motivo.startsWith("Saldo: "), saldo);
    if (saldo !== "") assert.ok(!motivo.includes(saldo), saldo);
    assert.equal(r.lidas, 1, saldo);
  }
});

test("lerPlanilha: SKU repetido com outra caixa aponta a linha da primeira", () => {
  const r = lerPlanilha(csv(
    "SKU;Nome;Unidade;Mínimo;Saldo",
    "abc-1;Arroz;kg;0;1",
    "",
    "ABC-1;Feijão;kg;0;2",
  ));
  assert.deepEqual(r.linhas.map((linha) => [linha.linha, linha.sku]), [[2, "ABC-1"]]);
  assert.deepEqual(r.recusadas, [{ linha: 4, motivo: "SKU repetido: já está na linha 2." }]);
  assert.equal(r.lidas, 2);
});

test("lerPlanilha: linha recusada não reserva o SKU", () => {
  const r = lerPlanilha(csv(
    "SKU;Nome;Unidade;Mínimo;Saldo",
    "X;Arroz;kg;0;abc",
    "x;Feijão;kg;0;5",
  ));
  assert.deepEqual(r.linhas, [{ linha: 3, sku: "X", nome: "Feijão", unidade: "kg", minimo: 0, saldo: 5 }]);
  assert.deepEqual(r.recusadas, [{ linha: 2, motivo: "Saldo: Escreva um número inteiro, como 1000 ou 1.000." }]);
});

test("lerPlanilha: linha vazia e linha só com ';' no meio contam na numeração", () => {
  const r = lerPlanilha(csv(
    "SKU;Nome;Unidade;Mínimo;Saldo",
    "A;Arroz;kg;0;1",
    "",
    ";",
    "B;Feijão;kg;0;",
  ));
  assert.deepEqual(r.linhas.map((linha) => linha.linha), [2]);
  assert.deepEqual(r.recusadas.map((recusada) => recusada.linha), [5]);
  assert.equal(r.recusadas[0]!.motivo, "Saldo: está vazio. Escreva 0 se não há nada.");
  assert.equal(r.lidas, 2);
});

test("lerPlanilha: colunas ignoradas vêm como no cabeçalho e 'Obs' repetida não recusa", () => {
  const r = lerPlanilha(csv(
    "Obs;Saldo;SKU;Obs;Nome;Unidade;Mínimo;Cor",
    "um;10;0012;dois;Arroz;kg;5;azul",
  ));
  assert.deepEqual(r.ignoradas, ["Obs", "Obs", "Cor"]);
  assert.deepEqual(r.linhas, [{ linha: 2, sku: "0012", nome: "Arroz", unidade: "kg", minimo: 5, saldo: 10 }]);
  assert.deepEqual(r.recusadas, []);
});

test("lerPlanilha: original guarda o arquivo como veio, com o cabeçalho na posição 0", () => {
  const r = lerPlanilha(csv(
    "SKU;Nome;Unidade;Mínimo;Saldo",
    "A;Arroz;kg;0;abc",
    "",
    "B;Feijão;kg;0;2",
  ));
  assert.deepEqual(r.original, [
    ["SKU", "Nome", "Unidade", "Mínimo", "Saldo"],
    ["A", "Arroz", "kg", "0", "abc"],
    [""],
    ["B", "Feijão", "kg", "0", "2"],
  ]);
});

test("lerPlanilha: arquivo vazio, só cabeçalho, coluna faltando, repetida e aspas abertas", () => {
  assert.throws(() => lerPlanilha(""), erroCom("O arquivo está vazio."));
  assert.throws(() => lerPlanilha("SKU;Nome;Unidade;Mínimo;Saldo"), erroCom("Sem linhas de dados."));
  assert.throws(() => lerPlanilha("SKU;Nome;Unidade;Mínimo;Saldo\n\n;"), erroCom("Sem linhas de dados."));
  assert.throws(
    () => lerPlanilha("SKU;Nome;Unidade;Saldo\na;b;c;1"),
    erroCom("Coluna faltando: Mínimo. Inclua na primeira linha da planilha."),
  );
  assert.throws(
    () => lerPlanilha("SKU;sku;Nome;Unidade;Mínimo;Saldo\na;a;b;c;1;2"),
    erroCom("Coluna repetida: SKU. Deixe só uma de cada."),
  );
  assert.throws(
    () => lerPlanilha("SKU;Nome;Unidade;Mínimo;Saldo\nA;\"Arroz;kg;0;1"),
    erroCom("Há aspas abertas e não fechadas a partir da linha 2 do arquivo."),
  );
});

test("Motivo: começa pelo nome da coluna e não repete o valor digitado", () => {
  const r = lerPlanilha(csv(
    "SKU;Nome;Unidade;Mínimo;Saldo",
    ";Arroz;kg;0;1",
    "A;;kg;0;1",
    "A;Arroz;;0;1",
    "A;Arroz;kg;1,5;1",
    "A;Arroz;kg;0;2,5",
    "SKU-X;Arroz;kg;0;1",
    "sku-x;Outro;kg;0;1",
  ));
  assert.deepEqual(r.recusadas, [
    { linha: 2, motivo: "SKU: está vazio." },
    { linha: 3, motivo: "Nome: está vazio." },
    { linha: 4, motivo: "Unidade: está vazia." },
    { linha: 5, motivo: "Mínimo: Escreva um número inteiro, como 1000 ou 1.000." },
    { linha: 6, motivo: "Saldo: Escreva um número inteiro, como 1000 ou 1.000." },
    { linha: 8, motivo: "SKU repetido: já está na linha 7." },
  ]);
  for (const { motivo } of r.recusadas) assert.match(motivo, /^(SKU|Nome|Unidade|Mínimo|Saldo)/);
  for (const digitado of ["1,5", "2,5", "SKU-X", "sku-x"]) {
    assert.ok(r.recusadas.every(({ motivo }) => !motivo.includes(digitado)), digitado);
  }
});

test("lerPlanilha: lidas é linhas + recusadas, sem contar as linhas vazias", () => {
  const r = lerPlanilha(csv(
    "SKU;Nome;Unidade;Mínimo;Saldo",
    "A;Arroz;kg;0;1",
    ";Feijão;kg;0;2",
    "B;Arroz;kg;0;3",
    "",
    ";",
    "C;Arroz;kg;0;abc",
    "B;Outro;kg;0;4",
  ));
  assert.deepEqual(r.linhas.map((linha) => linha.linha), [2, 4]);
  assert.deepEqual(r.recusadas.map((recusada) => recusada.linha), [3, 7, 8]);
  assert.equal(r.lidas, 5);
  assert.equal(r.lidas, r.linhas.length + r.recusadas.length);
  assert.equal(r.unidades, 4);
});

const CABECALHO = "SKU;Nome;Unidade;Mínimo;Saldo";
const lerLinhas = (...linhas: string[]) => lerPlanilha([CABECALHO, ...linhas].join("\n"));

test("lerPlanilha: texto além do limite do servidor é recusado aqui e não segura o SKU", () => {
  const n = (tamanho: number) => "N".repeat(tamanho);
  assert.equal(lerLinhas(`${n(30)};${n(120)};${n(10)};0;1`).linhas.length, 1);
  assert.deepEqual(lerLinhas(`${n(31)};A;un;0;1`).recusadas, [{ linha: 2, motivo: "SKU: use no máximo 30 caracteres." }]);
  assert.deepEqual(lerLinhas(`A;A;${n(11)};0;1`).recusadas, [{ linha: 2, motivo: "Unidade: use no máximo 10 caracteres." }]);
  const r = lerLinhas(`X;${n(121)};un;0;5`, "X;Bom;un;0;7", `Y;${n(70_000)};un;0;1`);
  assert.deepEqual(r.linhas.map(({ linha, sku }) => [linha, sku]), [[3, "X"]]);
  assert.deepEqual(r.recusadas, [2, 4].map((linha) => ({ linha, motivo: "Nome: use no máximo 120 caracteres." })));
});

test("lerPlanilha: SKU que só difere em espaço ou invisível é o mesmo", () => {
  const r = lerLinhas("AB C;Um;un;0;1", "ab  c;Dois;un;0;1", "A\u200BB C;Três;un;0;1", "\u200B;Quatro;un;0;1");
  assert.deepEqual(r.linhas.map(({ sku }) => sku), ["AB C"]);
  assert.deepEqual(r.recusadas.map(({ motivo }) => motivo), ["SKU repetido: já está na linha 2.", "SKU repetido: já está na linha 2.", "SKU: está vazio."]);
});

test("lerPlanilha: limpa os textos como o servidor", () => {
  for (const valor of ["a  b", "a\tb", "a\u200Bb", "a\u00ADb", "a\uFEFFb", "cafe\u0301", "👩\u200D🍳", "\u00A0a\u2028b ", "ß"]) {
    const [linha] = lerLinhas(`${valor};${valor};${valor};0;1`).linhas;
    assert.deepEqual([linha?.sku, linha?.nome, linha?.unidade],
      [codigo({ v: valor }, "v", "SKU", 1, 30).toUpperCase(), texto({ v: valor }, "v", "Nome", 1, 120), codigo({ v: valor }, "v", "Unidade", 1, 10)], JSON.stringify(valor));
  }
});

test("lerPlanilha: SKU igual para o servidor é igual aqui, mesmo quando a maiúscula separa letra e acento", () => {
  const doServidor = (sku: string) => lerCadastro({ sku, nome: "A", unidade: "un", minimo: 0 }).sku;
  assert.equal(doServidor("\u0390"), doServidor("\u03AA\u0301"));
  const r = lerLinhas("\u0390;Um;un;0;1", "\u03AA\u0301;Dois;un;0;2");
  assert.deepEqual(r.linhas.map(({ sku }) => sku), [doServidor("\u0390")]);
  assert.deepEqual(r.recusadas, [{ linha: 3, motivo: "SKU repetido: já está na linha 2." }]);
  assert.equal(lerLinhas(`${"\u0390".repeat(15)};A;un;0;1`).linhas[0]?.sku, doServidor("\u0390".repeat(15)));
});
