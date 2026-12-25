// As rotas novas de protocolos/api.md: saúde, importação, painel e reposição.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { test, type TestContext } from "node:test";
import { criarServidor } from "../src/api/servidor.ts";
import { abrirBanco } from "../src/banco/conexao.ts";
import { criarProduto } from "../src/regras/produtos.ts";
import { criarUsuario } from "../src/regras/usuarios.ts";
import type { Importacao, ItemDeReposicao, Pagina, Painel, PeriodoDeReposicao, ResultadoDaLinha } from "../src/tipos.ts";

// Sorteada a cada execução: nenhuma senha fica escrita no código.
const SENHA = randomBytes(12).toString("hex");

interface Resposta { status: number; texto: string; json: unknown; cookie: string }

async function chamar(base: string, metodo: string, caminho: string, cookie = "", dados?: unknown): Promise<Resposta> {
  const corpo = dados === undefined ? {} : { body: JSON.stringify(dados) };
  const r = await fetch(base + caminho, { method: metodo, headers: { cookie, ...(dados === undefined ? {} : { "content-type": "application/json" }) }, ...corpo });
  const texto = await r.text();
  return { status: r.status, texto, json: texto === "" ? undefined : JSON.parse(texto), cookie: r.headers.get("set-cookie")?.split(";")[0] ?? "" };
}

const corpo = <T>({ json }: Resposta): T => json as T;

async function preparar(t: TestContext, { permitirLog = false }: { permitirLog?: boolean } = {}) {
  const db = abrirBanco(":memory:");
  const pessoas = {
    ana: await criarUsuario(db, { usuario: "ana", nome: "Ana", papel: "admin", senha: SENHA }),
    beto: await criarUsuario(db, { usuario: "beto", nome: "Beto", papel: "operador", senha: SENHA }),
  };
  const log: string[] = [];
  const servidor = criarServidor(db, { registrar: (linha) => log.push(linha) });
  servidor.listen(0, "127.0.0.1");
  await once(servidor, "listening");
  t.after(async () => {
    servidor.closeAllConnections();
    await new Promise((pronto) => servidor.close(pronto));
    if (db.isOpen) db.close();
    if (!permitirLog) assert.deepEqual(log, []);
  });
  const base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  const como = async (usuario: keyof typeof pessoas) => {
    const { status, cookie } = await chamar(base, "POST", "/api/entrar", "", { usuario, senha: SENHA });
    assert.equal(status, 200);
    return (metodo: string, caminho: string, dados?: unknown) => chamar(base, metodo, caminho, cookie, dados);
  };
  return { db, base, pessoas, como, log };
}

function conferirErro(r: Resposta, status: number, codigo: string, campo?: string) {
  assert.equal(r.status, status, r.texto);
  assert.ok(r.json !== null && typeof r.json === "object", r.texto);
  assert.deepEqual(Object.keys(r.json as Record<string, unknown>), ["erro"], r.texto);
  const erro = (r.json as { erro: Record<string, unknown> }).erro;
  assert.equal(erro.codigo, codigo, r.texto);
  assert.equal(erro.campo, campo, r.texto);
  assert.ok(typeof erro.mensagem === "string" && erro.mensagem.length > 0);
  assert.deepEqual(Object.keys(erro).sort(), campo === undefined ? ["codigo", "mensagem"] : ["campo", "codigo", "mensagem"]);
}

test("AP1/SG7: as oito rotas novas pedem sessão; as de admin recusam operador", async (t) => {
  const { base, como } = await preparar(t);
  const [ana, beto] = [await como("ana"), await como("beto")];
  const deAdmin = [
    ["GET", "/api/importacoes"],
    ["POST", "/api/importacoes"],
    ["POST", "/api/importacoes/ensaio"],
    ["POST", "/api/importacoes/1/linhas"],
    ["POST", "/api/importacoes/1/desfazer"],
  ] as const;
  const deOperador = [
    ["GET", "/api/painel"],
    ["GET", "/api/reposicao"],
    ["GET", "/api/reposicao/inteira"],
  ] as const;
  for (const [metodo, caminho] of [...deAdmin, ...deOperador]) conferirErro(await chamar(base, metodo, caminho), 401, "sem-sessao");
  for (const [metodo, caminho] of deAdmin) conferirErro(await beto(metodo, caminho), 403, "proibido");
  for (const [metodo, caminho] of deOperador) assert.equal((await beto(metodo, caminho)).status, 200, caminho);
  for (const [metodo, caminho] of deOperador) assert.equal((await ana(metodo, caminho)).status, 200, `admin em ${caminho}`);
});

test("importação: ensaio não grava; criar 201/200 só com importacao; linhas e desfazer", async (t) => {
  const { db, pessoas, como } = await preparar(t);
  const ana = await como("ana");
  const linhas = [
    { linha: 2, sku: "PAR-1", nome: "Parafuso", unidade: "un", minimo: 5, saldo: 12 },
    { linha: 3, sku: "POR-2", nome: "Porca", unidade: "cx", minimo: 0, saldo: 0 },
  ];
  const esperados: ResultadoDaLinha[] = [
    { linha: 2, resultado: "gravada", motivo: null },
    { linha: 3, resultado: "gravada", motivo: null },
  ];

  const ensaio = await ana("POST", "/api/importacoes/ensaio", { linhas });
  assert.equal(ensaio.status, 200, ensaio.texto);
  assert.deepEqual(ensaio.json, { resultados: esperados });
  assert.equal(db.prepare("SELECT count(*) AS n FROM importacoes").get()?.n, 0);
  assert.equal(db.prepare("SELECT count(*) AS n FROM produtos").get()?.n, 0);

  const criada = await ana("POST", "/api/importacoes", { arquivo: "planilha.xlsx", chave: "imp-00001" });
  assert.equal(criada.status, 201, criada.texto);
  const { importacao } = corpo<{ importacao: Importacao }>(criada);
  assert.deepEqual(Object.keys(corpo<Record<string, unknown>>(criada)), ["importacao"]);
  assert.deepEqual(importacao, {
    id: importacao.id, arquivo: "planilha.xlsx", autor: pessoas.ana.nome, criadaEm: importacao.criadaEm,
    desfeitaEm: null, gravadas: 0, puladas: 0, recusadas: 0, unidades: 0,
  });
  assert.ok(!Number.isNaN(Date.parse(importacao.criadaEm)));

  const repetida = await ana("POST", "/api/importacoes", { arquivo: "planilha.xlsx", chave: "imp-00001" });
  assert.deepEqual([repetida.status, repetida.json], [200, criada.json]);
  conferirErro(await ana("POST", "/api/importacoes", { arquivo: "outra.xlsx", chave: "imp-00001" }), 409, "chave-repetida", "chave");

  const comLinhas = await ana("POST", `/api/importacoes/${importacao.id}/linhas`, { linhas });
  assert.equal(comLinhas.status, 200, comLinhas.texto);
  const resultadoDaLinhas = corpo<{ resultados: ResultadoDaLinha[]; importacao: Importacao }>(comLinhas);
  assert.deepEqual(Object.keys(resultadoDaLinhas).sort(), ["importacao", "resultados"]);
  assert.deepEqual(resultadoDaLinhas.resultados, esperados);
  assert.deepEqual({ ...resultadoDaLinhas.importacao, criadaEm: importacao.criadaEm, desfeitaEm: null }, {
    ...importacao, gravadas: 2, puladas: 0, recusadas: 0, unidades: 12,
  });

  const lista = await ana("GET", "/api/importacoes");
  assert.equal(lista.status, 200, lista.texto);
  const pagina = corpo<Pagina<Importacao>>(lista);
  assert.deepEqual([pagina.total, pagina.pagina, pagina.porPagina, pagina.itens.map((i) => i.id)], [1, 1, 20, [importacao.id]]);

  const desfeita = await ana("POST", `/api/importacoes/${importacao.id}/desfazer`);
  assert.equal(desfeita.status, 200, desfeita.texto);
  const feito = corpo<{ importacao: Importacao; desfeitos: number; mantidos: string[] }>(desfeita);
  assert.deepEqual(Object.keys(feito).sort(), ["desfeitos", "importacao", "mantidos"]);
  assert.deepEqual([feito.desfeitos, feito.mantidos], [2, []]);
  assert.notEqual(feito.importacao.desfeitaEm, null);

  conferirErro(await ana("POST", `/api/importacoes/${importacao.id}/desfazer`), 409, "ja-desfeita");
  conferirErro(await ana("POST", "/api/importacoes/99/linhas", { linhas }), 404, "nao-encontrado");
});

test("reposição: padrão 30 dias, aceita 90 e pagina; inteira traz itens e período", async (t) => {
  const { db, como } = await preparar(t);
  criarProduto(db, { sku: "PAR-1", nome: "Parafuso", unidade: "un", minimo: 5 });
  const [ana, beto] = [await como("ana"), await como("beto")];
  const padrao = await beto("GET", "/api/reposicao");
  assert.equal(padrao.status, 200, padrao.texto);
  const p = corpo<Pagina<ItemDeReposicao> & PeriodoDeReposicao>(padrao);
  assert.deepEqual([p.total, p.pagina, p.porPagina, p.dias, p.itens.map((i) => i.sku)], [1, 1, 20, 30, ["PAR-1"]]);
  assert.match(p.de, /^\d{4}-\d{2}-\d{2}$/);
  assert.match(p.ate, /^\d{4}-\d{2}-\d{2}$/);

  const noventa = await beto("GET", "/api/reposicao?dias=90&pagina=2");
  assert.equal(noventa.status, 200, noventa.texto);
  const n = corpo<Pagina<ItemDeReposicao> & PeriodoDeReposicao>(noventa);
  assert.deepEqual([n.dias, n.pagina, n.itens], [90, 2, []]);

  const inteira = await beto("GET", "/api/reposicao/inteira?dias=90");
  assert.equal(inteira.status, 200, inteira.texto);
  const i = corpo<{ itens: ItemDeReposicao[] } & PeriodoDeReposicao>(inteira);
  assert.deepEqual([i.itens.map((item) => item.sku), i.dias], [["PAR-1"], 90]);
  assert.match(i.de, /^\d{4}-\d{2}-\d{2}$/);
  assert.match(i.ate, /^\d{4}-\d{2}-\d{2}$/);

  assert.equal((await ana("GET", "/api/reposicao")).status, 200);
});

test("painel: 200 como operador com o Painel, 401 sem sessão e 400 com parâmetro a mais", async (t) => {
  const { base, como } = await preparar(t);
  const [ana, beto] = [await como("ana"), await como("beto")];
  for (const quem of [beto, ana]) {
    const resposta = await quem("GET", "/api/painel");
    assert.equal(resposta.status, 200, resposta.texto);
    const painel = corpo<Painel>(resposta);
    assert.deepEqual(Object.keys(painel).sort(), ["ate", "baixos", "de", "dias", "entradas", "entradasAntes", "porDia", "produtos", "saidas", "saidasAntes"]);
    assert.deepEqual([painel.dias, painel.porDia.length, painel.produtos, painel.entradas, painel.saidas], [30, 30, 0, 0, 0]);
  }
  conferirErro(await chamar(base, "GET", "/api/painel"), 401, "sem-sessao");
  conferirErro(await beto("GET", "/api/painel?extra=1"), 400, "invalido", "extra");
  conferirErro(await beto("GET", "/api/painel?pagina=1"), 400, "invalido", "pagina");
});

test("AP5: consulta inválida é 400; dias e página só aceitam algarismos, e parâmetro desconhecido é recusado", async (t) => {
  const { como } = await preparar(t);
  const [ana, beto] = [await como("ana"), await como("beto")];

  for (const pagina of ["0", "-1", "1.5", "abc", "1e3", "0x1", "%201", "", "99999999999999999999"]) {
    conferirErro(await ana("GET", `/api/importacoes?pagina=${pagina}`), 400, "invalido", "pagina");
  }

  for (const caminho of ["/api/reposicao", "/api/reposicao/inteira"]) {
    for (const dias of ["0", "29", "45", "91", "-30", "30.0", "abc", "1e1", "0x1e", "", "%2030", "99999999999999999999"]) {
      conferirErro(await beto("GET", `${caminho}?dias=${dias}`), 400, "invalido", "dias");
    }
    conferirErro(await beto("GET", `${caminho}?extra=1`), 400, "invalido", "extra");
  }
  for (const pagina of ["0", "-1", "1.5", "abc", "1e3", "0x1", "", "99999999999999999999"]) {
    conferirErro(await beto("GET", `/api/reposicao?pagina=${pagina}`), 400, "invalido", "pagina");
  }
  conferirErro(await beto("GET", "/api/reposicao/inteira?pagina=1"), 400, "invalido", "pagina");
  conferirErro(await ana("GET", "/api/importacoes?pagina=1&extra=1"), 400, "invalido", "extra");
});

test("saúde: 200 com o banco aberto; 503 indisponivel com o banco fechado, causa só no log", async (t) => {
  const { db, base, log } = await preparar(t, { permitirLog: true });
  const aberto = await chamar(base, "GET", "/api/saude");
  assert.deepEqual([aberto.status, aberto.json], [200, { ok: true }]);
  assert.deepEqual(log, []);

  db.close();
  const fechado = await chamar(base, "GET", "/api/saude");
  assert.deepEqual([fechado.status, fechado.json], [503, { erro: { codigo: "indisponivel", mensagem: "O sistema não está conseguindo ler os dados." } }]);
  assert.deepEqual(Object.keys(corpo<Record<string, unknown>>(fechado)), ["erro"]);
  assert.equal(log.length, 1);
  assert.match(log[0] ?? "", /GET \/api\/saude .*database is not open/);
  assert.ok(!fechado.texto.includes("database is not open"));
});
