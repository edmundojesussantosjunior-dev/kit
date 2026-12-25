// CSV de planilha: ler e escrever (SG13 de protocolos/seguranca.md).
import assert from "node:assert/strict";
import { test } from "node:test";
import { escreverCsv, lerCsv } from "../web/src/csv.ts";

test("lerCsv: texto vazio devolve []; o BOM do início é descartado", () => {
  assert.deepEqual(lerCsv(""), []);
  assert.deepEqual(lerCsv("\uFEFF"), []);
  assert.deepEqual(lerCsv("\uFEFFa;b\r\n"), [["a", "b"]]);
});

test("lerCsv: o separador é o mais frequente fora das aspas na primeira linha, e o empate fica com ;", () => {
  assert.deepEqual(lerCsv("a;b;c\n1;2;3"), [["a", "b", "c"], ["1", "2", "3"]]);
  assert.deepEqual(lerCsv("a,b,c\n1,2,3"), [["a", "b", "c"], ["1", "2", "3"]]);
  assert.deepEqual(lerCsv("a\tb\tc\n1\t2\t3"), [["a", "b", "c"], ["1", "2", "3"]]);
  assert.deepEqual(lerCsv("a;b,c\n1;2,3"), [["a", "b,c"], ["1", "2,3"]]);
  assert.deepEqual(lerCsv("x\ty;z,w"), [["x\ty", "z,w"]]);
  assert.deepEqual(lerCsv('"a;b;c",d,e\n1,2,3'), [["a;b;c", "d", "e"], ["1", "2", "3"]]);
  assert.deepEqual(lerCsv("a;b\nc,d,e,f"), [["a", "b"], ["c,d,e,f"]]);
});

test("lerCsv: tabulação vence vírgula em empate (tab quase nunca aparece em texto)", () => {
  assert.deepEqual(lerCsv("Nome\tObs, ok\nAna\tBoa"), [["Nome", "Obs, ok"], ["Ana", "Boa"]]);
});

test("lerCsv: no empate vale a ordem ;, tabulação, vírgula", () => {
  assert.deepEqual(lerCsv("a;b\tc\n1;2\t3"), [["a", "b\tc"], ["1", "2\t3"]]);
  assert.deepEqual(lerCsv("a;b,c\n1;2,3"), [["a", "b,c"], ["1", "2,3"]]);
  assert.deepEqual(lerCsv("a,b,c\td\te"), [["a,b,c", "d", "e"]]);
  assert.deepEqual(lerCsv("a,,b\tc"), [["a", "", "b\tc"]]);
});

test("lerCsv: duas vírgulas contra uma tabulação fica com a vírgula", () => {
  assert.deepEqual(lerCsv("a,b\tc,d"), [["a", "b\tc", "d"]]);
});

test("lerCsv: empate com a vírgula dentro de aspas não conta a vírgula", () => {
  assert.deepEqual(lerCsv('"a,b"\tc'), [["a,b", "c"]]);
});

test("lerCsv: campo entre aspas aceita separador, quebra de linha e aspas dobradas", () => {
  assert.deepEqual(lerCsv('"a;b";"c""d";"e\nf"\r\n"g\r\nh";"i\rj";""'), [["a;b", 'c"d', "e\nf"], ["g\r\nh", "i\rj", ""]]);
  assert.deepEqual(lerCsv('"a,b";c\n"d""e";f'), [["a,b", "c"], ['d"e', "f"]]);
});

test("lerCsv: quebras \\n, \\r\\n e \\r separam registros", () => {
  assert.deepEqual(lerCsv("a;b\n1;2"), [["a", "b"], ["1", "2"]]);
  assert.deepEqual(lerCsv("a;b\r\n1;2"), [["a", "b"], ["1", "2"]]);
  assert.deepEqual(lerCsv("a;b\r1;2"), [["a", "b"], ["1", "2"]]);
  assert.deepEqual(lerCsv("a;b\r\n1;2\n3;4\r5;6"), [["a", "b"], ["1", "2"], ["3", "4"], ["5", "6"]]);
});

test('lerCsv: linha vazia no meio vira [""], a quebra no fim não cria linha e campo vazio é preservado', () => {
  assert.deepEqual(lerCsv("a;b\n\nc;d"), [["a", "b"], [""], ["c", "d"]]);
  assert.deepEqual(lerCsv("a\r\n\r\nb"), [["a"], [""], ["b"]]);
  assert.deepEqual(lerCsv("a\r\rb"), [["a"], [""], ["b"]]);
  assert.deepEqual(lerCsv("\n"), [[""]]);
  assert.deepEqual(lerCsv("a;b\n"), [["a", "b"]]);
  assert.deepEqual(lerCsv("a;b\r\n"), [["a", "b"]]);
  assert.deepEqual(lerCsv("a;b\r"), [["a", "b"]]);
  assert.deepEqual(lerCsv("a;b\n\n"), [["a", "b"], [""]]);
  assert.deepEqual(lerCsv("a;;b"), [["a", "", "b"]]);
  assert.deepEqual(lerCsv("a;"), [["a", ""]]);
});

test("lerCsv: aspas que nunca fecham dizem em que linha (registro, a partir de 1) começaram", () => {
  assert.throws(() => lerCsv('"a;b'), { message: "Há aspas abertas e não fechadas a partir da linha 1 do arquivo." });
  assert.throws(() => lerCsv('a;b\n"c;d'), { message: "Há aspas abertas e não fechadas a partir da linha 2 do arquivo." });
  assert.throws(() => lerCsv('a;b\n\n"x""'), { message: "Há aspas abertas e não fechadas a partir da linha 3 do arquivo." });
  assert.throws(() => lerCsv('a;b\n"x\ny'), { message: "Há aspas abertas e não fechadas a partir da linha 2 do arquivo." });
});

test("lerCsv: 200 mil linhas em menos de 2 segundos", () => {
  const texto = Array.from({ length: 200_000 }, (_, i) => `${i};Produto ${i};1${i % 10}`).join("\r\n");
  const inicio = performance.now();
  const lidas = lerCsv(texto);
  const decorrido = performance.now() - inicio;
  assert.equal(lidas.length, 200_000);
  assert.deepEqual(lidas[0], ["0", "Produto 0", "10"]);
  assert.deepEqual(lidas[199_999], ["199999", "Produto 199999", "19"]);
  assert.ok(decorrido < 2000, `levou ${decorrido.toFixed(0)} ms`);
});

test("escreverCsv: começa com BOM, separa por ; e toda linha termina em \\r\\n", () => {
  assert.equal(escreverCsv([["sku", "nome", "saldo"], ["A1", "Café", 12]]), "\uFEFFsku;nome;saldo\r\nA1;Café;12\r\n");
  assert.equal(escreverCsv([[]]), "\uFEFF\r\n");
  assert.equal(escreverCsv([]), "\uFEFF");
});

test("SG13: texto que começa com =, +, -, @, tabulação ou \\r recebe ' na frente; número nunca", () => {
  assert.equal(escreverCsv([["=1+1"]]), "\uFEFF'=1+1\r\n");
  assert.equal(escreverCsv([["+1"]]), "\uFEFF'+1\r\n");
  assert.equal(escreverCsv([["-1"]]), "\uFEFF'-1\r\n");
  assert.equal(escreverCsv([["@cmd"]]), "\uFEFF'@cmd\r\n");
  assert.equal(escreverCsv([["\tabc"]]), "\uFEFF'\tabc\r\n");
  assert.equal(escreverCsv([["\rabc"]]), "\uFEFF\"'\rabc\"\r\n");
  assert.equal(escreverCsv([["=1;2"]]), "\uFEFF\"'=1;2\"\r\n");
  assert.equal(escreverCsv([[-5, 1.5, 0]]), "\uFEFF-5;1.5;0\r\n");
  for (const livre of ["a=b", "1+1", " =1", "texto@exemplo", "ok"]) assert.equal(escreverCsv([[livre]]), `\uFEFF${livre}\r\n`, livre);
});

test('escreverCsv: depois do \', campo com ;, ", \\n ou \\r vai entre aspas, com " dobrada', () => {
  assert.equal(
    escreverCsv([["a;b", 'diz "oi"', "linha 1\nlinha 2", "fim\r", "=1+1"]]),
    "\uFEFF\"a;b\";\"diz \"\"oi\"\"\";\"linha 1\nlinha 2\";\"fim\r\";'=1+1\r\n",
  );
  assert.equal(escreverCsv([["vírgula, solta", "tab\taqui", ""]]), "\uFEFFvírgula, solta;tab\taqui;\r\n");
});

test("ida e volta: acento, zero à esquerda, quebra dentro do campo e fórmula protegida", () => {
  const linhas = [
    ["sku", "nome", "observação"],
    ["0012", "Açúcar cristal", "quebra\r\ndentro do campo"],
    ["0034", "Feijão", 'aspas " e ; e \n e acento: coração'],
    ["0056", "Arroz", "=1+1"],
  ];
  assert.deepEqual(lerCsv(escreverCsv(linhas)), [
    ["sku", "nome", "observação"],
    ["0012", "Açúcar cristal", "quebra\r\ndentro do campo"],
    ["0034", "Feijão", 'aspas " e ; e \n e acento: coração'],
    ["0056", "Arroz", "'=1+1"],
  ]);
  assert.deepEqual(lerCsv(escreverCsv([["A1", 12, -3]])), [["A1", "12", "-3"]]);
});
