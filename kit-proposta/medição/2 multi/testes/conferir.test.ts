// Conferir um banco ou cópia de segurança, sempre em outro processo e sem alterar nada.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test, type TestContext } from "node:test";
import { setTimeout } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { abrirBanco, conferirBanco, emTransacao } from "../src/banco/conexao.ts";
import { criarProduto } from "../src/regras/produtos.ts";
import { movimentar } from "../src/regras/movimentos.ts";
import * as usuarios from "../src/regras/usuarios.ts";

const PRINCIPAL = join(import.meta.dirname, "../src/principal.ts");
const SENHA = randomBytes(12).toString("hex");
// root ignora permissão de arquivo: rodando como ele, os comandos saem como "nobody".
const COMUM = process.getuid?.() === 0 ? { uid: 65534, gid: 65534 } : {};

/** Roda comandos numa pasta temporária, que some no fim; encerra antes o que ficou no ar, porque o Windows não apaga arquivo em uso. */
function terminal(t: TestContext, identidade = {}) {
  const pasta = mkdtempSync(join(tmpdir(), "estoque-conferir-"));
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
  };
}

type Saida = { codigo: number | null; texto: string; erros: string };

/** Código 1 e uma frase só, em português, que cita o caminho e não vaza pilha nem erro cru do SQLite. */
function conferirRecusa({ codigo, texto, erros }: Saida, ...trechos: RegExp[]) {
  assert.deepEqual([codigo, texto], [1, ""], erros);
  assert.equal(erros.trim().split("\n").length, 1, erros);
  for (const trecho of trechos) assert.match(erros, trecho);
  assert.doesNotMatch(erros, /unable to open|not a database|readonly database|malformed|is locked|EPERM|EACCES/);
}

/** Com `deepEqual`, dois binários diferentes gastam gigabytes só para montar a diferença. */
const conferirIgual = (caminho: string, antes: Buffer) => assert.ok(readFileSync(caminho).equals(antes), "o arquivo mudou");

/** Tamanho de página do cabeçalho do SQLite (offset 16, 2 bytes; 1 significa 65536). */
function tamanhoDaPagina(bytes: Buffer): number {
  const declarado = bytes.readUInt16BE(16);
  return declarado === 1 ? 65536 : declarado;
}

/** 8 KB de lixo numa página de tabela, no meio do arquivo, sem mudar o tamanho. */
function estragarPaginaDeTabelaNoMeio(caminho: string) {
  const bytes = readFileSync(caminho);
  const pagina = tamanhoDaPagina(bytes);
  const paginas = Math.floor(bytes.length / pagina);
  const ePaginaDeTabela = (indice: number) => {
    const tipo = bytes[indice * pagina];
    return tipo === 0x05 || tipo === 0x0d; // interior ou folha de uma tabela B-tree
  };
  // O quick_check não varre índices: o lixo tem de cair numa página de tabela.
  let alvo = Math.floor(paginas / 2);
  while (alvo > 1 && !ePaginaDeTabela(alvo)) alvo--;
  const de = alvo * pagina;
  bytes.fill(0xa5, de, Math.min(de + 8 * 1024, bytes.length));
  writeFileSync(caminho, bytes);
}

test("sem argumento mostra o uso, incluindo conferir", async (t) => {
  const { rodar } = terminal(t);
  const { codigo, texto, erros } = await rodar([]);
  assert.deepEqual([codigo, texto], [1, ""]);
  assert.equal(erros.trim().split("\n").length, 1, erros);
  assert.match(erros, /Use: .*conferir <arquivo>/);
});

test("conferir banco íntegro sai 0 e mostra versão, contagens e último movimento", async (t) => {
  const { pasta, arquivo, rodar, semear } = terminal(t);
  const { db, ana, beto } = await semear();
  const produto = criarProduto(db, { sku: "PAR-1", nome: "Parafuso", unidade: "un", minimo: 0 });
  const { movimento } = movimentar(db, beto, { produtoId: produto.id, tipo: "entrada", quantidade: 5, motivo: "", chave: "chave-0001" });
  db.close();
  // O fechamento da seed já checkpointou tudo; remove sidecars deixados pelo WAL antes de conferir.
  for (const sufixo of ["-wal", "-shm"]) rmSync(arquivo() + sufixo, { force: true });
  const { codigo, texto, erros } = await rodar(["conferir", arquivo()]);
  assert.deepEqual([codigo, erros], [0, ""], texto);
  const esperado = [
    `O arquivo ${arquivo()} está íntegro.`,
    "Versão do banco: 3",
    "Pessoas: 2",
    "Produtos: 1",
    "Movimentos: 1",
    `Último movimento: ${new Date(movimento.criadoEm).toLocaleString("pt-BR")}`,
  ].join("\n") + "\n";
  assert.equal(texto, esperado);
  // Só leitura: o conferir não deixa -wal nem -shm ao lado do arquivo.
  assert.deepEqual(readdirSync(pasta).filter((n) => n.endsWith("-wal") || n.endsWith("-shm")), []);
});

test("conferir banco sem movimentos diz que não há último movimento", async (t) => {
  const { pasta, arquivo, rodar, semear } = terminal(t);
  const { db } = await semear();
  db.close();
  for (const sufixo of ["-wal", "-shm"]) rmSync(arquivo() + sufixo, { force: true });
  const { codigo, texto, erros } = await rodar(["conferir", arquivo()]);
  assert.deepEqual([codigo, erros], [0, ""], texto);
  assert.match(texto, /Último movimento: nenhum/);
  assert.deepEqual(readdirSync(pasta).filter((n) => n.endsWith("-wal") || n.endsWith("-shm")), []);
});

test("conferir arquivo que não existe é recusado e não o cria", async (t) => {
  const { pasta, arquivo, rodar } = terminal(t);
  conferirRecusa(await rodar(["conferir", arquivo("sair-do-ar.db")]), /sair-do-ar\.db/, /não existe/);
  assert.equal(existsSync(arquivo("sair-do-ar.db")), false);
});

test("conferir arquivo que não é banco é recusado em português e fica como estava", async (t) => {
  const { arquivo, rodar } = terminal(t);
  writeFileSync(arquivo("notas.db"), "Lista de compras: pão, leite e café.");
  const antes = readFileSync(arquivo("notas.db"));
  conferirRecusa(await rodar(["conferir", arquivo("notas.db")]), /notas\.db/, /não é um banco/);
  conferirIgual(arquivo("notas.db"), antes);
});

test("conferir banco danificado é recusado em português e fica como estava", async (t) => {
  const { arquivo, rodar, semear } = terminal(t);
  (await semear()).db.close();
  estragarPaginaDeTabelaNoMeio(arquivo());
  const antes = readFileSync(arquivo());
  conferirRecusa(await rodar(["conferir", arquivo()]), /estoque\.db/, /danificado/);
  conferirIgual(arquivo(), antes);
});

test("conferir arquivo que não é do Estoque é recusado em português", async (t) => {
  const { arquivo, rodar } = terminal(t);
  const outro = new DatabaseSync(arquivo());
  outro.exec("CREATE TABLE x (id INTEGER); PRAGMA user_version = 1");
  outro.close();
  conferirRecusa(await rodar(["conferir", arquivo()]), /estoque\.db/, /não é um banco do Estoque/);
});

test("conferir banco de versão mais nova é recusado em português", async (t) => {
  const { pasta, arquivo, rodar } = terminal(t);
  const futuro = new DatabaseSync(arquivo());
  futuro.exec("CREATE TABLE futuro (id INTEGER); PRAGMA user_version = 99");
  futuro.close();
  const antes = readFileSync(arquivo());
  conferirRecusa(await rodar(["conferir", arquivo()]), /estoque\.db/, /mais nova/);
  conferirIgual(arquivo(), antes);
  assert.deepEqual([...readdirSync(pasta)].sort(), ["estoque.db"]);
});

test("iniciar recusa banco danificado por dentro antes de abrir a porta (quick_check)", async (t) => {
  const { pasta, arquivo, rodar } = terminal(t);
  const db = abrirBanco(arquivo());
  await usuarios.criarUsuario(db, { usuario: "ana", nome: "Ana", papel: "admin", senha: SENHA });
  emTransacao(db, () => {
    const inserir = db.prepare("INSERT INTO produtos (sku, nome, busca, unidade, minimo, saldo, versao, ativo, criado_em) VALUES (?, ?, ?, ?, 0, 0, 1, 1, ?)");
    const agora = new Date().toISOString();
    for (let i = 0; i < 3000; i++) inserir.run(`P-${i}`, `Produto ${i}`, `produto ${i}\np-${i}`, "un", agora);
  });
  db.close();
  const tamanho = statSync(arquivo()).size;
  assert.ok(tamanho > 16 * 1024, "o banco precisa ser maior que o lixo injetado");
  estragarPaginaDeTabelaNoMeio(arquivo());
  assert.equal(statSync(arquivo()).size, tamanho, "sem mudar o tamanho");
  const saida = await rodar(["iniciar"]);
  conferirRecusa(saida, /estoque\.db/, /danificado/, /outra cópia de segurança/);
  assert.doesNotMatch(saida.texto + saida.erros, /Estoque no ar/);
});

test("conferir durante gravação de outro processo não apaga -wal nem -shm e preserva as linhas gravadas", async (t) => {
  const { arquivo, rodar, semear } = terminal(t);
  const { db, beto } = await semear();
  const produto = criarProduto(db, { sku: "PAR-1", nome: "Parafuso", unidade: "un", minimo: 0 });
  emTransacao(db, () => {
    const inserir = db.prepare("INSERT INTO produtos (sku, nome, busca, unidade, minimo, saldo, versao, ativo, criado_em) VALUES (?, ?, ?, 'un', 0, 0, 1, 1, ?)");
    const agora = new Date().toISOString();
    for (let i = 1; i < 200_000; i++) inserir.run(`P-${i}`, `Produto ${i}`, `produto ${i}\np-${i}`, agora);
  });
  db.close();

  const chaves: string[] = [];
  for (const atraso of [150, 250, 350]) {
    const conferir = rodar(["conferir", arquivo()]);
    await setTimeout(atraso);
    const durante = abrirBanco(arquivo());
    const primeira = `durante-${atraso}-a`;
    const segunda = `durante-${atraso}-b`;
    try {
      movimentar(durante, beto, { produtoId: produto.id, tipo: "entrada", quantidade: 1, motivo: "", chave: primeira });
      const { codigo, texto, erros } = await conferir;
      assert.deepEqual([codigo, erros], [0, ""], texto);
      assert.ok(existsSync(arquivo() + "-wal"), "o -wal do banco do teste sumiu");
      assert.ok(existsSync(arquivo() + "-shm"), "o -shm do banco do teste sumiu");
      movimentar(durante, beto, { produtoId: produto.id, tipo: "entrada", quantidade: 1, motivo: "", chave: segunda });
    } finally {
      durante.close();
    }
    chaves.push(primeira, segunda);
    const nova = abrirBanco(arquivo());
    try {
      const lidas = nova.prepare("SELECT chave FROM movimentos ORDER BY chave").all().map((linha) => String(linha.chave));
      assert.deepEqual(lidas, [...chaves].sort());
    } finally {
      nova.close();
    }
  }
});

test("conferir: o que outro processo grava no meio da conferência fica, mesmo se ele cai sem fechar", (t) => {
  const { arquivo } = terminal(t);
  abrirBanco(arquivo()).close();
  const conexao = pathToFileURL(join(import.meta.dirname, "../src/banco/conexao.ts")).href;
  const grava = `import { abrirBanco } from ${JSON.stringify(conexao)};
    abrirBanco(process.argv[1]).exec("INSERT INTO usuarios (usuario, nome, papel, senha_hash, ativo, criado_em) VALUES ('meio', 'Meio', 'operador', 'x', 1, '2026-01-01T00:00:00.000Z')");
    process.stdout.write("gravou"); process.kill(process.pid, "SIGKILL");`;
  const original = DatabaseSync.prototype.prepare;
  let filho = "";
  // Dispara o outro processo com o banco da conferência já aberto, que é a hora em que o -wal dele podia ser apagado.
  t.mock.method(DatabaseSync.prototype, "prepare", function (this: DatabaseSync, sql: string) {
    if (filho === "" && sql.includes("integrity_check")) filho = spawnSync(process.execPath, ["--input-type=module", "-e", grava, arquivo()], { encoding: "utf8" }).stdout;
    return original.call(this, sql);
  });
  conferirBanco(arquivo());
  t.mock.restoreAll();
  assert.equal(filho, "gravou");
  const db = abrirBanco(arquivo());
  try {
    assert.equal(db.prepare("SELECT count(*) AS n FROM usuarios WHERE usuario = 'meio'").get()?.n, 1);
  } finally {
    db.close();
  }
});

test("conferir banco com -wal órfão lê os dados do -wal e não muda os bytes dos arquivos", async (t) => {
  const { arquivo, rodar, semear } = terminal(t);
  const { db, beto } = await semear();
  const produto = criarProduto(db, { sku: "PAR-1", nome: "Parafuso", unidade: "un", minimo: 0 });
  movimentar(db, beto, { produtoId: produto.id, tipo: "entrada", quantidade: 5, motivo: "", chave: "chave-0001" });
  const orfao = arquivo("orfao.db");
  copyFileSync(arquivo(), orfao);
  copyFileSync(arquivo() + "-wal", orfao + "-wal");
  const bancoAntes = readFileSync(orfao);
  const walAntes = readFileSync(orfao + "-wal");
  const { codigo, texto, erros } = await rodar(["conferir", orfao]);
  assert.deepEqual([codigo, erros], [0, ""], texto);
  assert.match(texto, /^Pessoas: 2$/m);
  assert.match(texto, /^Produtos: 1$/m);
  assert.match(texto, /^Movimentos: 1$/m);
  assert.match(texto, /^Último movimento: (?!nenhum)/m);
  conferirIgual(orfao, bancoAntes);
  conferirIgual(orfao + "-wal", walAntes);
});

test("conferir pasta no lugar do arquivo é recusado em português com o caminho", async (t) => {
  const { arquivo, rodar } = terminal(t);
  mkdirSync(arquivo("pasta.db"));
  conferirRecusa(await rodar(["conferir", arquivo("pasta.db")]), /pasta\.db/, /pasta/);
});
