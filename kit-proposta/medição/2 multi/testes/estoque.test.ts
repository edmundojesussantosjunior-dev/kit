// Regras de produto, movimento, chave, estorno, estoque baixo e listas (protocolos/backend.md).
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { test, type TestContext } from "node:test";
import { pathToFileURL } from "node:url";
import { abrirBanco } from "../src/banco/conexao.ts";
import { ErroDeRegra, type CodigoDeErro } from "../src/erros.ts";
import { estornar, listarMovimentos, movimentar } from "../src/regras/movimentos.ts";
import { acharProduto, arquivarProduto, criarProduto, listarProdutos, mudarProduto } from "../src/regras/produtos.ts";
import type { Papel, Usuario } from "../src/tipos.ts";

function novoUsuario(db: DatabaseSync, usuario: string, papel: Papel): Usuario {
  const { lastInsertRowid } = db.prepare("INSERT INTO usuarios (usuario, nome, papel, senha_hash, ativo, criado_em) VALUES (?, ?, ?, 'hash', 1, '2026-12-24T12:00:00.000Z')")
    .run(usuario, "Nome de " + usuario, papel);
  return { id: Number(lastInsertRowid), usuario, nome: "Nome de " + usuario, papel, ativo: true, versao: 1 };
}

function preparar(t: TestContext, caminho = ":memory:") {
  const db = abrirBanco(caminho);
  t.after(() => { if (db.isOpen) db.close(); });
  return { db, admin: novoUsuario(db, "ana", "admin"), bia: novoUsuario(db, "bia", "operador"), caio: novoUsuario(db, "caio", "operador") };
}

const produto = (mais = {}) => ({ sku: "PAR-1", nome: "Parafuso", unidade: "un", minimo: 5, ...mais });
const mudanca = (mais = {}) => ({ nome: "Parafuso", unidade: "un", minimo: 5, versao: 1, ...mais });
let sequencia = 0;
const pedido = (produtoId: number, mais = {}) => ({ produtoId, tipo: "entrada", quantidade: 10, motivo: "", chave: "chave-" + String(++sequencia).padStart(6, "0"), ...mais });

function recusa(fazer: () => unknown, codigo: CodigoDeErro, mais: { campo?: string; mensagem?: RegExp } = {}) {
  assert.throws(fazer, (erro) => {
    assert.ok(erro instanceof ErroDeRegra, String(erro));
    assert.equal(erro.codigo, codigo, erro.message);
    if (mais.campo !== undefined) assert.equal(erro.campo, mais.campo);
    if (mais.mensagem !== undefined) assert.match(erro.message, mais.mensagem);
    return true;
  });
}

const movimentosNoBanco = (db: DatabaseSync) => Number(db.prepare("SELECT count(*) AS n FROM movimentos").get()?.n);

/** Troca um campo de cada vez por valor de outro tipo, fora do limite ou ausente; e acrescenta um campo a mais. */
function recusaEntradas(fazer: (dados: unknown) => unknown, bom: Record<string, unknown>, ruins: Record<string, unknown[]>) {
  for (const dados of [undefined, null, "texto", 1, []]) recusa(() => fazer(dados), "invalido");
  recusa(() => fazer({ ...bom, extra: 1 }), "invalido", { campo: "extra" });
  for (const [campo, valores] of Object.entries(ruins)) {
    for (const valor of [undefined, null, {}, ...valores]) recusa(() => fazer({ ...bom, [campo]: valor }), "invalido", { campo });
  }
}

test("Produto: nasce com saldo 0 e versão 1, SKU em maiúsculas", (t) => {
  const { db } = preparar(t);
  const criado = criarProduto(db, produto({ sku: " par-1 ", nome: "  Parafuso   sextavado " }));
  assert.deepEqual(criado, { id: criado.id, sku: "PAR-1", nome: "Parafuso sextavado", unidade: "un", minimo: 5, saldo: 0, versao: 1 });
  assert.deepEqual(acharProduto(db, criado.id), criado);
  recusa(() => acharProduto(db, criado.id + 1), "nao-encontrado");
});

test("Produto: campos fora do contrato são recusados e os limites são aceitos", (t) => {
  const { db } = preparar(t);
  recusaEntradas((dados) => criarProduto(db, dados), produto(), {
    sku: ["", "  ", "x".repeat(31), 1, "ß".repeat(16)],
    nome: ["", "x".repeat(121), 1],
    unidade: ["", "x".repeat(11), 1],
    minimo: [-1, 1_000_001, 1.5, "5", NaN],
  });
  assert.equal(listarProdutos(db, {}).total, 0);
  criarProduto(db, produto({ sku: "x".repeat(30), nome: "x".repeat(120), unidade: "x".repeat(10), minimo: 1_000_000 }));
  criarProduto(db, produto({ sku: "y", nome: "y", unidade: "y", minimo: 0 }));
});

test("Produtos: a lista ordena por nome, código ou estoque, nos dois sentidos, e recusa outra ordem", (t) => {
  const { db } = preparar(t);
  for (const [sku, nome, saldo] of [["B-2", "Água", 5], ["A-10", "arroz", 5], ["C-1", "Feijão", 0]] as const) {
    criarProduto(db, produto({ sku, nome }));
    db.prepare("UPDATE produtos SET saldo = ? WHERE sku = ?").run(saldo, sku);
  }
  const ordem = (filtro: Parameters<typeof listarProdutos>[1]) => listarProdutos(db, filtro).itens.map((p) => p.sku);
  assert.deepEqual(ordem({}), ["B-2", "A-10", "C-1"]);
  assert.deepEqual(ordem({ ordem: "nome", sentido: "desc" }), ["C-1", "A-10", "B-2"]);
  assert.deepEqual(ordem({ ordem: "sku" }), ["A-10", "B-2", "C-1"]);
  assert.deepEqual(ordem({ ordem: "sku", sentido: "desc" }), ["C-1", "B-2", "A-10"]);
  // Saldo igual desempata pelo cadastro, para a página não trocar itens de lugar.
  assert.deepEqual(ordem({ ordem: "saldo" }), ["C-1", "B-2", "A-10"]);
  assert.deepEqual(ordem({ ordem: "saldo", sentido: "desc" }), ["A-10", "B-2", "C-1"]);
  assert.throws(() => listarProdutos(db, { ordem: "criado_em" as "nome" }), /Ordem/);
  assert.throws(() => listarProdutos(db, { sentido: "baixo" as "asc" }), /Sentido/);
});

test("Produto: SKU é único sem diferenciar maiúsculas, mesmo com acento", (t) => {
  const { db } = preparar(t);
  criarProduto(db, produto({ sku: "ção-1" }));
  recusa(() => criarProduto(db, produto({ sku: "ÇÃO-1" })), "sku-repetido", { campo: "sku" });
  recusa(() => criarProduto(db, produto({ sku: "Ção-1" })), "sku-repetido", { campo: "sku" });
});

test("Texto: caractere invisível não faz outro SKU nem outra unidade", (t) => {
  const { db } = preparar(t);
  const { id } = criarProduto(db, produto({ sku: "A1" }));
  for (const invisivel of ["\u200B", "\u00AD", "\u200D", "\u200C", "\u2060", "\uFEFF", "\uFE0F", "\u3164"]) {
    const nome = "U+" + invisivel.charCodeAt(0).toString(16);
    for (const sku of ["A1" + invisivel, invisivel + "a1", "A" + invisivel + "1"]) recusa(() => criarProduto(db, produto({ sku })), "sku-repetido", { campo: "sku" });
    recusa(() => criarProduto(db, produto({ sku: invisivel })), "invalido", { campo: "sku" });
    recusa(() => criarProduto(db, produto({ sku: "B1", unidade: invisivel })), "invalido", { campo: "unidade" });
    assert.deepEqual(listarProdutos(db, { busca: "A" + invisivel + "1" + invisivel }).itens.map((p) => p.sku), ["A1"], nome);
  }
  assert.equal(mudarProduto(db, id, mudanca({ unidade: "u\u200Dn\u200B" })).unidade, "un");
  criarProduto(db, produto({ sku: "É1" }));
  recusa(() => criarProduto(db, produto({ sku: "E\u200B\u03011" })), "sku-repetido", { campo: "sku" });
});

test("Texto: nome e motivo só com invisíveis são vazios, e emoji composto continua inteiro", (t) => {
  const { db, admin } = preparar(t);
  const { id } = criarProduto(db, produto());
  for (const vazio of ["\u200B", "\u00AD \u200B", "\u200D", "\u200C \u200D", "\u2060\uFEFF", "\u3164"]) {
    recusa(() => criarProduto(db, produto({ sku: "B1", nome: vazio })), "invalido", { campo: "nome" });
    assert.equal(movimentar(db, admin, pedido(id, { motivo: vazio })).movimento.motivo, "");
  }
  // Família e bandeira do arco-íris: sem o U+200D viram vários desenhos soltos.
  for (const emoji of ["\u{1F468}\u200D\u{1F469}\u200D\u{1F467}", "\u{1F3F3}\uFE0F\u200D\u{1F308}"]) {
    assert.equal(movimentar(db, admin, pedido(id, { motivo: "Festa " + emoji + "\u200B" })).movimento.motivo, "Festa " + emoji);
    const { versao } = acharProduto(db, id);
    assert.equal(mudarProduto(db, id, mudanca({ nome: "\u200B Festa\u00AD " + emoji, versao })).nome, "Festa " + emoji);
    assert.equal(listarProdutos(db, { busca: "festa " + emoji }).total, 1);
  }
});

test("Produto: editar exige a versão lida e não muda SKU nem saldo", (t) => {
  const { db, admin } = preparar(t);
  const { id } = criarProduto(db, produto());
  movimentar(db, admin, pedido(id));
  assert.equal(acharProduto(db, id).versao, 1, "movimento não é mudança de cadastro");
  const mudado = mudarProduto(db, id, mudanca({ nome: "Porca", unidade: "cx", minimo: 7 }));
  assert.deepEqual(mudado, { id, sku: "PAR-1", nome: "Porca", unidade: "cx", minimo: 7, saldo: 10, versao: 2 });
  recusa(() => mudarProduto(db, id, mudanca({ nome: "Outro" })), "versao-antiga");
  recusa(() => mudarProduto(db, id, mudanca({ versao: 3 })), "versao-antiga");
  assert.deepEqual(acharProduto(db, id), mudado);
  recusa(() => mudarProduto(db, id, mudanca({ versao: 2, sku: "OUTRO" })), "invalido", { campo: "sku" });
  recusa(() => mudarProduto(db, id + 1, mudanca()), "nao-encontrado");
  recusaEntradas((dados) => mudarProduto(db, id, dados), mudanca({ versao: 2 }), {
    nome: ["", "x".repeat(121)], unidade: ["", "x".repeat(11)], minimo: [-1, 1_000_001, "5"], versao: [0, 1.5, "2"],
  });
});

test("Produto: arquivar exige saldo 0; arquivado some, não muda nem movimenta, e o SKU segue ocupado", (t) => {
  const { db, admin } = preparar(t);
  const { id } = criarProduto(db, produto());
  const { movimento } = movimentar(db, admin, pedido(id));
  recusa(() => arquivarProduto(db, id), "tem-saldo");
  assert.equal(listarProdutos(db, {}).total, 1);
  const saida = pedido(id, { tipo: "saida" });
  movimentar(db, admin, saida);
  arquivarProduto(db, id);
  assert.deepEqual(listarProdutos(db, {}).itens, []);
  assert.equal(listarProdutos(db, { situacao: "baixo" }).total, 0);
  recusa(() => acharProduto(db, id), "nao-encontrado");
  recusa(() => mudarProduto(db, id, mudanca()), "nao-encontrado");
  recusa(() => arquivarProduto(db, id), "nao-encontrado");
  recusa(() => movimentar(db, admin, pedido(id)), "nao-encontrado");
  recusa(() => estornar(db, admin, movimento.id), "nao-encontrado");
  recusa(() => listarMovimentos(db, id), "nao-encontrado");
  recusa(() => criarProduto(db, produto({ sku: "par-1" })), "sku-repetido");
  assert.equal(movimentar(db, admin, saida).repetido, true, "a repetição de um pedido já feito continua valendo");
  assert.equal(movimentosNoBanco(db), 2);
});

test("Movimento: entrada soma, saída tira, e o registro volta completo", (t) => {
  const { db, bia } = preparar(t);
  const { id } = criarProduto(db, produto());
  const antes = new Date().toISOString();
  const { movimento, saldo, repetido } = movimentar(db, bia, pedido(id, { quantidade: 30, motivo: " compra  12 " }));
  assert.deepEqual({ saldo, repetido }, { saldo: 30, repetido: false });
  assert.deepEqual(movimento, { id: movimento.id, produtoId: id, tipo: "entrada", quantidade: 30, motivo: "compra 12", autor: bia.nome, autorId: bia.id, criadoEm: movimento.criadoEm, estornoDe: null, estornado: false });
  assert.ok(movimento.criadoEm >= antes && movimento.criadoEm <= new Date().toISOString());
  assert.equal(movimentar(db, bia, pedido(id, { tipo: "saida", quantidade: 30 })).saldo, 0);
  assert.equal(acharProduto(db, id).saldo, 0);
});

test("FR11: as recusas mostram o número com ponto de milhar", (t) => {
  const { db, bia } = preparar(t);
  const { id } = criarProduto(db, produto());
  movimentar(db, bia, pedido(id, { quantidade: 1000 }));
  const recusas: [() => unknown, CodigoDeErro, RegExp][] = [
    [() => movimentar(db, bia, pedido(id, { tipo: "saida", quantidade: 1001 })), "saldo-insuficiente", /o saldo atual é 1\.000\.$/],
    [() => movimentar(db, bia, pedido(id, { quantidade: 0 })), "invalido", /use um número de 1 a 1\.000\.000\.$/],
    [() => criarProduto(db, produto({ sku: "B1", minimo: 1_000_001 })), "invalido", /use um número de 0 a 1\.000\.000\.$/],
  ];
  for (const [fazer, codigo, mensagem] of recusas) recusa(fazer, codigo, { mensagem });
  movimentar(db, bia, pedido(id, { quantidade: 11_000 }));
  recusa(() => arquivarProduto(db, id), "tem-saldo", { mensagem: /este tem 12\.000\.$/ });
  db.prepare("UPDATE produtos SET saldo = 999999999 WHERE id = ?").run(id);
  recusa(() => movimentar(db, bia, pedido(id, { quantidade: 2 })), "invalido", { mensagem: /máximo de 1\.000\.000\.000; o saldo atual é 999\.999\.999\.$/ });
});

test("Movimento: campos fora do contrato são recusados sem mexer no saldo", (t) => {
  const { db, bia } = preparar(t);
  const { id } = criarProduto(db, produto());
  recusaEntradas((dados) => movimentar(db, bia, dados), pedido(id), {
    produtoId: [0, -1, 1.5, String(id)],
    tipo: ["ajuste", "ENTRADA", 1],
    quantidade: [0, -1, 1_000_001, 1.5, "10", Infinity],
    motivo: ["x".repeat(201), 1],
    chave: ["curta-7", "x".repeat(65), "com espaço 1", "estorno:1", "chave_0001", "chavé-0001", 12345678],
  });
  recusa(() => movimentar(db, bia, pedido(id + 1)), "nao-encontrado");
  assert.equal(movimentosNoBanco(db), 0);
  assert.equal(movimentar(db, bia, pedido(id, { quantidade: 1_000_000, motivo: "x".repeat(200), chave: "x".repeat(64) })).saldo, 1_000_000);
  assert.equal(movimentar(db, bia, pedido(id, { quantidade: 1, chave: "Aa-45678" })).saldo, 1_000_001);
});

test("Movimento: saída maior que o saldo é recusada e diz o saldo; o saldo máximo é respeitado", (t) => {
  const { db, bia } = preparar(t);
  const { id } = criarProduto(db, produto());
  movimentar(db, bia, pedido(id, { quantidade: 7 }));
  recusa(() => movimentar(db, bia, pedido(id, { tipo: "saida", quantidade: 8 })), "saldo-insuficiente", { campo: "quantidade", mensagem: /\b7\b/ });
  assert.equal(acharProduto(db, id).saldo, 7);
  db.prepare("UPDATE produtos SET saldo = 999999999 WHERE id = ?").run(id);
  recusa(() => movimentar(db, bia, pedido(id, { quantidade: 2 })), "invalido", { campo: "quantidade" });
  assert.equal(movimentar(db, bia, pedido(id, { quantidade: 1 })).saldo, 1_000_000_000);
  assert.equal(movimentosNoBanco(db), 2);
});

test("Chave: repetir com os mesmos dados e autor devolve o movimento já feito", (t) => {
  const { db, bia } = preparar(t);
  const { id } = criarProduto(db, produto());
  movimentar(db, bia, pedido(id));
  const saida = pedido(id, { tipo: "saida", quantidade: 10, motivo: "venda" });
  const primeiro = movimentar(db, bia, saida);
  // O saldo já zerou: se a chave não viesse antes do saldo, o segundo clique seria recusado.
  assert.deepEqual(movimentar(db, bia, saida), { ...primeiro, repetido: true });
  movimentar(db, bia, pedido(id, { quantidade: 3 }));
  assert.deepEqual(movimentar(db, bia, { ...saida, motivo: " venda " }), { ...primeiro, saldo: 3, repetido: true });
  assert.equal(movimentosNoBanco(db), 3);
});

test("Chave: repetir vale também com metade de um emoji no motivo", (t) => {
  const { db, bia } = preparar(t);
  const { id } = criarProduto(db, produto());
  const entrada = pedido(id, { motivo: "ok \ud83d" });
  const primeiro = movimentar(db, bia, entrada);
  assert.doesNotThrow(() => assert.deepEqual(movimentar(db, bia, entrada), { ...primeiro, repetido: true }));
});

test("Chave: com dados ou autor diferentes é recusada", (t) => {
  const { db, admin, bia } = preparar(t);
  const { id } = criarProduto(db, produto());
  const outro = criarProduto(db, produto({ sku: "PAR-2" }));
  const primeiro = pedido(id, { motivo: "compra" });
  movimentar(db, bia, primeiro);
  for (const diferente of [{ produtoId: outro.id }, { tipo: "saida" }, { quantidade: 9 }, { motivo: "" }]) {
    recusa(() => movimentar(db, bia, { ...primeiro, ...diferente }), "chave-repetida");
  }
  recusa(() => movimentar(db, admin, primeiro), "chave-repetida");
  assert.equal(acharProduto(db, id).saldo, 10);
  assert.equal(movimentosNoBanco(db), 1);
});

test("Estorno: cria o movimento contrário, uma vez só, e não se estorna", (t) => {
  const { db, bia } = preparar(t);
  const { id } = criarProduto(db, produto());
  const entrada = movimentar(db, bia, pedido(id)).movimento;
  const saida = movimentar(db, bia, pedido(id, { tipo: "saida", quantidade: 4 })).movimento;
  const { movimento, saldo } = estornar(db, bia, saida.id);
  assert.equal(saldo, 10);
  assert.deepEqual(movimento, { id: movimento.id, produtoId: id, tipo: "entrada", quantidade: 4, motivo: "Estorno do movimento " + saida.id, autor: bia.nome, autorId: bia.id, criadoEm: movimento.criadoEm, estornoDe: saida.id, estornado: false });
  recusa(() => estornar(db, bia, saida.id), "ja-estornado");
  recusa(() => estornar(db, bia, movimento.id), "estorno-de-estorno");
  recusa(() => estornar(db, bia, 999), "nao-encontrado");
  assert.equal(estornar(db, bia, entrada.id).saldo, 0);
  assert.deepEqual(listarMovimentos(db, id).itens.map((m) => [m.id, m.estornado]), [[4, false], [3, false], [2, true], [1, true]]);
});

test("Estorno: operador só o que ele fez; admin, qualquer um", (t) => {
  const { db, admin, bia, caio } = preparar(t);
  const { id } = criarProduto(db, produto());
  const { movimento } = movimentar(db, bia, pedido(id));
  recusa(() => estornar(db, caio, movimento.id), "proibido");
  assert.equal(acharProduto(db, id).saldo, 10);
  assert.equal(estornar(db, admin, movimento.id).movimento.autorId, admin.id);
});

test("Estorno: em produto arquivado, nada é encontrado, seja qual for o dono ou a situação", (t) => {
  const { db, bia, caio } = preparar(t);
  const { id } = criarProduto(db, produto());
  const entrada = movimentar(db, bia, pedido(id)).movimento;
  const estorno = estornar(db, bia, entrada.id).movimento;
  arquivarProduto(db, id);
  const codigos = ([[bia, entrada], [bia, estorno], [caio, entrada]] as const).map(([autor, { id }]) => {
    try {
      estornar(db, autor, id);
      return "ok";
    } catch (erro) {
      return erro instanceof ErroDeRegra ? erro.codigo : String(erro);
    }
  });
  assert.deepEqual(codigos, ["nao-encontrado", "nao-encontrado", "nao-encontrado"]);
});

test("Estorno: respeita o saldo nos dois sentidos", (t) => {
  const { db, bia } = preparar(t);
  const { id } = criarProduto(db, produto());
  const entrada = movimentar(db, bia, pedido(id)).movimento;
  const saida = movimentar(db, bia, pedido(id, { tipo: "saida", quantidade: 4 })).movimento;
  recusa(() => estornar(db, bia, entrada.id), "saldo-insuficiente", { mensagem: /\b6\b/ });
  db.prepare("UPDATE produtos SET saldo = 1000000000 WHERE id = ?").run(id);
  recusa(() => estornar(db, bia, saida.id), "invalido");
  assert.equal(movimentosNoBanco(db), 2);
});

test("Estorno: a chave gerada não é uma que alguém consiga enviar", (t) => {
  const { db, bia } = preparar(t);
  const { id } = criarProduto(db, produto());
  estornar(db, bia, movimentar(db, bia, pedido(id)).movimento.id);
  const chave = db.prepare("SELECT chave FROM movimentos WHERE estorno_de IS NOT NULL").get()?.chave;
  recusa(() => movimentar(db, bia, pedido(id, { chave })), "invalido", { campo: "chave" });
});

test("Estoque baixo: mínimo maior que zero e saldo até o mínimo", (t) => {
  const { db, bia } = preparar(t);
  for (const [sku, minimo, saldo] of [["SEM-MINIMO", 0, 0], ["ABAIXO", 5, 4], ["NO-MINIMO", 5, 5], ["ACIMA", 5, 6], ["ZERADO", 1, 0]] as const) {
    const { id } = criarProduto(db, produto({ sku, nome: sku, minimo }));
    if (saldo > 0) movimentar(db, bia, pedido(id, { quantidade: saldo }));
  }
  const skus = (filtro: Parameters<typeof listarProdutos>[1]) => listarProdutos(db, filtro).itens.map((p) => p.sku);
  assert.deepEqual(skus({ situacao: "baixo" }), ["ABAIXO", "NO-MINIMO", "ZERADO"]);
  assert.deepEqual(skus({ situacao: "baixo", busca: "minimo" }), ["NO-MINIMO"]);
  assert.equal(listarProdutos(db, { situacao: "baixo" }).total, 3);
  assert.equal(listarProdutos(db, { situacao: "todos" }).total, 5);
});

test("Listas: 20 por página; fora do alcance vem vazia com o total certo", (t) => {
  const { db, bia } = preparar(t);
  for (let i = 45; i >= 1; i--) criarProduto(db, produto({ sku: "P" + i, nome: (i % 2 ? "item " : "ITEM ") + String(i).padStart(2, "0") }));
  const primeira = listarProdutos(db, {});
  assert.deepEqual({ ...primeira, itens: primeira.itens.map((p) => p.sku) }, { itens: Array.from({ length: 20 }, (_, i) => "P" + (i + 1)), total: 45, pagina: 1, porPagina: 20 });
  assert.deepEqual(listarProdutos(db, { pagina: 3 }).itens.map((p) => p.sku), ["P41", "P42", "P43", "P44", "P45"]);
  const { id } = primeira.itens[0]!;
  for (let i = 0; i < 21; i++) movimentar(db, bia, pedido(id));
  const movimentos = listarMovimentos(db, id);
  assert.deepEqual({ ...movimentos, itens: movimentos.itens.map((m) => m.id) }, { itens: Array.from({ length: 20 }, (_, i) => 21 - i), total: 21, pagina: 1, porPagina: 20 });
  assert.deepEqual(listarMovimentos(db, id, 2).itens.map((m) => m.id), [1]);
  for (const pagina of [4, Number.MAX_SAFE_INTEGER]) {
    assert.deepEqual(listarProdutos(db, { pagina }), { itens: [], total: 45, pagina, porPagina: 20 });
    assert.deepEqual(listarMovimentos(db, id, pagina), { itens: [], total: 21, pagina, porPagina: 20 });
  }
  for (const pagina of [0, -1, 1.5, NaN]) {
    recusa(() => listarProdutos(db, { pagina }), "invalido", { campo: "pagina" });
    recusa(() => listarMovimentos(db, id, pagina), "invalido", { campo: "pagina" });
  }
  recusa(() => listarProdutos(db, { situacao: "outra" as "baixo" }), "invalido", { campo: "situacao" });
  recusa(() => listarProdutos(db, { busca: 1 as unknown as string }), "invalido", { campo: "busca" });
  recusa(() => listarMovimentos(db, 999), "nao-encontrado");
});

test("Listas: por nome, com acento e maiúscula no lugar certo, também depois de editar", (t) => {
  const { db } = preparar(t);
  // SKU e ordem de criação contrariam a ordem dos nomes: a lista não acerta por acaso.
  const nomes = ["Zinco", "óleo", "Água mineral", "Água", "abraço", "Éter", "ABRAÇADEIRA", "elo"];
  const criados = nomes.map((nome, i) => criarProduto(db, produto({ sku: "S" + i, nome })));
  const lista = (filtro = {}) => listarProdutos(db, filtro).itens.map((p) => p.nome);
  const ordem = ["ABRAÇADEIRA", "abraço", "Água", "Água mineral", "elo", "Éter", "óleo", "Zinco"];
  assert.deepEqual(lista(), ordem);
  assert.deepEqual(lista({ situacao: "baixo" }), ordem);
  assert.deepEqual(lista({ busca: "a" }), ["ABRAÇADEIRA", "abraço", "Água", "Água mineral"]);
  mudarProduto(db, criados[0]!.id, mudanca({ nome: "Ácido" }));
  assert.deepEqual(lista(), ["ABRAÇADEIRA", "abraço", "Ácido", "Água", "Água mineral", "elo", "Éter", "óleo"]);
});

test("Busca: olha SKU e nome, ignora maiúsculas e acentos, e trata % e _ como texto", (t) => {
  const { db } = preparar(t);
  const { id } = criarProduto(db, produto({ sku: "cx_10", nome: "Caixa de Papelão 50%" }));
  criarProduto(db, produto({ sku: "CXA10", nome: "Cola 500 ml" }));
  const achar = (busca: string) => listarProdutos(db, { busca }).itens.map((p) => p.sku);
  for (const busca of ["PAPELAO", "papelão", "papela\u0303o", "Cx_1", "50%", " caixa  de "]) assert.deepEqual(achar(busca), ["CX_10"], busca);
  assert.deepEqual(achar("cx"), ["CX_10", "CXA10"]);
  assert.deepEqual(achar("  "), ["CX_10", "CXA10"]);
  assert.deepEqual(achar("%_"), []);
  for (const emenda of ["10 caixa", "50% cx"]) assert.deepEqual(achar(emenda), [], "a busca não junta SKU com nome");
  mudarProduto(db, id, mudanca({ nome: "Maçã" }));
  assert.deepEqual(achar("papelao"), []);
  assert.deepEqual(achar("MACA"), ["CX_10"]);
  assert.deepEqual(achar("cx_"), ["CX_10"]);
});

test("Corrida: dois processos tirando do mesmo saldo não passam dele", async (t) => {
  const pasta = mkdtempSync(join(tmpdir(), "estoque-corrida-"));
  const arquivo = join(pasta, "estoque.db");
  const { db, bia } = preparar(t, arquivo);
  // Depois de preparar(), que fecha o banco: o Windows não apaga arquivo em uso.
  t.after(() => rmSync(pasta, { recursive: true, force: true }));
  const { id } = criarProduto(db, produto());
  movimentar(db, bia, pedido(id, { quantidade: 80 }));
  const codigo = `
    const [conexao, movimentos, arquivo, nome, autor, produtoId] = process.argv.slice(1);
    const { abrirBanco } = await import(conexao);
    const { movimentar } = await import(movimentos);
    const db = abrirBanco(arquivo);
    process.stdout.write("pronto");
    await new Promise((ir) => process.stdin.once("data", ir));
    const resultado = { feitas: 0, recusas: [] };
    for (let i = 0; i < 60; i++) {
      try {
        movimentar(db, JSON.parse(autor), { produtoId: Number(produtoId), tipo: "saida", quantidade: 1, motivo: "", chave: nome + "-" + String(i).padStart(8, "0") });
        resultado.feitas++;
      } catch (erro) { resultado.recusas.push(erro.codigo ?? String(erro)); }
    }
    db.close();
    process.stdout.write(JSON.stringify(resultado));
    process.stdin.destroy();`;
  const endereco = (caminho: string) => pathToFileURL(join(import.meta.dirname, caminho)).href;
  const iniciar = (nome: string) => {
    const filho = spawn(process.execPath, ["--input-type=module", "-e", codigo, endereco("../src/banco/conexao.ts"), endereco("../src/regras/movimentos.ts"), arquivo, nome, JSON.stringify(bia), String(id)]);
    let saida = "", erros = "";
    filho.stderr.setEncoding("utf8").on("data", (d: string) => { erros += d; });
    const fim = new Promise<{ feitas: number; recusas: string[] }>((resolver, recusar) => {
      filho.on("error", recusar).on("close", (c) => (c === 0 ? resolver(JSON.parse(saida.slice("pronto".length))) : recusar(new Error(erros))));
    });
    const pronto = new Promise<void>((resolver) => {
      filho.stdout.setEncoding("utf8").on("data", (d: string) => { saida += d; if (saida.startsWith("pronto")) resolver(); });
    });
    return { filho, fim, pronto: Promise.race([pronto, fim]) };
  };
  const processos = [iniciar("processo-a"), iniciar("processo-b")];
  // Só larga quando os dois já abriram o banco; senão um terminaria antes de o outro começar.
  await Promise.all(processos.map((p) => p.pronto));
  for (const p of processos) p.filho.stdin.write("ja");
  const resultados = await Promise.all(processos.map((p) => p.fim));
  assert.equal(resultados.reduce((soma, r) => soma + r.feitas, 0), 80);
  assert.deepEqual(resultados.flatMap((r) => r.recusas), Array(40).fill("saldo-insuficiente"));
  assert.equal(acharProduto(db, id).saldo, 0);
  assert.equal(movimentosNoBanco(db), 81);
});
