import { closeSync, existsSync, openSync, rmSync } from "node:fs";
import { backup, DatabaseSync } from "node:sqlite";
import { migracoes as publicadas, type Migracao } from "./migracoes.ts";

const ESPERA_MS = 5000;

export function abrirBanco(caminho: string, migracoes: Migracao[] = publicadas): DatabaseSync {
  if (migracoes.some((m, i) => m.versao !== i + 1)) throw new Error("As migrações precisam seguir a sequência 1, 2, 3… sem buraco.");
  const db = new DatabaseSync(caminho);
  try {
    db.exec("PRAGMA busy_timeout = " + ESPERA_MS);
    // Antes do WAL, que grava no arquivo: banco mais novo tem de sair daqui como entrou.
    const versao = versaoDe(db);
    if (versao > migracoes.length) throw new Error(`O banco está na versão ${versao}, mais nova que a deste programa (${migracoes.length}). Atualize o programa.`);
    ligarWal(db);
    // Sem recursive_triggers, INSERT OR REPLACE apagaria um movimento sem passar pelo gatilho.
    db.exec("PRAGMA recursive_triggers = ON");
    migrar(db, migracoes);
    db.exec("PRAGMA foreign_keys = ON");
    // Arquivo sem escrita abre e lê normalmente em WAL; só uma gravação, aqui desfeita, mostra que ele não serve.
    db.exec("BEGIN IMMEDIATE; PRAGMA user_version = 0; ROLLBACK");
    return db;
  } catch (erro) {
    db.close();
    throw erro;
  }
}

/** A troca para WAL não respeita o busy_timeout: com vários processos criando o mesmo arquivo, o SQLite recusa na hora. */
function ligarWal(db: DatabaseSync): void {
  const prazo = performance.now() + ESPERA_MS;
  while (true) {
    try {
      db.exec("PRAGMA journal_mode = WAL");
      return;
    } catch (erro) {
      // O byte baixo é o código principal; 5 é SQLITE_BUSY.
      const ocupado = (Number((erro as { errcode?: number }).errcode) & 0xff) === 5;
      if (!ocupado || performance.now() >= prazo) throw erro;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10);
    }
  }
}

function versaoDe(db: DatabaseSync): number {
  return Number(db.prepare("PRAGMA user_version").get()?.user_version);
}

function migrar(db: DatabaseSync, migracoes: Migracao[]): void {
  // Desligadas só aqui: refazer uma tabela (DROP) apagaria em cascata as que apontam para ela. A conferência vem antes do COMMIT.
  db.exec("PRAGMA foreign_keys = OFF");
  for (const { versao, sql } of migracoes) {
    if (versao <= versaoDe(db)) continue;
    emTransacao(db, () => {
      // De novo, já com a trava: outro processo pode ter migrado enquanto este esperava.
      if (versao <= versaoDe(db)) return;
      db.exec(sql);
      if (db.prepare("PRAGMA foreign_key_check").get() !== undefined) throw new Error(`A migração ${versao} deixou registro com chave estrangeira inválida.`);
      // PRAGMA não aceita parâmetro; a versão é o número conferido em abrirBanco.
      db.exec("PRAGMA user_version = " + versao);
    });
  }
}

export function emTransacao<T>(db: DatabaseSync, fazer: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const resultado = fazer();
    db.exec("COMMIT");
    return resultado;
  } catch (erro) {
    // Alguns erros (disco cheio, por exemplo) já desfazem a transação; outro ROLLBACK esconderia a causa.
    if (db.isTransaction) db.exec("ROLLBACK");
    throw erro;
  }
}

/** A cópia leva junto o defeito da origem sem reclamar. Só integrity_check, e não quick_check, compara os índices com as tabelas. */
function conferir(caminho: string): void {
  const db = new DatabaseSync(caminho);
  try {
    const defeito = db.prepare("PRAGMA integrity_check(1)").get()?.integrity_check;
    // 11 é SQLITE_CORRUPT, o mesmo código de quando o dano impede até a conferência.
    if (defeito !== "ok") throw Object.assign(new Error(String(defeito)), { errcode: 11 });
  } finally {
    db.close();
  }
}

export async function copiar(db: DatabaseSync, destino: string): Promise<void> {
  try {
    // "wx" cria ou recusa num passo só; daqui em diante o arquivo é nosso e pode ser apagado se a cópia falhar.
    closeSync(openSync(destino, "wx"));
  } catch (erro) {
    const { code = "" } = erro as NodeJS.ErrnoException;
    if (code === "EEXIST") throw new Error(`O destino da cópia já existe: ${destino}`, { cause: erro });
    if (["EACCES", "EPERM", "EROFS"].includes(code)) throw new Error(`Sem permissão para criar a cópia em ${destino}. Escolha outra pasta ou libere a gravação nesta.`, { cause: erro });
    throw erro;
  }
  try {
    // Tudo num passo só: entre dois passos, gravação de outro processo faz a cópia recomeçar, e ela pode nunca terminar.
    await backup(db, destino, { rate: 0x7fffffff });
    conferir(destino);
  } catch (erro) {
    rmSync(destino, { force: true });
    throw erro;
  }
}

/** O resultado de conferirBanco: só leitura, nada muda no arquivo. */
export interface BancoConferido {
  versao: number;
  pessoas: number;
  produtos: number;
  movimentos: number;
  ultimo: string | null;
}

/**
 * Lê sem alterar o banco. Com -wal ou -shm ao lado, abre só para leitura: abrir para escrita passaria um -wal órfão para dentro do arquivo.
 * Sem eles, abre para escrita e liga query_only; o próprio SQLite apaga os sidecars que criou ao fechar, e os de outro processo ficam.
 */
export function conferirBanco(arquivo: string): BancoConferido {
  if (!existsSync(arquivo)) throw new Error(`O arquivo ${arquivo} não existe.`);
  const somenteLeitura = [`${arquivo}-wal`, `${arquivo}-shm`].some((caminho) => existsSync(caminho));
  let db: DatabaseSync;
  try {
    db = new DatabaseSync(arquivo, somenteLeitura ? { readOnly: true } : {});
  } catch (erro) {
    throw traduzir(arquivo, erro);
  }
  try {
    try {
      db.exec("PRAGMA busy_timeout = " + ESPERA_MS);
      if (!somenteLeitura) db.exec("PRAGMA query_only = ON");
      db.exec("BEGIN");
      const defeito = db.prepare("PRAGMA integrity_check(1)").get()?.integrity_check as string | undefined;
      // 11 é SQLITE_CORRUPT, o mesmo código de quando o dano impede até a conferência.
      if (defeito !== "ok") throw Object.assign(new Error(`O arquivo ${arquivo} está danificado.`), { errcode: 11 });
      const versao = Number(db.prepare("PRAGMA user_version").get()?.user_version);
      if (versao > publicadas.length) throw new Error(`O banco ${arquivo} está na versão ${versao}, mais nova que a deste programa (${publicadas.length}). Atualize o programa.`);
      if (versao < 1) throw new Error(`O arquivo ${arquivo} não é um banco do Estoque. Confira o caminho.`);
      const tabela = db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'movimentos'").get();
      if (tabela === undefined) throw new Error(`O arquivo ${arquivo} não é um banco do Estoque. Confira o caminho.`);
      const pessoas = Number(db.prepare("SELECT count(*) AS n FROM usuarios").get()?.n);
      const produtos = Number(db.prepare("SELECT count(*) AS n FROM produtos").get()?.n);
      const movimentos = Number(db.prepare("SELECT count(*) AS n FROM movimentos").get()?.n);
      const linha = db.prepare("SELECT criado_em FROM movimentos ORDER BY id DESC LIMIT 1").get() as { criado_em: string } | undefined;
      db.exec("ROLLBACK");
      return { versao, pessoas, produtos, movimentos, ultimo: linha?.criado_em ?? null };
    } catch (erro) {
      throw traduzir(arquivo, erro);
    }
  } finally {
    db.close();
  }
}

function traduzir(arquivo: string, erro: unknown): unknown {
  // O byte baixo é o código principal do SQLite.
  const frase = frases(arquivo)[Number((erro as { errcode?: number }).errcode) & 0xff];
  return frase === undefined ? erro : new Error(frase, { cause: erro });
}

// 26 é SQLITE_NOTADB: o arquivo nem é um banco de todo.
const frases = (arquivo: string): Record<number, string> => ({
  14: `Não deu para abrir o arquivo ${arquivo}. Confira se ele é um arquivo, e não uma pasta, e se você tem permissão de lê-lo.`,
  26: `O arquivo ${arquivo} não é um banco. Confira o caminho.`,
});
