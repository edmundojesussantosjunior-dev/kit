// Comandos de quem opera o sistema: senha esquecida e erros de arquivo, sempre em outro processo.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, truncateSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test, type TestContext } from "node:test";
import { abrirBanco } from "../src/banco/conexao.ts";
import { ErroDeRegra } from "../src/erros.ts";
import { movimentar } from "../src/regras/movimentos.ts";
import { criarProduto } from "../src/regras/produtos.ts";
import * as usuarios from "../src/regras/usuarios.ts";

const PRINCIPAL = join(import.meta.dirname, "../src/principal.ts");
const SENHA = randomBytes(12).toString("hex");
const ERRADA = randomBytes(12).toString("hex");
// root ignora permissão de arquivo: rodando como ele, os comandos saem como "nobody".
const COMUM = process.getuid?.() === 0 ? { uid: 65534, gid: 65534 } : {};

/** Roda comandos numa pasta temporária, que some no fim; encerra antes o que ficou no ar, porque o Windows não apaga arquivo em uso. */
function terminal(t: TestContext, identidade = {}) {
  const pasta = mkdtempSync(join(tmpdir(), "estoque-operacao-"));
  chmodSync(pasta, 0o777);
  const noAr: (() => Promise<unknown>)[] = [];
  t.after(async () => {
    for (const encerrar of noAr) await encerrar();
    rmSync(pasta, { recursive: true, force: true });
  });
  const abrir = (argumentos: string[], ambiente = {}) => {
    const filho = spawn(process.execPath, [PRINCIPAL, ...argumentos], { cwd: pasta, env: { ...process.env, PORTA: "0", BANCO: "", ...ambiente }, ...identidade });
    const saiu = { codigo: null as number | null, texto: "", erros: "" };
    filho.stdout.setEncoding("utf8").on("data", (d: string) => { saiu.texto += d; });
    filho.stderr.setEncoding("utf8").on("data", (d: string) => { saiu.erros += d; });
    const fim = once(filho, "close").then(([codigo]) => ({ ...saiu, codigo }));
    return { filho, saiu, fim };
  };
  return {
    pasta,
    arquivo: (nome = "estoque.db") => join(pasta, nome),
    rodar(argumentos: string[], ambiente = {}) {
      const { filho, fim } = abrir(argumentos, ambiente);
      // Quem devia ser recusado e subiu não termina sozinho: o teste esperaria para sempre.
      if (argumentos[0] === "iniciar") filho.stdout.once("data", () => filho.kill());
      return fim;
    },
    async semear() {
      const db = abrirBanco(join(pasta, "estoque.db"));
      noAr.push(async () => { if (db.isOpen) db.close(); });
      const ana = await usuarios.criarUsuario(db, { usuario: "ana", nome: "Ana", papel: "admin", senha: SENHA });
      const beto = await usuarios.criarUsuario(db, { usuario: "beto", nome: "Beto", papel: "operador", senha: SENHA });
      return { db, ana, beto };
    },
    async iniciar() {
      const { filho, saiu, fim } = abrir(["iniciar"]);
      noAr.push(() => { filho.kill(); return fim; });
      await Promise.race([once(filho.stdout, "data"), fim]);
      const base = /http:\/\/127\.0\.0\.1:\d+/.exec(saiu.texto)?.[0];
      assert.ok(base, saiu.texto + saiu.erros);
      return { base, saiu };
    },
  };
}

type Saida = { codigo: number | null; texto: string; erros: string };

/** Código 1 e uma frase só, que cita o arquivo, sem o texto cru do SQLite nem do sistema. */
function conferirRecusa({ codigo, texto, erros }: Saida, ...trechos: RegExp[]) {
  assert.deepEqual([codigo, texto], [1, ""], erros);
  assert.equal(erros.trim().split("\n").length, 1, erros);
  for (const trecho of trechos) assert.match(erros, trecho);
  assert.doesNotMatch(erros, /unable to open|not a database|readonly database|malformed|is locked|EPERM|EACCES/);
}

/** Tira de verdade a permissão de gravar na pasta e a devolve no fim, senão ela não poderia ser apagada. */
async function semGravar(pasta: string, fazer: () => Promise<void>) {
  const windows = process.platform === "win32";
  // S-1-1-0 é "Todos" em qualquer idioma do Windows.
  if (windows) execFileSync("icacls", [pasta, "/deny", "*S-1-1-0:(OI)(CI)(W)"]);
  else chmodSync(pasta, 0o555);
  try {
    await fazer();
  } finally {
    if (windows) execFileSync("icacls", [pasta, "/remove:d", "*S-1-1-0"]);
    else chmodSync(pasta, 0o777);
  }
}

async function chamar(base: string, caminho: string, cookie: string, dados?: unknown) {
  const r = await fetch(base + caminho, dados === undefined
    ? { headers: { cookie } }
    : { method: "POST", headers: { "content-type": "application/json", cookie }, body: JSON.stringify(dados) });
  return { status: r.status, cookie: (r.headers.get("set-cookie") ?? "").split(";")[0] ?? "" };
}

const linhas = (db: DatabaseSync, sql: string) => db.prepare(sql).all().map((l) => ({ ...l }));

test("SG12: nova-senha, com o sistema no ar, devolve o acesso só daquela pessoa", async (t) => {
  const { pasta, arquivo, rodar, iniciar, semear } = terminal(t);
  const { db, ana, beto } = await semear();
  const produto = criarProduto(db, { sku: "PAR-1", nome: "Parafuso", unidade: "un", minimo: 0 });
  const { movimento } = movimentar(db, beto, { produtoId: produto.id, tipo: "entrada", quantidade: 5, motivo: "", chave: "chave-0001" });
  const { base, saiu } = await iniciar();
  const sessao: Record<string, string> = {};
  for (const usuario of ["ana", "beto"]) sessao[usuario] = (await chamar(base, "/api/entrar", "", { usuario, senha: SENHA })).cookie;
  const gravar = db.prepare("INSERT INTO tentativas (chave, em) VALUES (?, ?)");
  for (const chave of ["conta:ana", "conta:beto", `troca:${ana.id}`, `troca:${beto.id}`]) for (let i = 0; i < 10; i++) gravar.run(chave, Date.now());
  assert.equal((await chamar(base, "/api/entrar", "", { usuario: "beto", senha: SENHA })).status, 429);

  const { codigo, texto, erros } = await rodar(["nova-senha", "BETO"]);
  assert.deepEqual([codigo, erros], [0, ""]);
  const senha = /^Senha: (\S{16,})$/m.exec(texto)?.[1] ?? "";
  assert.equal(texto.split(senha).length, 2, "a senha aparece uma vez");
  assert.match(texto, /beto/);
  assert.doesNotMatch(texto, /inativ/);
  assert.deepEqual(linhas(db, "SELECT chave, count(*) AS n FROM tentativas WHERE chave NOT LIKE 'origem:%' GROUP BY chave ORDER BY chave"), [{ chave: "conta:ana", n: 10 }, { chave: `troca:${ana.id}`, n: 10 }]);

  assert.equal((await chamar(base, "/api/eu", sessao.beto ?? "")).status, 401, "a sessão antiga cai");
  assert.equal((await chamar(base, "/api/eu", sessao.ana ?? "")).status, 200, "a de outra pessoa, não");
  assert.equal((await chamar(base, "/api/entrar", "", { usuario: "beto", senha: SENHA })).status, 401, "a senha antiga não vale");
  const entrou = await chamar(base, "/api/entrar", "", { usuario: "beto", senha });
  assert.equal(entrou.status, 200);
  assert.equal((await chamar(base, `/api/movimentos/${movimento.id}/estorno`, entrou.cookie, {})).status, 201);
  assert.deepEqual(usuarios.listarUsuarios(db), [ana, beto], "nome, papel, versão e acesso não mudam");
  assert.ok(!(saiu.texto + saiu.erros).includes(senha), "a senha não vai para o log do sistema");
  db.close();
  for (const nome of readdirSync(pasta).filter((n) => n.startsWith("estoque.db"))) assert.ok(!readFileSync(arquivo(nome)).includes(senha), nome);
});

test("SG12: nova-senha de pessoa inativa avisa, e ela continua sem entrar", async (t) => {
  const { rodar, semear } = terminal(t);
  const { db, beto } = await semear();
  usuarios.mudarUsuario(db, beto.id, { nome: "Beto", papel: "operador", ativo: false, versao: 1 });
  const { codigo, texto, erros } = await rodar(["nova-senha", "beto"]);
  assert.equal(codigo, 0, erros);
  assert.match(texto, /inativ/);
  const senha = /^Senha: (\S{16,})$/m.exec(texto)?.[1] ?? "";
  await assert.rejects(usuarios.entrar(db, { usuario: "beto", senha }, "teste"), { codigo: "credenciais" });
  assert.equal(usuarios.listarUsuarios(db).find((u) => u.id === beto.id)?.ativo, false);
});

test("SG12: nova-senha recusada não muda nada nem cria banco", async (t) => {
  const { pasta, rodar, semear } = terminal(t);
  conferirRecusa(await rodar(["nova-senha", "ana"]), /estoque\.db não existe/);
  assert.deepEqual(readdirSync(pasta), []);

  const { db } = await semear();
  const antes = linhas(db, "SELECT * FROM usuarios");
  conferirRecusa(await rodar(["nova-senha", "carla"]), /carla/);
  conferirRecusa(await rodar(["nova-senha"]), /Use: .*nova-senha/);
  conferirRecusa(await rodar(["nova-senha", "ana", "x"]), /Use: /);
  assert.deepEqual(linhas(db, "SELECT * FROM usuarios"), antes);
});

test("definirSenha recusa senha curta sem repeti-la no erro", async (t) => {
  assert.equal(typeof usuarios.definirSenha, "function");
  const { semear } = terminal(t);
  const { db } = await semear();
  const antes = linhas(db, "SELECT * FROM usuarios");
  await assert.rejects(usuarios.definirSenha(db, "ana", ERRADA.slice(0, 9)), (erro) => {
    assert.ok(erro instanceof ErroDeRegra && erro.codigo === "invalido");
    assert.ok(!erro.message.includes(ERRADA.slice(0, 9)));
    return true;
  });
  assert.deepEqual(linhas(db, "SELECT * FROM usuarios"), antes);
});

test("BD10: banco em pasta sem permissão é recusado em português", async (t) => {
  const { pasta, rodar } = terminal(t, COMUM);
  mkdirSync(join(pasta, "trancada"));
  await semGravar(join(pasta, "trancada"), async () => {
    conferirRecusa(await rodar(["iniciar"], { BANCO: "trancada/novo.db" }), /trancada\/novo\.db/, /permissão/);
  });
  assert.deepEqual(readdirSync(join(pasta, "trancada")), []);
});

test("BD10: pasta no lugar do banco é recusada em português", async (t) => {
  const { pasta, rodar } = terminal(t);
  mkdirSync(join(pasta, "pasta.db"));
  conferirRecusa(await rodar(["iniciar"], { BANCO: "pasta.db" }), /pasta\.db/, /Confira/);
});

test("BD10: arquivo que não é banco é recusado em português e fica como estava", async (t) => {
  const { arquivo, rodar } = terminal(t);
  writeFileSync(arquivo("notas.db"), "Lista de compras: pão, leite e café.");
  conferirRecusa(await rodar(["iniciar"], { BANCO: "notas.db" }), /notas\.db/, /não é um banco/, /BANCO/);
  assert.equal(readFileSync(arquivo("notas.db"), "utf8"), "Lista de compras: pão, leite e café.");
});

test("BD10: banco danificado é recusado em português por todo comando e fica como estava", async (t) => {
  const { pasta, arquivo, rodar, semear } = terminal(t);
  (await semear()).db.close();
  truncateSync(arquivo(), statSync(arquivo()).size / 2);
  const antes = readFileSync(arquivo());
  for (const comando of [["iniciar"], ["criar-admin", "bia", "Bia"], ["nova-senha", "ana"], ["copia", "copia.db"]]) {
    conferirRecusa(await rodar(comando), /estoque\.db/, /danificado/, /outra cópia de segurança/);
  }
  assert.deepEqual(readFileSync(arquivo()), antes);
  assert.equal(existsSync(join(pasta, "copia.db")), false);
});

/** Estraga o conteúdo sem mudar o tamanho: o banco ainda abre, e o defeito só aparece no uso. */
function estragar(caminho: string, mudar: (bytes: Buffer) => void) {
  const bytes = readFileSync(caminho);
  mudar(bytes);
  writeFileSync(caminho, bytes);
}
const PAGINA = 4096;
const estragarUsuarios = (bytes: Buffer) => { bytes.fill(0xa5, PAGINA, 2 * PAGINA); };

test("BD9: cópia de banco danificado no meio é recusada e não deixa arquivo", async (t) => {
  const { pasta, arquivo, rodar, semear } = terminal(t);
  (await semear()).db.close();
  const boa = await rodar(["copia", "boa.db"]);
  assert.deepEqual([boa.codigo, boa.erros], [0, ""]);
  assert.deepEqual(readdirSync(pasta), ["boa.db", "estoque.db"]);
  const copiado = abrirBanco(arquivo("boa.db"));
  assert.deepEqual(usuarios.listarUsuarios(copiado).map((u) => u.usuario), ["ana", "beto"]);
  copiado.close();

  // O segundo dano deixa a árvore inteira e só desencontra o índice da tabela: quick_check não o vê.
  const estragarIndice = (bytes: Buffer) => { bytes.write("anx", bytes.indexOf("ana", 2 * PAGINA)); };
  for (const mudar of [estragarUsuarios, estragarIndice]) {
    writeFileSync(arquivo(), readFileSync(arquivo("boa.db")));
    estragar(arquivo(), mudar);
    conferirRecusa(await rodar(["copia", "copia.db"]), /estoque\.db/, /danificado/, /outra cópia de segurança/);
    assert.deepEqual(readdirSync(pasta), ["boa.db", "estoque.db"]);
  }
});

test("BD10: banco danificado no meio é recusado em português por nova-senha e criar-admin", async (t) => {
  const { arquivo, rodar, semear } = terminal(t);
  (await semear()).db.close();
  estragar(arquivo(), estragarUsuarios);
  for (const comando of [["nova-senha", "ana"], ["criar-admin", "bia", "Bia"]]) {
    conferirRecusa(await rodar(comando), /estoque\.db/, /danificado/, /outra cópia de segurança/);
  }
});

test("BD10: banco preso por outro programa é recusado em português", async (t) => {
  const { rodar, semear } = terminal(t);
  const { db } = await semear();
  db.exec("BEGIN IMMEDIATE");
  conferirRecusa(await rodar(["iniciar"]), /estoque\.db/, /Feche/, /tente de novo/);
});

test("BD10: cópia para pasta sem permissão é recusada em português", async (t) => {
  const { pasta, rodar } = terminal(t, COMUM);
  assert.equal((await rodar(["criar-admin", "ana", "Ana"])).codigo, 0);
  mkdirSync(join(pasta, "trancada"));
  await semGravar(join(pasta, "trancada"), async () => {
    conferirRecusa(await rodar(["copia", "trancada/copia.db"]), /trancada\/copia\.db/, /outra pasta/);
  });
  assert.equal(existsSync(join(pasta, "trancada/copia.db")), false);
});

test("BD10: banco somente leitura é recusado ao iniciar e volta a abrir quando liberado", async (t) => {
  const { pasta, arquivo, rodar } = terminal(t, COMUM);
  assert.equal((await rodar(["criar-admin", "ana", "Ana"])).codigo, 0);
  chmodSync(arquivo(), 0o444);
  try {
    conferirRecusa(await rodar(["iniciar"]), /estoque\.db/, /somente leitura/);
  } finally {
    for (const nome of readdirSync(pasta)) chmodSync(arquivo(nome), 0o666);
  }
  assert.equal((await rodar(["criar-admin", "bia", "Bia"])).codigo, 0);
});

test("BD10: erro inesperado mostra a causa real", async (t) => {
  const { arquivo, rodar } = terminal(t);
  const outro = new DatabaseSync(arquivo());
  outro.exec("CREATE TABLE usuarios (id INTEGER)");
  outro.close();
  const { codigo, erros } = await rodar(["iniciar"]);
  assert.equal(codigo, 1);
  assert.match(erros, /table usuarios already exists/);
});

test("BD2: banco de versão mais nova é recusado pelo comando sem ser tocado", async (t) => {
  const { pasta, arquivo, rodar } = terminal(t);
  const futuro = new DatabaseSync(arquivo());
  futuro.exec("CREATE TABLE futuro (id INTEGER); PRAGMA user_version = 99");
  futuro.close();
  const antes = readFileSync(arquivo());
  for (const comando of [["iniciar"], ["nova-senha", "ana"]]) conferirRecusa(await rodar(comando), /mais nova/);
  assert.deepEqual(readFileSync(arquivo()), antes);
  assert.deepEqual(readdirSync(pasta), ["estoque.db"]);
});
