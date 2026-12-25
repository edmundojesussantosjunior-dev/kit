// Protocolo de banco (protocolos/banco.md): BD1 a BD5 e BD7 a BD9.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test, type TestContext } from "node:test";
import { setTimeout } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { abrirBanco, copiar, emTransacao } from "../src/banco/conexao.ts";
import { migracoes, type Migracao } from "../src/banco/migracoes.ts";
import { listarMovimentos } from "../src/regras/movimentos.ts";
import { listarProdutos } from "../src/regras/produtos.ts";
import { criarUsuario, entrar } from "../src/regras/usuarios.ts";

const CONEXAO = pathToFileURL(join(import.meta.dirname, "../src/banco/conexao.ts")).href;
const AGORA = "2026-12-24T12:00:00.000Z";

/** Pasta temporária que some no fim; fecha antes as conexões abertas, porque o Windows não apaga arquivo em uso. */
function preparar(t: TestContext) {
  const pasta = mkdtempSync(join(tmpdir(), "estoque-"));
  const abertos: DatabaseSync[] = [];
  t.after(() => {
    for (const db of abertos) if (db.isOpen) db.close();
    rmSync(pasta, { recursive: true, force: true });
  });
  return {
    arquivo: (nome = "estoque.db") => join(pasta, nome),
    abrir(caminho: string, lista?: Migracao[]) {
      const db = abrirBanco(caminho, lista);
      abertos.push(db);
      return db;
    },
    cru(caminho: string) {
      const db = new DatabaseSync(caminho);
      abertos.push(db);
      return db;
    },
  };
}

const valor = (db: DatabaseSync, sql: string) => Object.values(db.prepare(sql).get() ?? {})[0];

function inserir(db: DatabaseSync, tabela: string, campos: Record<string, string | number | null>) {
  const nomes = Object.keys(campos);
  const sql = "INSERT INTO " + tabela + " (" + nomes.join(", ") + ") VALUES (" + nomes.map(() => "?").join(", ") + ")";
  return db.prepare(sql).run(...Object.values(campos));
}

const usuario = (mais = {}) => ({ usuario: "ana", nome: "Ana", papel: "admin", senha_hash: "hash", ativo: 1, criado_em: AGORA, ...mais });
const sessao = (mais = {}) => ({ token_hash: "abc", usuario_id: 1, criada_em: AGORA, expira_em: 1, ...mais });
const produto = (mais = {}) => ({ sku: "PAR-1", nome: "Parafuso", busca: "parafuso\npar-1", unidade: "un", minimo: 5, saldo: 10, versao: 1, ativo: 1, criado_em: AGORA, ...mais });
const movimento = (mais = {}) => ({ produto_id: 1, usuario_id: 1, tipo: "entrada", quantidade: 10, motivo: "", chave: "chave-0001", estorno_de: null, criado_em: AGORA, ...mais });

function semear(db: DatabaseSync) {
  inserir(db, "usuarios", usuario());
  inserir(db, "sessoes", sessao());
  inserir(db, "tentativas", { chave: "conta:ana", em: 1 });
  inserir(db, "produtos", produto());
  inserir(db, "movimentos", movimento());
}

const TABELAS = ["usuarios", "sessoes", "tentativas", "produtos", "movimentos"];
const conteudo = (db: DatabaseSync) => TABELAS.map((t) => db.prepare("SELECT * FROM " + t).all());

const versao1 = migracoes.slice(0, 1);
// Refaz a tabela de usuários, como o SQLite pede para mudar um CHECK: com as chaves estrangeiras ligadas, o DROP levaria as sessões junto.
const versao2: Migracao = {
  versao: 2,
  sql: `CREATE TABLE usuarios_novo (id INTEGER PRIMARY KEY, usuario TEXT NOT NULL UNIQUE COLLATE NOCASE, nome TEXT NOT NULL, papel TEXT NOT NULL,
          senha_hash TEXT NOT NULL, ativo INTEGER NOT NULL, criado_em TEXT NOT NULL) STRICT;
        INSERT INTO usuarios_novo SELECT * FROM usuarios;
        DROP TABLE usuarios;
        ALTER TABLE usuarios_novo RENAME TO usuarios;`,
};

test("BD1: as migrações publicadas são 1, 2, 3… e o banco novo fica na última", (t) => {
  const { abrir, arquivo } = preparar(t);
  assert.deepEqual(migracoes.map((m) => m.versao), migracoes.map((_, i) => i + 1));
  assert.equal(valor(abrir(arquivo()), "PRAGMA user_version"), migracoes.length);
  assert.equal(valor(abrir(":memory:"), "PRAGMA user_version"), migracoes.length);
});

test("BD1: numeração com buraco é recusada", () => {
  assert.throws(() => abrirBanco(":memory:", [...versao1, { versao: 3, sql: "CREATE TABLE x (id INTEGER) STRICT" }]), /sequência/);
});

test("BD1: banco da versão anterior, com dados, migra sem perder nada", (t) => {
  const { abrir, arquivo } = preparar(t);
  const antigo = abrir(arquivo(), versao1);
  semear(antigo);
  const antes = conteudo(antigo);
  antigo.close();

  const novo = abrir(arquivo(), [...versao1, versao2]);
  assert.equal(valor(novo, "PRAGMA user_version"), 2);
  assert.deepEqual(conteudo(novo), antes);
  assert.equal(valor(novo, "PRAGMA foreign_keys"), 1);
});

test("BD1: banco publicado na versão 1 ganha a versão das pessoas e não perde nada", (t) => {
  const { abrir, arquivo } = preparar(t);
  const antigo = abrir(arquivo(), versao1);
  semear(antigo);
  inserir(antigo, "usuarios", usuario({ usuario: "beto", nome: "Beto", papel: "operador", ativo: 0 }));
  const [pessoas = [], ...resto] = conteudo(antigo);
  antigo.close();

  const [migradas = [], ...outras] = conteudo(abrir(arquivo()));
  assert.deepEqual(migradas.map((p) => ({ ...p })), pessoas.map((p) => ({ ...p, versao: 1 })));
  assert.deepEqual(outras, resto);
});

test("BD1: reabrir não aplica a migração de novo", (t) => {
  const { abrir, arquivo } = preparar(t);
  const db = abrir(arquivo());
  semear(db);
  const antes = conteudo(db);
  db.close();
  assert.deepEqual(conteudo(abrir(arquivo())), antes);
});

test("BD2: migração que falha no meio volta inteira, e as anteriores ficam", (t) => {
  const { abrir, arquivo } = preparar(t);
  const antigo = abrir(arquivo(), versao1);
  semear(antigo);
  const antes = conteudo(antigo);
  antigo.close();

  const quebrada: Migracao = { versao: 3, sql: "CREATE TABLE sobra (id INTEGER) STRICT; DELETE FROM sessoes; INSERT INTO nao_existe VALUES (1);" };
  assert.throws(() => abrirBanco(arquivo(), [...versao1, versao2, quebrada]), /nao_existe/);

  const depois = abrir(arquivo(), [...versao1, versao2]);
  assert.equal(valor(depois, "PRAGMA user_version"), 2);
  assert.equal(valor(depois, "SELECT count(*) FROM sqlite_schema WHERE name = 'sobra'"), 0);
  assert.deepEqual(conteudo(depois), antes);
});

test("BD1: banco publicado na versão 2 ganha a importação e não perde nada", (t) => {
  const { abrir, arquivo } = preparar(t);
  const antigo = abrir(arquivo(), migracoes.slice(0, 2));
  semear(antigo);
  const antes = conteudo(antigo);
  antigo.close();
  const novo = abrir(arquivo());
  assert.equal(valor(novo, "PRAGMA user_version"), migracoes.length);
  assert.deepEqual(conteudo(novo), antes);
  assert.equal(valor(novo, "SELECT count(*) FROM importacoes"), 0);
});

test("BD2: migração que deixa registro sem dono volta inteira", (t) => {
  const { abrir, arquivo } = preparar(t);
  const antigo = abrir(arquivo(), versao1);
  semear(antigo);
  antigo.close();
  assert.throws(() => abrirBanco(arquivo(), [...versao1, { versao: 2, sql: "DELETE FROM usuarios" }]), /chave estrangeira/);
  assert.equal(valor(abrir(arquivo(), versao1), "SELECT count(*) FROM usuarios"), 1);
});

test("BD2: banco mais novo que o programa é recusado, intacto e com o arquivo solto", (t) => {
  const { abrir, cru, arquivo } = preparar(t);
  const futuro = cru(arquivo());
  futuro.exec("CREATE TABLE futuro (id INTEGER) STRICT; PRAGMA user_version = 99");
  futuro.close();
  const antes = readFileSync(arquivo());

  assert.throws(() => abrirBanco(arquivo()), /mais nov/);
  assert.deepEqual(readFileSync(arquivo()), antes);
  rmSync(arquivo());
  assert.equal(existsSync(arquivo()), false);

  const emUso = abrir(arquivo("wal.db"));
  emUso.exec("PRAGMA user_version = 99");
  emUso.close();
  const antesWal = readFileSync(arquivo("wal.db"));
  assert.throws(() => abrirBanco(arquivo("wal.db")), /mais nov/);
  assert.deepEqual(readFileSync(arquivo("wal.db")), antesWal);
});

test("BD3: PRAGMAs ligados em toda conexão e tabelas STRICT", (t) => {
  const { abrir, arquivo } = preparar(t);
  for (const db of [abrir(arquivo()), abrir(arquivo())]) {
    assert.equal(valor(db, "PRAGMA foreign_keys"), 1);
    assert.equal(valor(db, "PRAGMA journal_mode"), "wal");
    assert.equal(valor(db, "PRAGMA busy_timeout"), 5000);
  }
  const db = abrir(arquivo());
  const tabelas = db.prepare("SELECT name, strict FROM pragma_table_list WHERE schema = 'main' AND name NOT LIKE 'sqlite_%'").all();
  assert.deepEqual(tabelas.map((l) => l.name).sort(), [...TABELAS, "importacoes", "importacao_linhas"].sort());
  for (const l of tabelas) assert.equal(l.strict, 1, String(l.name));
  semear(db);
  assert.throws(() => inserir(db, "produtos", produto({ sku: "B", saldo: "muito" })), /cannot store TEXT/);
  assert.throws(() => inserir(db, "movimentos", movimento({ chave: "chave-0002", produto_id: 99 })), /FOREIGN KEY/);
});

test("BD3: processos que abrem juntos um arquivo que ainda não existe entram todos", async (t) => {
  const { arquivo } = preparar(t);
  const codigo = `
    const { abrirBanco } = await import(process.argv[1]);
    process.stdout.write("pronto");
    await new Promise((ir) => process.stdin.once("data", ir));
    abrirBanco(process.argv[2]).close();
    process.stdin.destroy();`;
  const processos = Array.from({ length: 4 }, () => {
    const filho = spawn(process.execPath, ["--input-type=module", "-e", codigo, CONEXAO, arquivo()]);
    let erros = "";
    filho.stderr.setEncoding("utf8").on("data", (d: string) => { erros += d; });
    return { filho, pronto: once(filho.stdout, "data"), fim: once(filho, "close").then(([saida]) => ({ saida, erros })) };
  });
  // Só larga quando todos já carregaram; senão um terminaria antes de o outro começar.
  await Promise.all(processos.map((p) => p.pronto));
  for (const { filho } of processos) filho.stdin.write("ja");
  for (const { saida, erros } of await Promise.all(processos.map((p) => p.fim))) assert.equal(saida, 0, erros);
});

/** Abre o banco em outro processo; `aviso` se cumpre logo antes de ele executar `sql` pela `vez`-ésima vez, ou quando ele termina. */
function abrirEmOutro(caminho: string, sql: string, vez: number) {
  const codigo = `
    const { writeSync } = await import("node:fs");
    const { DatabaseSync } = await import("node:sqlite");
    const { abrirBanco } = await import(process.argv[1]);
    const [caminho, sql, vez] = process.argv.slice(2);
    const exec = DatabaseSync.prototype.exec;
    let vezes = 0;
    DatabaseSync.prototype.exec = function (pedido) {
      if (pedido === sql && ++vezes === Number(vez)) writeSync(1, "aviso");
      return exec.call(this, pedido);
    };
    abrirBanco(caminho).close();`;
  const filho = spawn(process.execPath, ["--input-type=module", "-e", codigo, CONEXAO, caminho, sql, String(vez)], { stdio: ["ignore", "pipe", "pipe"] });
  let erros = "";
  filho.stderr.setEncoding("utf8").on("data", (d: string) => { erros += d; });
  const fim = once(filho, "close").then(([saida]) => ({ saida, erros }));
  return { aviso: Promise.race([once(filho.stdout, "data"), fim]), fim };
}

test("BD1: quem esperou outro processo migrar não aplica a migração de novo", async (t) => {
  const { cru, arquivo } = preparar(t);
  const db = cru(arquivo());
  // Já em WAL: senão o outro esperaria na troca para WAL, antes de ler a versão, e não na trava da migração.
  db.exec("PRAGMA journal_mode = WAL");
  db.exec("BEGIN IMMEDIATE");
  const outro = abrirEmOutro(arquivo(), "BEGIN IMMEDIATE", 1);
  // Aqui ele já leu a versão 0 e só falta a trava, que é solta com a migração feita.
  await outro.aviso;
  for (const { versao, sql } of migracoes) db.exec(sql + "; PRAGMA user_version = " + versao);
  db.exec("COMMIT");
  const { saida, erros } = await outro.fim;
  assert.equal(saida, 0, erros);
  assert.equal(valor(db, "PRAGMA user_version"), migracoes.length);
});

test("BD3: a troca para WAL tenta de novo enquanto outro processo segura o arquivo", async (t) => {
  const { cru, arquivo } = preparar(t);
  const db = cru(arquivo());
  db.exec("BEGIN IMMEDIATE");
  // Só solta na segunda tentativa: sem ela, o outro termina recusado. Ao contrário do teste de processos que abrem juntos, não depende de eles se cruzarem.
  const outro = abrirEmOutro(arquivo(), "PRAGMA journal_mode = WAL", 2);
  await outro.aviso;
  // ROLLBACK, e não COMMIT: este pede o arquivo só para si e seria recusado no meio da tentativa do outro.
  db.exec("ROLLBACK");
  const { saida, erros } = await outro.fim;
  assert.equal(saida, 0, erros);
  assert.equal(valor(db, "PRAGMA journal_mode"), "wal");
});

test("BD3: erro que não é de banco ocupado sobe na hora", (t) => {
  const { cru, arquivo } = preparar(t);
  const db = cru(arquivo());
  db.exec("CREATE TABLE x (id INTEGER) STRICT");
  db.close();
  chmodSync(arquivo(), 0o444);
  try {
    const inicio = performance.now();
    assert.throws(() => abrirBanco(arquivo()), /readonly/);
    assert.ok(performance.now() - inicio < 1000, "esperou por um erro que não passa sozinho");
  } finally {
    chmodSync(arquivo(), 0o666);
  }
});

test("BD4: o que nunca pode ser falso é recusado pelo próprio banco", (t) => {
  const db = preparar(t).abrir(":memory:");
  semear(db);
  const recusas: [string, Record<string, string | number | null>, RegExp][] = [
    ["usuarios", usuario({ usuario: "ANA" }), /UNIQUE/],
    ["usuarios", usuario({ usuario: "ab" }), /CHECK/],
    ["usuarios", usuario({ usuario: "a".repeat(31) }), /CHECK/],
    ["usuarios", usuario({ usuario: "bia", nome: "" }), /CHECK/],
    ["usuarios", usuario({ usuario: "bia", papel: "chefe" }), /CHECK/],
    ["usuarios", usuario({ usuario: "bia", ativo: 2 }), /CHECK/],
    ["usuarios", usuario({ usuario: "bia", versao: 0 }), /CHECK/],
    ["usuarios", usuario({ usuario: "bia", senha_hash: null }), /NOT NULL/],
    ["sessoes", sessao(), /UNIQUE/],
    ["sessoes", sessao({ token_hash: null }), /NOT NULL/],
    ["sessoes", sessao({ token_hash: "def", usuario_id: 99 }), /FOREIGN KEY/],
    ["tentativas", { chave: null, em: 1 }, /NOT NULL/],
    ["produtos", produto({ sku: "par-1" }), /UNIQUE/],
    ["produtos", produto({ sku: "" }), /CHECK/],
    ["produtos", produto({ sku: "x".repeat(31) }), /CHECK/],
    ["produtos", produto({ sku: "B", nome: "" }), /CHECK/],
    ["produtos", produto({ sku: "B", nome: "x".repeat(121) }), /CHECK/],
    ["produtos", produto({ sku: "B", unidade: "" }), /CHECK/],
    ["produtos", produto({ sku: "B", unidade: "x".repeat(11) }), /CHECK/],
    ["produtos", produto({ sku: "B", minimo: -1 }), /CHECK/],
    ["produtos", produto({ sku: "B", minimo: 1_000_001 }), /CHECK/],
    ["produtos", produto({ sku: "B", saldo: -1 }), /CHECK/],
    ["produtos", produto({ sku: "B", saldo: 1_000_000_001 }), /CHECK/],
    ["produtos", produto({ sku: "B", versao: 0 }), /CHECK/],
    ["produtos", produto({ sku: "B", ativo: 2 }), /CHECK/],
    ["produtos", produto({ sku: "B", ativo: 0, saldo: 1 }), /CHECK/],
    ["movimentos", movimento(), /UNIQUE/],
    ["movimentos", movimento({ chave: "curta" }), /CHECK/],
    ["movimentos", movimento({ chave: "x".repeat(65) }), /CHECK/],
    ["movimentos", movimento({ chave: "chave-0002", tipo: "ajuste" }), /CHECK/],
    ["movimentos", movimento({ chave: "chave-0002", quantidade: 0 }), /CHECK/],
    ["movimentos", movimento({ chave: "chave-0002", quantidade: 1_000_001 }), /CHECK/],
    ["movimentos", movimento({ chave: "chave-0002", motivo: "x".repeat(201) }), /CHECK/],
    ["movimentos", movimento({ chave: "chave-0002", usuario_id: 99 }), /FOREIGN KEY/],
    ["movimentos", movimento({ chave: "chave-0002", estorno_de: 99 }), /FOREIGN KEY/],
  ];
  const antes = conteudo(db);
  for (const [tabela, campos, motivo] of recusas) assert.throws(() => inserir(db, tabela, campos), motivo, tabela + " " + JSON.stringify(campos));
  assert.deepEqual(conteudo(db), antes);
  assert.throws(() => db.exec("UPDATE produtos SET saldo = saldo - 11"), /CHECK/);
  assert.throws(() => db.exec("DELETE FROM produtos"), /FOREIGN KEY/);

  inserir(db, "movimentos", movimento({ chave: "chave-0002", tipo: "saida", estorno_de: 1 }));
  assert.throws(() => inserir(db, "movimentos", movimento({ chave: "chave-0003", tipo: "saida", estorno_de: 1 })), /UNIQUE/);
});

test("BD4: os limites do protocolo cabem no banco", (t) => {
  const db = preparar(t).abrir(":memory:");
  inserir(db, "usuarios", usuario({ usuario: "a".repeat(30) }));
  inserir(db, "produtos", produto({ sku: "É".repeat(30), nome: "ç".repeat(120), unidade: "x".repeat(10), minimo: 1_000_000, saldo: 1_000_000_000 }));
  inserir(db, "movimentos", movimento({ chave: "x".repeat(64), quantidade: 1_000_000, motivo: "x".repeat(200) }));
  inserir(db, "produtos", produto({ sku: "B", nome: "x", unidade: "x", minimo: 0, saldo: 0, ativo: 0 }));
});

test("BD4: a sessão some com o usuário", (t) => {
  const db = preparar(t).abrir(":memory:");
  inserir(db, "usuarios", usuario());
  inserir(db, "sessoes", sessao());
  db.exec("DELETE FROM usuarios");
  assert.equal(valor(db, "SELECT count(*) FROM sessoes"), 0);
});

test("BD5: movimento não muda nem sai, nem por INSERT OR REPLACE", (t) => {
  const db = preparar(t).abrir(":memory:");
  semear(db);
  const antes = db.prepare("SELECT * FROM movimentos").all();
  assert.throws(() => db.exec("UPDATE movimentos SET quantidade = 1"), /não pode ser alterado/);
  assert.throws(() => db.exec("DELETE FROM movimentos"), /não pode ser apagado/);
  assert.throws(() => db.prepare("INSERT OR REPLACE INTO movimentos (id, produto_id, usuario_id, tipo, quantidade, motivo, chave, criado_em) VALUES (1, 1, 1, 'saida', 1, '', 'chave-0009', ?)").run(AGORA), /não pode ser apagado/);
  assert.deepEqual(db.prepare("SELECT * FROM movimentos").all(), antes);
});

test("BD7: emTransacao grava tudo ou nada e devolve o erro original", (t) => {
  const db = preparar(t).abrir(":memory:");
  assert.equal(emTransacao(db, () => { inserir(db, "tentativas", { chave: "a", em: 1 }); return "feito"; }), "feito");
  const falha = new Error("falhou no meio");
  assert.throws(() => emTransacao(db, () => { inserir(db, "tentativas", { chave: "b", em: 2 }); throw falha; }), (e) => e === falha);
  assert.equal(db.isTransaction, false);
  assert.equal(valor(db, "SELECT count(*) FROM tentativas"), 1);
});

test("BD7: dois processos que leem e gravam ao mesmo tempo não perdem atualização", async (t) => {
  const { abrir, arquivo } = preparar(t);
  const db = abrir(arquivo());
  inserir(db, "produtos", produto({ saldo: 0 }));
  const codigo = `
    const { abrirBanco, emTransacao } = await import(process.argv[1]);
    const db = abrirBanco(process.argv[2]);
    const espera = new Int32Array(new SharedArrayBuffer(4));
    for (let i = 0; i < 50; i++) emTransacao(db, () => {
      const { saldo } = db.prepare("SELECT saldo FROM produtos WHERE id = 1").get();
      Atomics.wait(espera, 0, 0, 2);
      db.prepare("UPDATE produtos SET saldo = ? WHERE id = 1").run(saldo + 1);
    });
    db.close();`;
  const rodar = () => new Promise<{ saida: number | null; erros: string }>((resolver, recusar) => {
    const filho = spawn(process.execPath, ["--input-type=module", "-e", codigo, CONEXAO, arquivo()], { stdio: ["ignore", "ignore", "pipe"] });
    let erros = "";
    filho.stderr.setEncoding("utf8").on("data", (d: string) => { erros += d; });
    filho.on("error", recusar).on("close", (saida) => resolver({ saida, erros }));
  });
  for (const { saida, erros } of await Promise.all([rodar(), rodar()])) assert.equal(saida, 0, erros);
  assert.equal(valor(db, "SELECT saldo FROM produtos"), 100);
});

test("BD8: as listas leem na ordem do índice e filtram sem abrir a tabela, e o limite de tentativas usa o seu", async (t) => {
  const db = preparar(t).abrir(":memory:");
  semear(db);
  // Com saldo abaixo do mínimo: sem nenhum resultado, a consulta da lista nem chega a ser feita.
  inserir(db, "produtos", produto({ sku: "PAR-2", busca: "parafuso\npar-2", saldo: 0 }));
  const plano = (sql: string) => db.prepare("EXPLAIN QUERY PLAN " + sql).all().map((l) => l.detail).join("; ");
  /** O SQL que o sistema prepara de verdade: uma cópia escrita aqui não acusaria mudança nas regras. */
  const preparados = async (fazer: () => unknown) => {
    const espiao = t.mock.method(db, "prepare");
    await fazer();
    espiao.mock.restore();
    return espiao.mock.calls.map((c) => c.arguments[0]);
  };
  const indices = { nome: "produtos_por_nome", sku: "produtos_por_sku", saldo: "produtos_por_saldo" } as const;
  const filtros: Parameters<typeof listarProdutos>[1][] = [{}, { busca: "par" }, { situacao: "baixo" }, { busca: "par", situacao: "baixo" },
    ...(["nome", "sku", "saldo"] as const).flatMap((ordem) => (["asc", "desc"] as const).map((sentido) => ({ ordem, sentido, situacao: "baixo" as const })))];
  for (const filtro of filtros) {
    const [contagem = "", lista = "", ...resto] = await preparados(() => listarProdutos(db, filtro));
    assert.deepEqual(resto, []);
    assert.match(plano(contagem), /COVERING INDEX produtos_por_/, contagem);
    assert.match(plano(lista), new RegExp(`INDEX ${indices[filtro.ordem ?? "nome"]}`), lista);
    assert.doesNotMatch(plano(lista), /TEMP B-TREE/, lista);
  }
  const [, contagem = "", lista = "", ...resto] = await preparados(() => listarMovimentos(db, 1));
  assert.deepEqual(resto, []);
  for (const sql of [contagem, lista]) assert.match(plano(sql), /INDEX movimentos_por_produto/, sql);
  assert.doesNotMatch(plano(lista), /TEMP B-TREE/, lista);

  const senha = randomBytes(12).toString("hex");
  await criarUsuario(db, { usuario: "bia", nome: "Bia", papel: "operador", senha });
  const daEntrada = await preparados(() => entrar(db, { usuario: "bia", senha }, "127.0.0.1"));
  const porChave = daEntrada.filter((sql) => /\bFROM tentativas WHERE chave = /.test(sql));
  // Conta, origem e a limpeza depois de entrar.
  assert.equal(porChave.length, 3, daEntrada.join("\n"));
  for (const sql of porChave) {
    assert.match(plano(sql), /INDEX tentativas_por_chave/, sql);
    assert.doesNotMatch(plano(sql), /TEMP B-TREE/, sql);
  }
});

test("BD9: a cópia termina com outro processo gravando sem parar, abre e está íntegra", async (t) => {
  const { abrir, arquivo } = preparar(t);
  const db = abrir(arquivo());
  semear(db);
  emTransacao(db, () => {
    for (let i = 0; i < 100_000; i++) inserir(db, "tentativas", { chave: "origem:" + "x".repeat(60), em: i });
  });
  const codigo = `
    const { abrirBanco } = await import(process.argv[1]);
    const gravar = abrirBanco(process.argv[2]).prepare("INSERT INTO tentativas (chave, em) VALUES ('durante', 1)");
    gravar.run();
    process.stdout.write("gravando");
    while (true) gravar.run();`;
  const escritor = spawn(process.execPath, ["--input-type=module", "-e", codigo, CONEXAO, arquivo()], { stdio: ["ignore", "pipe", "ignore"] });
  const fechou = once(escritor, "close");
  const gravadas = () => Number(valor(db, "SELECT count(*) FROM tentativas WHERE chave = 'durante'"));
  try {
    await once(escritor.stdout, "data");
    const antes = gravadas();
    const prazo = new AbortController();
    const fim = await Promise.race([copiar(db, arquivo("copia.db")).then(() => "terminou"), setTimeout(10_000, "não terminou", { signal: prazo.signal })]);
    prazo.abort();
    assert.equal(fim, "terminou");
    assert.ok(gravadas() > antes, "o outro processo não gravou durante a cópia");
  } finally {
    escritor.kill();
    await fechou;
  }

  const copiado = abrir(arquivo("copia.db"));
  assert.equal(valor(copiado, "PRAGMA integrity_check"), "ok");
  assert.deepEqual(copiado.prepare("SELECT * FROM movimentos").all(), db.prepare("SELECT * FROM movimentos").all());
  assert.ok(Number(valor(copiado, "SELECT count(*) FROM tentativas")) > 100_001);
});

test("BD9: a cópia recusa destino que já existe e não o toca", async (t) => {
  const { abrir, arquivo } = preparar(t);
  writeFileSync(arquivo("copia.db"), "não me apague");
  await assert.rejects(copiar(abrir(arquivo()), arquivo("copia.db")), /já existe/);
  assert.equal(readFileSync(arquivo("copia.db"), "utf8"), "não me apague");
});

test("BD9: cópia que falha não deixa arquivo pela metade", async (t) => {
  const { abrir, arquivo } = preparar(t);
  const db = abrir(arquivo());
  db.close();
  await assert.rejects(copiar(db, arquivo("copia.db")));
  assert.equal(existsSync(arquivo("copia.db")), false);
});
