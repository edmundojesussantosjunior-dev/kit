// AP1 a AP7 (protocolos/api.md) e SG2, SG4 a SG9 e SG11 (protocolos/seguranca.md), com servidor de verdade.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { request, type IncomingHttpHeaders, type ServerResponse } from "node:http";
import { connect, type AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { setImmediate as proximaVolta } from "node:timers/promises";
import { setFlagsFromString } from "node:v8";
import { runInNewContext } from "node:vm";
import { rotas } from "../src/api/rotas.ts";
import { criarServidor, rotasDeAcesso } from "../src/api/servidor.ts";
import { abrirBanco } from "../src/banco/conexao.ts";
import { ErroDeRegra, type CodigoDeErro } from "../src/erros.ts";
import { criarUsuario, mudarUsuario, usuarioDaSessao } from "../src/regras/usuarios.ts";

// Sorteadas a cada execução: nenhuma senha fica escrita no código.
const SENHA = randomBytes(12).toString("hex");
const NOVA = randomBytes(12).toString("hex");
const JSON_ = { "content-type": "application/json" };
const LIMITE = 64 * 1024;

// Rotas só deste arquivo, para provar o que vale para qualquer rota sem depender das do estoque.
const recebidos: unknown[] = [];
rotas.push(
  { metodo: "GET", caminho: "/api/teste/:id", quem: "operador", atender: ({ id, usuario }) => ({ status: 200, corpo: { id, quem: usuario.usuario } }) },
  { metodo: "POST", caminho: "/api/teste", quem: "admin", atender: ({ corpo }) => { recebidos.push(corpo); return { status: 201, corpo: { ok: true } }; } },
  { metodo: "GET", caminho: "/api/recusa", quem: "publica", atender: ({ consulta }) => { throw new ErroDeRegra(consulta.get("codigo") as CodigoDeErro, "Recusado.", "campo", 7); } },
  { metodo: "POST", caminho: "/api/defeito", quem: "operador", atender: async () => { throw new Error("detalhe interno"); } },
);

interface Resposta { status: number; cabecalhos: IncomingHttpHeaders; texto: string; json: any }
interface Opcoes { cabecalhos?: Record<string, string>; corpo?: string | Buffer; aosPedacos?: boolean }

async function preparar(t: TestContext, pastaWeb?: string) {
  // Um teste que falhou antes de esvaziar a lista não pode derrubar os seguintes.
  recebidos.length = 0;
  const db = abrirBanco(":memory:");
  const ana = await criarUsuario(db, { usuario: "ana", nome: "Ana", papel: "admin", senha: SENHA });
  const beto = await criarUsuario(db, { usuario: "beto", nome: "Beto", papel: "operador", senha: SENHA });
  const log: string[] = [];
  const servidor = criarServidor(db, { registrar: (linha) => log.push(linha), ...(pastaWeb === undefined ? {} : { pastaWeb }) });
  servidor.listen(0, "127.0.0.1");
  await once(servidor, "listening");
  t.after(async () => {
    servidor.closeAllConnections();
    await new Promise((pronto) => servidor.close(pronto));
    if (db.isOpen) db.close();
  });
  const { port } = servidor.address() as AddressInfo;

  // http.request e não fetch: fetch arruma o caminho ("..", "\") antes de enviar.
  const pedir = (metodo: string, caminho: string, { cabecalhos = {}, corpo, aosPedacos = false }: Opcoes = {}) => new Promise<Resposta>((resolver, recusar) => {
    const tamanho: Record<string, string> = corpo === undefined || aosPedacos ? {} : { "content-length": String(Buffer.byteLength(corpo)) };
    const pedido = request({ host: "127.0.0.1", port, method: metodo, path: caminho, agent: false, headers: { ...tamanho, ...cabecalhos } }, async (res) => {
      const partes: Buffer[] = [];
      for await (const parte of res) partes.push(parte);
      const texto = Buffer.concat(partes).toString();
      const json = String(res.headers["content-type"]).startsWith("application/json") && texto !== "" ? JSON.parse(texto) : undefined;
      resolver({ status: res.statusCode ?? 0, cabecalhos: res.headers, texto, json });
    });
    pedido.on("error", recusar);
    if (aosPedacos) pedido.write(corpo);
    pedido.end(aosPedacos ? undefined : corpo);
  });
  const enviar = (caminho: string, dados: unknown, cookie = "", metodo = "POST") => pedir(metodo, caminho, { cabecalhos: { ...JSON_, cookie }, corpo: JSON.stringify(dados) });
  const entrar = async (usuario: string, senha = SENHA) => {
    const r = await enviar("/api/entrar", { usuario, senha });
    assert.equal(r.status, 200, r.texto);
    return String(r.cabecalhos["set-cookie"]?.[0]).split(";")[0] ?? "";
  };
  return { db, ana, beto, log, servidor, port, pedir, enviar, entrar };
}

function conferirErro(r: Resposta, status: number, codigo: string, campo?: string) {
  assert.equal(r.status, status, r.texto);
  assert.deepEqual(Object.keys(r.json), ["erro"]);
  const { mensagem, ...resto } = r.json.erro;
  assert.deepEqual(resto, campo === undefined ? { codigo } : { codigo, campo });
  assert.ok(typeof mensagem === "string" && mensagem.length > 0);
  conferirCabecalhos(r);
  assert.equal(r.cabecalhos["cache-control"], "no-store");
}

function conferirCabecalhos(r: Resposta) {
  assert.equal(r.cabecalhos["content-security-policy"], "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  assert.equal(r.cabecalhos["x-content-type-options"], "nosniff");
  assert.equal(r.cabecalhos["referrer-policy"], "no-referrer");
}

test("AP1/SG7: toda rota não pública pede sessão, e as de admin recusam operador", async (t) => {
  const { pedir, entrar } = await preparar(t);
  assert.deepEqual(rotasDeAcesso.map(({ metodo, caminho, quem }) => `${metodo} ${caminho} ${quem}`),
    ["POST /api/entrar publica", "POST /api/sair operador", "GET /api/eu operador", "GET /api/saude publica", "POST /api/senha operador"]);
  const beto = await entrar("beto");
  for (const { metodo, caminho, quem } of [...rotasDeAcesso, ...rotas]) {
    if (quem === "publica") continue;
    const url = caminho.replace(":id", "1");
    conferirErro(await pedir(metodo, url), 401, "sem-sessao");
    conferirErro(await pedir(metodo, url, { cabecalhos: { cookie: "sessao=inventada" } }), 401, "sem-sessao");
    if (quem === "admin") conferirErro(await pedir(metodo, url, { cabecalhos: { cookie: beto } }), 403, "proibido");
  }
  assert.deepEqual(recebidos, []);
});

test("AP1: admin também usa rota de operador, e a rota recebe corpo, id e pessoa", async (t) => {
  const { pedir, enviar, entrar } = await preparar(t);
  const ana = await entrar("ana");
  assert.deepEqual((await pedir("GET", "/api/teste/12", { cabecalhos: { cookie: `outro=1; ${ana}` } })).json, { id: 12, quem: "ana" });
  assert.equal((await enviar("/api/teste", { a: "ção" }, ana)).status, 201);
  assert.deepEqual(recebidos.splice(0), [{ a: "ção" }]);
  conferirErro(await pedir("GET", "/api/eu", { cabecalhos: { cookie: `x${ana}` } }), 401, "sem-sessao");
});

test("AP2/AP5: 404 e 405 no formato combinado", async (t) => {
  const { pedir, entrar } = await preparar(t);
  const cabecalhos = { cookie: await entrar("beto") };
  for (const caminho of ["/api", "/api/", "/api/nada", "/api/eu/", "/nada", "//api/eu"]) conferirErro(await pedir("GET", caminho), 404, "nao-encontrado");
  for (const id of ["0", "-1", "1.5", "01", "abc", "%31", "1e3", "", "99999999999999999999"]) conferirErro(await pedir("GET", `/api/teste/${id}`, { cabecalhos }), 404, "nao-encontrado");
  const r = await pedir("DELETE", "/api/eu", { cabecalhos });
  conferirErro(r, 405, "metodo");
  assert.equal(r.cabecalhos.allow, "GET");
});

test("AP2/SG8: Expect desconhecido não muda a resposta", async (t) => {
  const { pedir } = await preparar(t);
  conferirErro(await pedir("GET", "/api/eu", { cabecalhos: { expect: "xpto" } }), 401, "sem-sessao");
});

test("SG8: o envio tem 5 minutos para terminar", async (t) => {
  const { servidor } = await preparar(t);
  assert.equal(servidor.requestTimeout, 5 * 60_000);
});

test("AP3: corpo só em JSON válido, até 64 KB", async (t) => {
  const { pedir, entrar } = await preparar(t);
  const cookie = await entrar("ana");
  const enviar = (corpo: string | Buffer, tipo: string | undefined = "application/json", aosPedacos = false) =>
    pedir("POST", "/api/teste", { cabecalhos: { cookie, ...(tipo === "" ? {} : { "content-type": tipo }) }, corpo, aosPedacos });
  for (const tipo of ["", "text/plain", "application/x-www-form-urlencoded", "application/jsonp", "text/plain; application/json"]) conferirErro(await enviar("{}", tipo), 415, "tipo-de-conteudo");
  assert.equal((await enviar("{}", "Application/JSON; charset=utf-8")).status, 201);
  for (const ruim of ["{", "{'a':1}", Buffer.from([0x22, 0xff, 0x22])]) conferirErro(await enviar(ruim), 400, "invalido");
  const deTamanho = (n: number) => JSON.stringify("a".repeat(n - 2));
  for (const aosPedacos of [false, true]) {
    assert.equal((await enviar(deTamanho(LIMITE), undefined, aosPedacos)).status, 201);
    conferirErro(await enviar(deTamanho(LIMITE + 1), undefined, aosPedacos), 413, "grande-demais");
    conferirErro(await enviar(deTamanho(3_000_000), undefined, aosPedacos), 413, "grande-demais");
  }
  assert.equal(recebidos.splice(0).length, 3);
  // Sem corpo, quem recusa é a regra.
  conferirErro(await pedir("POST", "/api/entrar"), 400, "invalido");
});

test("AP3: o corpo grande demais só é recusado quando o envio termina", async (t) => {
  const { port, servidor, entrar } = await preparar(t);
  const cookie = await entrar("ana");
  const passouDoLimite = new Promise<ServerResponse>((pronto) => servidor.once("request", (req, res) => {
    let total = 0;
    req.on("data", (parte: Buffer) => {
      total += parte.length;
      if (total > LIMITE) setImmediate(pronto, res);
    });
  }));
  const pedido = request({ host: "127.0.0.1", port, method: "POST", path: "/api/teste", agent: false, headers: { ...JSON_, cookie } });
  const resposta = once(pedido, "response");
  pedido.write("x".repeat(LIMITE * 2));
  const respondeuAntes = (await passouDoLimite).headersSent;
  pedido.end();
  const [res] = await resposta;
  res.resume();
  assert.deepEqual([respondeuAntes, res.statusCode], [false, 413]);
});

test("AP3: o que passa de 64 KB é descartado, e não guardado até o fim do envio", async (t) => {
  const { port, servidor, entrar } = await preparar(t);
  const cookie = await entrar("ana");
  setFlagsFromString("--expose-gc");
  const coletar = runInNewContext("gc") as () => void;
  const emUso = async () => {
    // Duas vezes: a segunda espera a limpeza que a primeira deixou correndo.
    for (let i = 0; i < 2; i++) { coletar(); await proximaVolta(); }
    const { heapUsed, arrayBuffers } = process.memoryUsage();
    return heapUsed + arrayBuffers;
  };
  const MB = 1024 * 1024;
  const chegouTudo = new Promise<void>((pronto) => servidor.once("request", (req) => {
    let total = 0;
    req.on("data", (parte: Buffer) => { if ((total += parte.length) === 64 * MB) pronto(); });
  }));
  // Um bloco só, reenviado: o que crescer é do servidor.
  const bloco = Buffer.alloc(MB, "x");
  const antes = await emUso();
  const pedido = request({ host: "127.0.0.1", port, method: "POST", path: "/api/teste", agent: false, headers: { ...JSON_, cookie } });
  const resposta = once(pedido, "response");
  for (let i = 0; i < 64; i++) await new Promise((enviado) => pedido.write(bloco, enviado));
  await chegouTudo;
  // Antes do end(): depois dele, até o que foi guardado já pode ser coletado.
  const cresceu = (await emUso()) - antes;
  pedido.end();
  const [res] = await resposta;
  res.resume();
  assert.equal(res.statusCode, 413);
  assert.ok(cresceu < 16 * MB, `${Math.round(cresceu / MB)} MB guardados de 64 MB enviados`);
});

test("AP3: sem sessão o corpo nem é lido, e pedido cortado no meio não vira defeito", async (t) => {
  const { pedir, port, servidor, log } = await preparar(t);
  conferirErro(await pedir("POST", "/api/teste", { corpo: "x".repeat(LIMITE + 1) }), 401, "sem-sessao");
  const chegou = once(servidor, "request");
  const conexao = connect(port, "127.0.0.1");
  conexao.write("POST /api/entrar HTTP/1.1\r\nHost: x\r\nContent-Type: application/json\r\nContent-Length: 50\r\n\r\n{");
  const [req] = await chegou;
  // Sem once(): ele rejeita no "error" que o corte provoca, antes do "close".
  const fechou = new Promise((pronto) => req.on("close", pronto));
  conexao.destroy();
  await fechou;
  await pedir("GET", "/api/nada");
  assert.deepEqual(log, []);
});

test("AP4/SG11: defeito responde 500 genérico e o log não leva senha, cookie nem corpo", async (t) => {
  const { db, log, entrar, enviar } = await preparar(t);
  const cookie = await entrar("ana");
  const segredo = randomBytes(12).toString("hex");
  const r = await enviar("/api/defeito?busca=" + segredo, { segredo }, cookie);
  conferirErro(r, 500, "interno");
  assert.doesNotMatch(r.texto, /detalhe/);
  assert.equal(log.length, 1);
  assert.match(log[0] ?? "", /POST \/api\/defeito[\s\S]*detalhe interno[\s\S]*api\.test\.ts/);
  db.exec("DROP TABLE sessoes");
  conferirErro(await enviar("/api/entrar", { usuario: "ana", senha: SENHA }), 500, "interno");
  conferirErro(await enviar("/api/senha", { atual: SENHA, nova: NOVA }, cookie), 500, "interno");
  assert.equal(log.length, 3);
  for (const proibido of [segredo, SENHA, NOVA, cookie.slice("sessao=".length)]) assert.ok(!log.join("\n").includes(proibido));
});

test("AP6: cada código responde com o status da tabela", async (t) => {
  const { pedir } = await preparar(t);
  const status: Record<CodigoDeErro, number> = {
    "invalido": 400, "credenciais": 401, "sem-sessao": 401, "proibido": 403, "nao-encontrado": 404,
    "sku-repetido": 409, "usuario-repetido": 409, "saldo-insuficiente": 409, "tem-saldo": 409, "ja-estornado": 409,
    "estorno-de-estorno": 409, "versao-antiga": 409, "chave-repetida": 409, "ultimo-admin": 409, "ja-desfeita": 409, "muitas-tentativas": 429,
  };
  for (const [codigo, esperado] of Object.entries(status)) {
    const r = await pedir("GET", `/api/recusa?codigo=${codigo}`);
    conferirErro(r, esperado, codigo, "campo");
    assert.equal(r.cabecalhos["retry-after"], "7");
  }
});

test("a consulta chega inteira, mesmo com outra interrogação dentro", async (t) => {
  const { pedir } = await preparar(t);
  conferirErro(await pedir("GET", "/api/recusa?busca=a?b&codigo=proibido"), 403, "proibido", "campo");
});

test("entrar, eu e sair: cookie protegido, com a mesma validade da sessão (SG4, SG5, AP7)", async (t) => {
  const { db, ana, pedir, enviar } = await preparar(t);
  const r = await enviar("/api/entrar", { usuario: "ana", senha: SENHA });
  assert.equal(r.status, 200);
  assert.deepEqual(r.json, { usuario: ana });
  assert.equal(r.cabecalhos["cache-control"], "no-store");
  conferirCabecalhos(r);
  const [, token = "", validade] = /^sessao=([\w-]{43}); HttpOnly; Secure; SameSite=Strict; Path=\/; Max-Age=(\d+)$/.exec(String(r.cabecalhos["set-cookie"])) ?? [];
  const sessao = db.prepare("SELECT criada_em, expira_em FROM sessoes").get();
  assert.equal(Number(validade) * 1000, Number(sessao?.expira_em) - Date.parse(String(sessao?.criada_em)));

  const cookie = `sessao=${token}`;
  const eu = await pedir("GET", "/api/eu", { cabecalhos: { cookie } });
  assert.deepEqual([eu.status, eu.json], [200, { usuario: ana }]);
  assert.equal(eu.cabecalhos["cache-control"], "no-store");

  const saida = await pedir("POST", "/api/sair", { cabecalhos: { cookie } });
  assert.deepEqual([saida.status, saida.texto], [204, ""]);
  assert.equal(String(saida.cabecalhos["set-cookie"]), "sessao=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0");
  conferirCabecalhos(saida);
  assert.equal(usuarioDaSessao(db, token), undefined);
  conferirErro(await pedir("GET", "/api/eu", { cabecalhos: { cookie } }), 401, "sem-sessao");
});

test("senha: troca, derruba as outras sessões e responde 400 à senha atual errada", async (t) => {
  const { pedir, enviar, entrar } = await preparar(t);
  const [esta, outra] = [await entrar("beto"), await entrar("beto")];
  conferirErro(await enviar("/api/senha", { atual: NOVA, nova: NOVA }, esta), 400, "invalido", "atual");
  const r = await enviar("/api/senha", { atual: SENHA, nova: NOVA }, esta);
  assert.deepEqual([r.status, r.texto], [204, ""]);
  assert.equal((await pedir("GET", "/api/eu", { cabecalhos: { cookie: esta } })).status, 200);
  conferirErro(await pedir("GET", "/api/eu", { cabecalhos: { cookie: outra } }), 401, "sem-sessao");
  conferirErro(await enviar("/api/entrar", { usuario: "beto", senha: SENHA }), 401, "credenciais");
  await entrar("beto", NOVA);
});

test("SG2: senha adivinhada em paralelo para em 10, e a origem é a da conexão", async (t) => {
  const { db, pedir } = await preparar(t);
  const respostas = await Promise.all(Array.from({ length: 40 }, (_, i) => pedir("POST", "/api/entrar", {
    cabecalhos: { ...JSON_, "x-forwarded-for": `10.0.0.${i}`, "forwarded": `for=10.0.0.${i}`, "x-real-ip": `10.0.0.${i}` },
    corpo: JSON.stringify({ usuario: "ana", senha: NOVA }),
  })));
  const barradas = respostas.filter((r) => r.status === 429);
  assert.equal(barradas.length, 30);
  assert.equal(respostas.filter((r) => r.status === 401).length, 10);
  for (const r of barradas) {
    conferirErro(r, 429, "muitas-tentativas");
    const espera = Number(r.cabecalhos["retry-after"]);
    assert.ok(Number.isInteger(espera) && espera > 0 && espera <= 900, String(espera));
  }
  assert.deepEqual(db.prepare("SELECT DISTINCT chave FROM tentativas ORDER BY chave").all().map((l) => l.chave), ["conta:ana", "origem:127.0.0.1"]);
});

test("SG4: quem é inativado enquanto envia o corpo não chega a agir", async (t) => {
  const { db, ana, servidor, port, entrar } = await preparar(t);
  const cookie = await entrar("ana");
  await criarUsuario(db, { usuario: "caio", nome: "Caio", papel: "admin", senha: SENHA });
  const chegou = once(servidor, "request");
  const pedido = request({ host: "127.0.0.1", port, method: "POST", path: "/api/teste", agent: false, headers: { ...JSON_, cookie } });
  pedido.write('{"a":');
  await chegou;
  mudarUsuario(db, ana.id, { nome: "Ana", papel: "admin", ativo: false, versao: 1 });
  pedido.end("1}");
  const [res] = await once(pedido, "response");
  res.resume();
  assert.equal(res.statusCode, 401);
  assert.deepEqual(recebidos, []);
});

test("SG6: pedido que muda algo e vem de outro endereço é recusado", async (t) => {
  const { port, pedir, entrar } = await preparar(t);
  const cookie = await entrar("ana");
  const casa = `http://127.0.0.1:${port}`;
  const tentar = (cabecalhos: Record<string, string>, caminho = "/api/teste") => pedir("POST", caminho, { cabecalhos: { ...JSON_, cookie, ...cabecalhos }, corpo: "{}" });
  for (const origin of ["http://mal.example", "http://127.0.0.1", `http://127.0.0.1:${port}.mal.example`, `http://127.0.0.1:${port + 1}`, "null", "lixo"]) {
    conferirErro(await tentar({ origin }), 403, "proibido");
  }
  for (const site of ["cross-site", "same-site", "lixo"]) conferirErro(await tentar({ origin: casa, "sec-fetch-site": site }), 403, "proibido");
  // Como admin, para o 403 só poder vir da origem.
  for (const { metodo, caminho } of [...rotasDeAcesso, ...rotas]) {
    if (metodo !== "GET") conferirErro(await pedir(metodo, caminho.replace(":id", "1"), { cabecalhos: { ...JSON_, cookie, origin: "http://mal.example" }, corpo: "{}" }), 403, "proibido");
  }
  assert.deepEqual(recebidos, []);
  for (const certo of [{}, { origin: casa, "sec-fetch-site": "same-origin" }, { "sec-fetch-site": "none" }]) assert.equal((await tentar(certo)).status, 201);
  assert.equal(recebidos.splice(0).length, 3);
  // Leitura não muda nada: um link vindo de fora continua abrindo.
  assert.equal((await pedir("GET", "/api/eu", { cabecalhos: { cookie, "sec-fetch-site": "cross-site" } })).status, 200);
});

test("SG8/SG9: a tela sai só da lista de nomes, com os cabeçalhos", async (t) => {
  const pasta = mkdtempSync(join(tmpdir(), "estoque-web-"));
  t.after(() => rmSync(pasta, { recursive: true, force: true }));
  const web = join(pasta, "web");
  mkdirSync(join(web, "dist", "pasta.js"), { recursive: true });
  mkdirSync(join(web, "src"));
  const fora = ["segredo.txt", "web/notas.txt", "web/tsconfig.json", "web/outra.html", "web/src/app.ts", "web/dist/app.js.map", "web/dist/pasta.js/x.js"];
  for (const nome of fora) writeFileSync(join(pasta, nome), "SEGREDO");
  writeFileSync(join(web, "index.html"), "<!doctype html><title>Olá</title>");
  writeFileSync(join(web, "estilo.css"), "body{}");
  writeFileSync(join(web, "dist", "app.js"), "export {};");
  const { pedir } = await preparar(t, web);

  for (const [caminho, tipo, texto] of [
    ["/", "text/html; charset=utf-8", "<!doctype html><title>Olá</title>"], ["/index.html?x=1", "text/html; charset=utf-8", "<!doctype html><title>Olá</title>"],
    ["/estilo.css", "text/css; charset=utf-8", "body{}"], ["/dist/app.js", "text/javascript; charset=utf-8", "export {};"],
  ] as const) {
    const r = await pedir("GET", caminho);
    assert.deepEqual([r.status, r.cabecalhos["content-type"], r.texto], [200, tipo, texto], caminho);
    conferirCabecalhos(r);
  }
  const post = await pedir("POST", "/");
  conferirErro(post, 405, "metodo");
  assert.equal(post.cabecalhos.allow, "GET");

  for (const caminho of [
    "/../segredo.txt", "/dist/../../segredo.txt", "/%2e%2e/segredo.txt", "/..%2fsegredo.txt", "/%2e%2e%2fsegredo.txt", "/..\\segredo.txt", "/..%5csegredo.txt",
    "/dist/../notas.txt", "/notas.txt", "/tsconfig.json", "/outra.html", "/src/app.ts", "/dist/app.js.map", "/dist/pasta.js", "/dist/pasta.js/x.js", "/dist", "/dist/",
    "/index.html%00", "/notas.txt%00.js", "/dist/app.js%00.css", "/__proto__", "/constructor", "/INDEX.HTML",
  ]) conferirErro(await pedir("GET", caminho), 404, "nao-encontrado");
});

test("sem a tela compilada, a API funciona", async (t) => {
  const { pedir } = await preparar(t, join(tmpdir(), "estoque-que-nao-existe"));
  conferirErro(await pedir("GET", "/"), 404, "nao-encontrado");
  conferirErro(await pedir("GET", "/api/eu"), 401, "sem-sessao");
});
