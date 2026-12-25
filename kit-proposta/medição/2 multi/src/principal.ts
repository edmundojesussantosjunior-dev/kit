import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { existsSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { dirname } from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { criarServidor } from "./api/servidor.ts";
import { abrirBanco, copiar, conferirBanco as conferirArquivoBanco, type BancoConferido } from "./banco/conexao.ts";
import { criarUsuario, definirSenha } from "./regras/usuarios.ts";
import { comMilhar } from "./regras/validar.ts";

const USO = "Use: iniciar | criar-admin <usuario> <nome, entre aspas se tiver espaço> | nova-senha <usuario> | copia <destino> | conferir <arquivo>";
// "||" e não "??": com BANCO vazio, o SQLite abriria um banco temporário e perderia tudo ao fechar.
const BANCO = process.env.BANCO || "estoque.db";
const PORTA = process.env.PORTA || "3210";

function conferirPasta(arquivo: string): void {
  if (!existsSync(dirname(arquivo))) throw new Error(`A pasta de ${arquivo} não existe.`);
}

function conferirBanco(): void {
  // Abrir criaria um banco vazio, e o comando pareceria ter dado certo.
  if (!existsSync(BANCO)) throw new Error(`O banco ${BANCO} não existe.`);
}

const gerarSenha = () => randomBytes(12).toString("base64url");

/** Os erros de arquivo que quem opera consegue resolver; os outros sobem como vieram. */
function traduzir(erro: unknown, frases: Record<number, string>): unknown {
  // O byte baixo é o código principal do SQLite.
  const frase = frases[Number((erro as { errcode?: number }).errcode) & 0xff];
  return frase === undefined ? erro : new Error(frase, { cause: erro });
}

function abrir(arquivo: string): DatabaseSync {
  try {
    return abrirBanco(arquivo);
  } catch (erro) {
    // READONLY, CANTOPEN e NOTADB: só na abertura é certo que falam deste arquivo, e não do destino da cópia.
    throw traduzir(erro, {
      8: `O banco ${arquivo} está como somente leitura. Libere a gravação nele e na pasta dele e tente de novo.`,
      14: `Não deu para abrir o banco ${arquivo}. Confira se ele é um arquivo, e não uma pasta, e se você tem permissão de gravar nele e na pasta dele.`,
      26: `O arquivo ${arquivo} não é um banco do Estoque. Confira o caminho em BANCO ou volte uma cópia de segurança.`,
    });
  }
}

async function comBanco(fazer: (db: DatabaseSync) => Promise<void>, arquivo = BANCO): Promise<void> {
  conferirPasta(arquivo);
  try {
    const db = abrir(arquivo);
    try {
      await fazer(db);
    } finally {
      db.close();
    }
  } catch (erro) {
    // BUSY e CORRUPT também aparecem depois de abrir: o dano pode estar numa página que a abertura não lê.
    throw traduzir(erro, {
      5: `Outro programa está usando o banco ${arquivo}. Feche esse programa e tente de novo.`,
      11: `O banco ${arquivo} está danificado. Volte outra cópia de segurança no lugar dele.`,
    });
  }
}

async function iniciar(): Promise<void> {
  if (!/^\d{1,5}$/.test(PORTA) || Number(PORTA) > 65535) throw new Error("PORTA precisa ser um número de 0 a 65535.");
  await comBanco(async (db) => {
    // O banco tem de estar íntegro antes de abrir a porta: um dano silencioso só apareceria no log de quem usa a tela.
    const verifica = db.prepare("PRAGMA quick_check(1)").get()?.quick_check;
    if (verifica !== "ok") throw Object.assign(new Error(String(verifica)), { errcode: 11 });
    const servidor = criarServidor(db);
    // Só esta máquina alcança o sistema; expor na rede é decisão do usuário (SG10).
    servidor.listen(Number(PORTA), "127.0.0.1");
    try {
      await once(servidor, "listening");
    } catch (erro) {
      throw new Error(`Não deu para usar a porta ${PORTA}: ela já está em uso ou é reservada. Escolha outra em PORTA.`, { cause: erro });
    }
    process.once("SIGINT", () => {
      servidor.close();
      // close() espera os pedidos em curso, mas também a conexão de reserva do navegador, que nunca manda nada.
      setTimeout(() => servidor.closeAllConnections(), 2000).unref();
    });
    console.log(`Estoque no ar em http://127.0.0.1:${(servidor.address() as AddressInfo).port} (Ctrl+C encerra)`);
    await once(servidor, "close");
  });
}

async function criarAdmin(usuario: string, nome: string): Promise<void> {
  const senha = gerarSenha();
  const criar = async (db: DatabaseSync) => { await criarUsuario(db, { usuario, nome, papel: "admin", senha }); };
  // Ensaio na memória: dado recusado não chega a criar um banco vazio, que a cópia tomaria por certo.
  await comBanco(criar, ":memory:");
  await comBanco(async (db) => {
    await criar(db);
    console.log(`Admin ${usuario} criado.\nSenha: ${senha}\nAnote agora: ela não aparece de novo.`);
  });
}

async function novaSenha(usuario: string): Promise<void> {
  conferirBanco();
  const senha = gerarSenha();
  await comBanco(async (db) => {
    const pessoa = await definirSenha(db, usuario, senha);
    console.log(`Senha de ${pessoa.usuario} trocada.\nSenha: ${senha}\nAnote agora: ela não aparece de novo.`);
    if (!pessoa.ativo) console.log("Esta pessoa está inativa e continua sem entrar: um admin precisa reativá-la em Usuários.");
  });
}

async function conferir(arquivo: string): Promise<void> {
  const bd = conferirArquivoBanco(arquivo);
  console.log(`O arquivo ${arquivo} está íntegro.`);
  console.log(`Versão do banco: ${bd.versao}`);
  console.log(`Pessoas: ${comMilhar(bd.pessoas)}`);
  console.log(`Produtos: ${comMilhar(bd.produtos)}`);
  console.log(`Movimentos: ${comMilhar(bd.movimentos)}`);
  const ultimo = bd.ultimo === null ? "nenhum" : new Date(bd.ultimo).toLocaleString("pt-BR");
  console.log(`Último movimento: ${ultimo}`);
}

async function copia(destino: string): Promise<void> {
  conferirBanco();
  conferirPasta(destino);
  await comBanco((db) => copiar(db, destino));
  console.log(`Cópia pronta em ${destino}`);
}

function executar([comando, ...valores]: string[]): Promise<void> {
  const [primeiro = "", segundo = ""] = valores;
  if (comando === "iniciar" && valores.length === 0) return iniciar();
  if (comando === "criar-admin" && valores.length === 2) return criarAdmin(primeiro, segundo);
  if (comando === "nova-senha" && valores.length === 1) return novaSenha(primeiro);
  if (comando === "copia" && valores.length === 1 && primeiro !== "") return copia(primeiro);
  if (comando === "conferir" && valores.length === 1 && primeiro !== "") return conferir(primeiro);
  throw new Error(USO);
}

try {
  await executar(process.argv.slice(2));
} catch (erro) {
  console.error(erro instanceof Error ? erro.message : String(erro));
  process.exitCode = 1;
}
