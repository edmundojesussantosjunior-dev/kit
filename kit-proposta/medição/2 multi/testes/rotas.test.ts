// Rotas do estoque e das pessoas (protocolos/api.md) e o comando principal (SG10 e SG11 de protocolos/seguranca.md).
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { connect, type AddressInfo } from "node:net";
import { networkInterfaces, tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { rotas } from "../src/api/rotas.ts";
import { criarServidor } from "../src/api/servidor.ts";
import { abrirBanco } from "../src/banco/conexao.ts";
import { criarProduto } from "../src/regras/produtos.ts";
import { criarUsuario, listarUsuarios } from "../src/regras/usuarios.ts";

// Sorteada a cada execução: nenhuma senha fica escrita no código.
const SENHA = randomBytes(12).toString("hex");

interface Resposta { status: number; json: any }

async function chamar(base: string, metodo: string, caminho: string, cookie = "", dados?: unknown): Promise<Resposta & { cookie: string }> {
  const corpo = dados === undefined ? {} : { body: JSON.stringify(dados) };
  const r = await fetch(base + caminho, { method: metodo, headers: { cookie, ...(dados === undefined ? {} : { "content-type": "application/json" }) }, ...corpo });
  const texto = await r.text();
  return { status: r.status, json: texto === "" ? undefined : JSON.parse(texto), cookie: r.headers.get("set-cookie")?.split(";")[0] ?? "" };
}

async function preparar(t: TestContext) {
  const db = abrirBanco(":memory:");
  const pessoas = {
    ana: await criarUsuario(db, { usuario: "ana", nome: "Ana", papel: "admin", senha: SENHA }),
    beto: await criarUsuario(db, { usuario: "beto", nome: "Beto", papel: "operador", senha: SENHA }),
    caio: await criarUsuario(db, { usuario: "caio", nome: "Caio", papel: "operador", senha: SENHA }),
  };
  const log: string[] = [];
  const servidor = criarServidor(db, { registrar: (linha) => log.push(linha) });
  servidor.listen(0, "127.0.0.1");
  await once(servidor, "listening");
  t.after(async () => {
    servidor.closeAllConnections();
    await new Promise((pronto) => servidor.close(pronto));
    db.close();
    assert.deepEqual(log, []);
  });
  const base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  const como = async (usuario: keyof typeof pessoas) => {
    const { status, cookie } = await chamar(base, "POST", "/api/entrar", "", { usuario, senha: SENHA });
    assert.equal(status, 200);
    return (metodo: string, caminho: string, dados?: unknown) => chamar(base, metodo, caminho, cookie, dados);
  };
  return { db, base, pessoas, como };
}

function conferirErro({ status, json }: Resposta, esperado: number, codigo: string, campo?: string) {
  assert.deepEqual([status, json?.erro?.codigo, json?.erro?.campo], [esperado, codigo, campo], JSON.stringify(json));
}

const parafuso = { sku: "par-1", nome: "Parafuso", unidade: "un", minimo: 5 };
const entrada = (produtoId: number, mais = {}) => ({ produtoId, tipo: "entrada", quantidade: 10, motivo: "Compra", chave: "chave-0001", ...mais });

test("AP1/SG7: a tabela é a do protocolo; sem sessão é 401 e rota de admin recusa operador", async (t) => {
  // Escrita por extenso: percorrer só a tabela não acusaria uma rota de admin que virou de operador.
  assert.deepEqual(rotas.map(({ metodo, caminho, quem }) => `${metodo} ${caminho} ${quem}`).sort(), [
    "DELETE /api/produtos/:id admin", "GET /api/importacoes admin", "GET /api/painel operador", "GET /api/produtos operador", "GET /api/produtos/:id operador", "GET /api/produtos/:id/movimentos operador",
    "GET /api/reposicao operador", "GET /api/reposicao/inteira operador", "GET /api/usuarios admin", "POST /api/importacoes admin", "POST /api/importacoes/:id/desfazer admin",
    "POST /api/importacoes/:id/linhas admin", "POST /api/importacoes/ensaio admin", "POST /api/movimentos operador", "POST /api/movimentos/:id/estorno operador",
    "POST /api/produtos admin", "POST /api/usuarios admin", "PUT /api/produtos/:id admin", "PUT /api/usuarios/:id admin",
  ]);
  const { base, como } = await preparar(t);
  const beto = await como("beto");
  for (const { metodo, caminho, quem } of rotas) {
    const url = caminho.replace(":id", "1");
    conferirErro(await chamar(base, metodo, url), 401, "sem-sessao");
    if (quem === "admin") conferirErro(await beto(metodo, url), 403, "proibido");
  }
});

test("produtos: criar, ver, listar, mudar com a versão lida e arquivar", async (t) => {
  const { como } = await preparar(t);
  const [ana, beto] = [await como("ana"), await como("beto")];
  const criado = await ana("POST", "/api/produtos", parafuso);
  const produto = { id: 1, sku: "PAR-1", nome: "Parafuso", unidade: "un", minimo: 5, saldo: 0, versao: 1 };
  assert.deepEqual([criado.status, criado.json], [201, { produto }]);
  conferirErro(await ana("POST", "/api/produtos", parafuso), 409, "sku-repetido", "sku");
  conferirErro(await ana("POST", "/api/produtos", { ...parafuso, minimo: "5" }), 400, "invalido", "minimo");

  const visto = await beto("GET", "/api/produtos/1");
  assert.deepEqual([visto.status, visto.json], [200, { produto }]);
  conferirErro(await beto("GET", "/api/produtos/2"), 404, "nao-encontrado");
  conferirErro(await beto("GET", "/api/produtos/abc"), 404, "nao-encontrado");

  const mudanca = { nome: "Parafuso fino", unidade: "cx", minimo: 2, versao: 1 };
  const mudado = await ana("PUT", "/api/produtos/1", mudanca);
  assert.deepEqual([mudado.status, mudado.json], [200, { produto: { ...produto, ...mudanca, versao: 2 } }]);
  conferirErro(await ana("PUT", "/api/produtos/1", mudanca), 409, "versao-antiga");

  await beto("POST", "/api/movimentos", entrada(1));
  conferirErro(await ana("DELETE", "/api/produtos/1"), 409, "tem-saldo");
  await beto("POST", "/api/movimentos", entrada(1, { tipo: "saida", chave: "chave-0002" }));
  const arquivado = await ana("DELETE", "/api/produtos/1");
  assert.deepEqual([arquivado.status, arquivado.json], [204, undefined]);
  conferirErro(await beto("GET", "/api/produtos/1"), 404, "nao-encontrado");
  conferirErro(await beto("GET", "/api/produtos/1/movimentos"), 404, "nao-encontrado");
});

test("AP5: a lista de produtos usa busca, situação e página, e recusa valor inválido", async (t) => {
  const { db, como } = await preparar(t);
  for (let i = 10; i < 31; i++) criarProduto(db, { sku: `P${i}`, nome: `Peça ${i}`, unidade: "un", minimo: i === 30 ? 1 : 0 });
  const beto = await como("beto");
  const skus = async (consulta: string) => {
    const { status, json } = await beto("GET", "/api/produtos" + consulta);
    assert.equal(status, 200, JSON.stringify(json));
    return [json.total, json.pagina, json.porPagina, json.itens.map((p: { sku: string }) => p.sku).join()];
  };
  assert.deepEqual((await skus("")).slice(0, 3), [21, 1, 20]);
  assert.deepEqual(await skus("?pagina=2"), [21, 2, 20, "P30"]);
  assert.deepEqual(await skus("?pagina=3"), [21, 3, 20, ""]);
  assert.deepEqual(await skus("?busca=PECA%2012&situacao=todos&pagina=1"), [1, 1, 20, "P12"]);
  assert.deepEqual(await skus("?busca=&situacao=baixo"), [1, 1, 20, "P30"]);
  for (const pagina of ["0", "-1", "1.5", "abc", "1e3", "0x1", "%201", "", "99999999999999999999"]) {
    conferirErro(await beto("GET", `/api/produtos?pagina=${pagina}`), 400, "invalido", "pagina");
    conferirErro(await beto("GET", `/api/produtos/1/movimentos?pagina=${pagina}`), 400, "invalido", "pagina");
  }
  for (const situacao of ["alto", "", "BAIXO"]) conferirErro(await beto("GET", `/api/produtos?situacao=${situacao}`), 400, "invalido", "situacao");
  conferirErro(await beto("GET", `/api/produtos?busca=${"x".repeat(121)}`), 400, "invalido", "busca");
});

test("movimentos: 201 no primeiro, 200 na chave repetida, sem mexer no saldo de novo", async (t) => {
  const { db, pessoas, como } = await preparar(t);
  criarProduto(db, parafuso);
  const [beto, caio] = [await como("beto"), await como("caio")];
  const feito = await beto("POST", "/api/movimentos", entrada(1));
  const { criadoEm, ...movimento } = feito.json.movimento;
  assert.deepEqual([feito.status, Object.keys(feito.json), feito.json.saldo], [201, ["movimento", "saldo"], 10]);
  assert.deepEqual(movimento, { id: 1, produtoId: 1, tipo: "entrada", quantidade: 10, motivo: "Compra", autor: "Beto", autorId: pessoas.beto.id, estornoDe: null, estornado: false });
  assert.ok(!Number.isNaN(Date.parse(criadoEm)));

  const repetido = await beto("POST", "/api/movimentos", entrada(1));
  assert.deepEqual([repetido.status, repetido.json], [200, feito.json]);
  conferirErro(await beto("POST", "/api/movimentos", entrada(1, { quantidade: 11 })), 409, "chave-repetida", "chave");
  conferirErro(await caio("POST", "/api/movimentos", entrada(1)), 409, "chave-repetida", "chave");
  conferirErro(await beto("POST", "/api/movimentos", entrada(1, { tipo: "saida", quantidade: 11, chave: "chave-0002" })), 409, "saldo-insuficiente", "quantidade");

  // Dois cliques ao mesmo tempo em salvar: um movimento só.
  const cliques = await Promise.all([1, 2].map(() => beto("POST", "/api/movimentos", entrada(1, { chave: "chave-0003" }))));
  assert.deepEqual(cliques.map((r) => r.status).sort(), [200, 201]);
  const lista = await caio("GET", "/api/produtos/1/movimentos");
  assert.deepEqual([lista.status, lista.json.total, lista.json.pagina, lista.json.porPagina], [200, 2, 1, 20]);
  assert.deepEqual(lista.json.itens[1], feito.json.movimento);
  assert.deepEqual((await caio("GET", "/api/produtos/1/movimentos?pagina=2")).json.itens, []);
  assert.equal((await caio("GET", "/api/produtos/1")).json.produto.saldo, 20);
});

test("SG7: operador só estorna o que fez; admin estorna qualquer um, uma vez", async (t) => {
  const { db, como } = await preparar(t);
  criarProduto(db, parafuso);
  const [ana, beto, caio] = [await como("ana"), await como("beto"), await como("caio")];
  await beto("POST", "/api/movimentos", entrada(1));
  await beto("POST", "/api/movimentos", entrada(1, { chave: "chave-0002" }));
  conferirErro(await caio("POST", "/api/movimentos/1/estorno"), 403, "proibido");
  assert.equal((await caio("GET", "/api/produtos/1")).json.produto.saldo, 20);

  const proprio = await beto("POST", "/api/movimentos/1/estorno");
  assert.deepEqual([proprio.status, Object.keys(proprio.json), proprio.json.saldo], [201, ["movimento", "saldo"], 10]);
  assert.deepEqual([proprio.json.movimento.tipo, proprio.json.movimento.estornoDe, proprio.json.movimento.autor], ["saida", 1, "Beto"]);
  assert.equal((await ana("POST", "/api/movimentos/2/estorno")).json.saldo, 0);
  conferirErro(await ana("POST", "/api/movimentos/1/estorno"), 409, "ja-estornado");
  conferirErro(await ana("POST", "/api/movimentos/3/estorno"), 409, "estorno-de-estorno");
  conferirErro(await ana("POST", "/api/movimentos/99/estorno"), 404, "nao-encontrado");
});

test("usuários: listar, criar e mudar, sem devolver a senha", async (t) => {
  const { pessoas, como } = await preparar(t);
  const [ana, beto] = [await como("ana"), await como("beto")];
  const lista = await ana("GET", "/api/usuarios");
  assert.deepEqual([lista.status, lista.json], [200, { usuarios: [pessoas.ana, pessoas.beto, pessoas.caio] }]);

  const davi = { usuario: "davi", nome: "Davi", papel: "operador" };
  const criado = await ana("POST", "/api/usuarios", { ...davi, senha: SENHA });
  assert.deepEqual([criado.status, criado.json], [201, { usuario: { id: 4, ...davi, ativo: true, versao: 1 } }]);
  conferirErro(await ana("POST", "/api/usuarios", { ...davi, senha: SENHA }), 409, "usuario-repetido", "usuario");
  conferirErro(await ana("POST", "/api/usuarios", { ...davi, senha: "curta" }), 400, "invalido", "senha");

  const inativar = { nome: "Beto Lima", papel: "operador", ativo: false, versao: 1 };
  const mudado = await ana("PUT", `/api/usuarios/${pessoas.beto.id}`, inativar);
  const inativo = { ...pessoas.beto, ...inativar, versao: 2 };
  assert.deepEqual([mudado.status, mudado.json], [200, { usuario: inativo }]);
  conferirErro(await beto("GET", "/api/produtos"), 401, "sem-sessao");
  conferirErro(await ana("PUT", `/api/usuarios/${pessoas.ana.id}`, { nome: "Ana", papel: "operador", ativo: true, versao: 1 }), 409, "ultimo-admin");
  conferirErro(await ana("PUT", "/api/usuarios/99", { nome: "X", papel: "operador", ativo: true, versao: 1 }), 404, "nao-encontrado");

  conferirErro(await ana("PUT", `/api/usuarios/${pessoas.beto.id}`, { ...inativar, ativo: true }), 409, "versao-antiga");
  conferirErro(await ana("PUT", `/api/usuarios/${pessoas.beto.id}`, { ...inativar, versao: undefined }), 400, "invalido", "versao");
  const depois = await ana("GET", "/api/usuarios");
  assert.deepEqual(depois.json.usuarios.find(({ id }: { id: number }) => id === pessoas.beto.id), inativo);
});

test("BE4: de duas edições simultâneas da mesma pessoa com a mesma versão, só uma passa", async (t) => {
  const { db, pessoas, como } = await preparar(t);
  const ana = await como("ana");
  const nomes = ["Beto Lima", "Beto Souza"];
  const respostas = await Promise.all(nomes.map((nome) => ana("PUT", `/api/usuarios/${pessoas.beto.id}`, { nome, papel: "operador", ativo: true, versao: 1 })));
  assert.deepEqual(respostas.map(({ status }) => status).toSorted(), [200, 409]);
  const passou = respostas.findIndex(({ status }) => status === 200);
  assert.deepEqual(listarUsuarios(db).find(({ id }) => id === pessoas.beto.id), { ...pessoas.beto, nome: nomes[passou], versao: 2 });
});

const PRINCIPAL = join(import.meta.dirname, "../src/principal.ts");
// No Windows, kill("SIGINT") mata sem avisar o processo; aqui o próprio processo recebe o sinal quando o teste escreve na entrada dele.
const CTRL_C = "data:text/javascript," + encodeURIComponent('process.stdin.once("data", () => { process.stdin.destroy(); process.emit("SIGINT"); });');

/** Roda o comando numa pasta temporária, que some no fim; encerra antes o que ficou no ar, porque o Windows não apaga arquivo em uso. */
function terminal(t: TestContext) {
  const pasta = mkdtempSync(join(tmpdir(), "estoque-principal-"));
  const noAr: (() => Promise<unknown>)[] = [];
  t.after(async () => {
    for (const encerrar of noAr) await encerrar();
    rmSync(pasta, { recursive: true, force: true });
  });
  const abrir = (argumentos: string[], ambiente: Record<string, string>, node: string[] = []) => {
    const filho = spawn(process.execPath, [...node, PRINCIPAL, ...argumentos], { cwd: pasta, env: { ...process.env, PORTA: "", BANCO: "", ...ambiente } });
    const saiu = { codigo: null as number | null, texto: "", erros: "" };
    filho.stdout.setEncoding("utf8").on("data", (d: string) => { saiu.texto += d; });
    filho.stderr.setEncoding("utf8").on("data", (d: string) => { saiu.erros += d; });
    return { filho, saiu, fim: once(filho, "close").then(([codigo]) => ({ ...saiu, codigo })) };
  };
  return {
    pasta,
    rodar: (argumentos: string[], ambiente = {}) => abrir(argumentos, ambiente).fim,
    async iniciar(ambiente = {}) {
      const { filho, saiu, fim } = abrir(["iniciar"], { PORTA: "0", ...ambiente }, ["--import", CTRL_C]);
      noAr.push(() => { filho.kill(); return fim; });
      await Promise.race([once(filho.stdout, "data"), fim]);
      const base = /http:\/\/127\.0\.0\.1:\d+/.exec(saiu.texto)?.[0];
      assert.ok(base, saiu.texto + saiu.erros);
      return { base, porta: Number(new URL(base).port), fim, ctrlC: () => { filho.stdin.write("c"); return fim; } };
    },
  };
}

function conferirRecusa({ codigo, texto, erros }: { codigo: number | null; texto: string; erros: string }, mensagem: RegExp) {
  assert.deepEqual([codigo, texto], [1, ""], erros);
  assert.match(erros, mensagem);
  assert.doesNotMatch(erros, /\n\s+at /);
}

test("SG11: criar-admin mostra uma vez uma senha que entra, e ela não fica no banco", async (t) => {
  const { pasta, rodar, iniciar } = terminal(t);
  const { codigo, texto, erros } = await rodar(["criar-admin", "ana", "Ana Maria"]);
  assert.equal(codigo, 0, erros);
  const senha = /^Senha: (\S{16,})$/m.exec(texto)?.[1] ?? "";
  assert.equal(texto.split(senha).length, 2, "a senha aparece uma vez");
  assert.ok(!erros.includes(senha));
  assert.ok(!readFileSync(join(pasta, "estoque.db")).includes(senha));

  const outra = /^Senha: (\S+)$/m.exec((await rodar(["criar-admin", "bia", "Bia"])).texto)?.[1];
  assert.notEqual(outra, senha);
  conferirRecusa(await rodar(["criar-admin", "ana", "Outra"]), /Já existe uma pessoa/);
  conferirRecusa(await rodar(["criar-admin", "José", "José"]), /Nome de acesso/);

  const { base } = await iniciar();
  const entrou = await chamar(base, "POST", "/api/entrar", "", { usuario: "ana", senha });
  assert.deepEqual([entrou.status, entrou.json.usuario], [200, { id: 1, usuario: "ana", nome: "Ana Maria", papel: "admin", ativo: true, versao: 1 }]);
});

test("criar-admin recusado não cria banco, nem mexe no que existe, nem atrapalha outro ao mesmo tempo", async (t) => {
  const { pasta, rodar } = terminal(t);
  for (const [usuario, nome, mensagem] of [["José", "José", /Nome de acesso/], ["ana", " ", /Nome: /]] as const) {
    conferirRecusa(await rodar(["criar-admin", usuario, nome]), mensagem);
    assert.deepEqual(readdirSync(pasta), []);
  }
  conferirRecusa(await rodar(["copia", "copia.db"]), /não existe/);

  const [certo, errado] = await Promise.all([rodar(["criar-admin", "ana", "Ana"]), rodar(["criar-admin", "José", "José"])]);
  assert.equal(certo.codigo, 0, certo.erros);
  conferirRecusa(errado, /Nome de acesso/);
  assert.deepEqual(readdirSync(pasta), ["estoque.db"]);
  const antes = readFileSync(join(pasta, "estoque.db"));
  conferirRecusa(await rodar(["criar-admin", "José", "José"]), /Nome de acesso/);
  assert.deepEqual(readdirSync(pasta), ["estoque.db"]);
  assert.ok(readFileSync(join(pasta, "estoque.db")).equals(antes));
  const db = abrirBanco(join(pasta, "estoque.db"));
  const nomes = listarUsuarios(db).map((u) => u.usuario);
  db.close();
  assert.deepEqual(nomes, ["ana"]);
});

test("SG10: iniciar escuta só em 127.0.0.1 e encerra limpo no Ctrl+C, mesmo com conexão parada", async (t) => {
  const { pasta, iniciar, rodar } = terminal(t);
  const { base, porta, ctrlC } = await iniciar({ BANCO: "outro.db" });
  assert.equal((await chamar(base, "GET", "/api/eu")).status, 401);
  const atende = (host: string) => new Promise<boolean>((resolver) => {
    const conexao = connect({ host, port: porta, timeout: 5000 });
    const fim = (sim: boolean) => { conexao.destroy(); resolver(sim); };
    conexao.on("connect", () => fim(true)).on("error", () => fim(false)).on("timeout", () => fim(false));
  });
  assert.equal(await atende("127.0.0.1"), true);
  const daRede = Object.values(networkInterfaces()).flat().filter((r) => r?.family === "IPv4" && !r.internal).map((r) => r?.address ?? "");
  for (const [host, sim] of await Promise.all(["127.0.0.2", "::1", ...daRede].map(async (h) => [h, await atende(h)] as const))) assert.equal(sim, false, host);
  conferirRecusa(await rodar(["iniciar"], { PORTA: String(porta), BANCO: "outro.db" }), new RegExp(`porta ${porta}`));

  // O navegador abre conexões de reserva e não manda nada nelas.
  const parada = connect(porta, "127.0.0.1").on("error", () => {});
  t.after(() => parada.destroy());
  await once(parada, "connect");
  const { codigo, erros } = await ctrlC();
  assert.equal(codigo, 0, erros);
  // Fechado de verdade, o SQLite junta o -wal ao banco e o apaga.
  assert.deepEqual(readdirSync(pasta), ["outro.db"]);
});

test("copia: com o sistema no ar, copia tudo; recusa destino que já existe e banco que não existe", async (t) => {
  const { pasta, rodar, iniciar } = terminal(t);
  await rodar(["criar-admin", "ana", "Ana"]);
  await iniciar();
  const feita = await rodar(["copia", "copia.db"]);
  assert.equal(feita.codigo, 0, feita.erros);
  assert.match(feita.texto, /copia\.db/);
  const copiado = abrirBanco(join(pasta, "copia.db"));
  const nomes = listarUsuarios(copiado).map((u) => u.usuario);
  copiado.close();
  assert.deepEqual(nomes, ["ana"]);

  writeFileSync(join(pasta, "minha.db"), "não me apague");
  conferirRecusa(await rodar(["copia", "minha.db"]), /já existe/);
  assert.equal(readFileSync(join(pasta, "minha.db"), "utf8"), "não me apague");
  // Sem isto, um BANCO digitado errado daria uma cópia vazia com cara de certa.
  conferirRecusa(await rodar(["copia", "vazia.db"], { BANCO: "nao-existe.db" }), /nao-existe\.db não existe/);
  conferirRecusa(await rodar(["copia", "sem-pasta/copia.db"]), /pasta/);
  for (const nome of ["vazia.db", "nao-existe.db"]) assert.equal(existsSync(join(pasta, nome)), false, nome);
});

test("erro de uso sai com código 1 e uma frase, sem criar banco", async (t) => {
  const { pasta, rodar } = terminal(t);
  for (const argumentos of [[], ["nada"], ["constructor"], ["iniciar", "x"], ["criar-admin"], ["criar-admin", "ana"], ["criar-admin", "ana", "Ana", "Maria"], ["copia"], ["copia", ""], ["copia", "a", "b"]]) {
    conferirRecusa(await rodar(argumentos), /Use: /);
  }
  for (const PORTA of ["abc", "-1", "65536", "80.5"]) conferirRecusa(await rodar(["iniciar"], { PORTA }), /PORTA/);
  conferirRecusa(await rodar(["criar-admin", "ana", "Ana"], { BANCO: "sem-pasta/estoque.db" }), /pasta/);
  assert.deepEqual(readdirSync(pasta), []);
});
