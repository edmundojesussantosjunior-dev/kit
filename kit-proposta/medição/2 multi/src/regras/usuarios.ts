import { createHash, randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { emTransacao } from "../banco/conexao.ts";
import { ErroDeRegra } from "../erros.ts";
import type { Papel, Usuario } from "../tipos.ts";
import { booleano, inteiro, objeto, opcao, texto } from "./validar.ts";

const PAPEIS: readonly Papel[] = ["admin", "operador"];
const CUSTO = { N: 32768, r: 8, p: 1 };
const JANELA = 15 * 60_000;
const ERROS_POR_CONTA = 10;
const ERROS_POR_ORIGEM = 50;
const DURACAO_DA_SESSAO = 12 * 60 * 60_000;
// "accent": Água vem antes de Zeca, e maiúscula não desempata.
const ORDEM = new Intl.Collator("pt-BR", { sensitivity: "accent" });

type Linha = Record<string, unknown>;

function paraUsuario(linha: Linha): Usuario {
  return { id: Number(linha.id), usuario: String(linha.usuario), nome: String(linha.nome), papel: linha.papel as Papel, ativo: linha.ativo === 1, versao: Number(linha.versao) };
}

const porId = (db: DatabaseSync, id: number) => db.prepare("SELECT * FROM usuarios WHERE id = ?").get(id);

/** Sem `texto()`: a senha vale exatamente como foi digitada, sem aparar nem normalizar. */
function senhaDe(campos: Linha, campo: string, rotulo: string, min: number): string {
  const valor = campos[campo];
  if (typeof valor !== "string") throw new ErroDeRegra("invalido", `${rotulo}: informe um texto.`, campo);
  if (valor.length < min) throw new ErroDeRegra("invalido", `${rotulo}: use pelo menos ${min} caracteres.`, campo);
  if (valor.length > 200) throw new ErroDeRegra("invalido", `${rotulo}: use no máximo 200 caracteres.`, campo);
  return valor;
}

function derivar(senha: string, sal: Buffer, tamanho: number, custo: ScryptOptions): Promise<Buffer> {
  return new Promise((resolver, recusar) => {
    // O limite de memória padrão do Node (32 MB) não comporta este custo.
    scrypt(senha, sal, tamanho, { ...custo, maxmem: 64 * 1024 * 1024 }, (erro, hash) => (erro ? recusar(erro) : resolver(hash)));
  });
}

const formatar = (sal: Buffer, hash: Buffer) => ["scrypt", CUSTO.N, CUSTO.r, CUSTO.p, sal.toString("base64"), hash.toString("base64")].join("$");

async function gerarHash(senha: string): Promise<string> {
  const sal = randomBytes(16);
  return formatar(sal, await derivar(senha, sal, 32, CUSTO));
}

async function confere(senha: string, guardado: string): Promise<boolean> {
  const [, N, r, p, sal = "", hash = ""] = guardado.split("$");
  const esperado = Buffer.from(hash, "base64");
  return timingSafeEqual(await derivar(senha, Buffer.from(sal, "base64"), esperado.length, { N: Number(N), r: Number(r), p: Number(p) }), esperado);
}

/** Conta inexistente é conferida contra este hash, para custar o mesmo que uma de verdade (SG3). */
const HASH_DE_NINGUEM = formatar(randomBytes(16), randomBytes(32));

const hashDoToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function criarUsuario(db: DatabaseSync, dados: unknown): Promise<Usuario> {
  const campos = objeto(dados, ["usuario", "nome", "papel", "senha"]);
  const usuario = texto(campos, "usuario", "Nome de acesso", 3, 30);
  if (!/^[a-z0-9._-]+$/.test(usuario)) throw new ErroDeRegra("invalido", "Nome de acesso: use só letras minúsculas sem acento, números, ponto, hífen e sublinhado.", "usuario");
  const nome = texto(campos, "nome", "Nome", 1, 120);
  const papel = opcao(campos, "papel", "Papel", PAPEIS);
  const hash = await gerarHash(senhaDe(campos, "senha", "Senha", 10));
  return emTransacao(db, () => {
    if (db.prepare("SELECT 1 FROM usuarios WHERE usuario = ?").get(usuario)) throw new ErroDeRegra("usuario-repetido", "Já existe uma pessoa com este nome de acesso.", "usuario");
    const { lastInsertRowid } = db.prepare("INSERT INTO usuarios (usuario, nome, papel, senha_hash, ativo, criado_em) VALUES (?, ?, ?, ?, 1, ?)")
      .run(usuario, nome, papel, hash, new Date().toISOString());
    return { id: Number(lastInsertRowid), usuario, nome, papel, ativo: true, versao: 1 };
  });
}

export function mudarUsuario(db: DatabaseSync, id: number, dados: unknown): Usuario {
  const campos = objeto(dados, ["nome", "papel", "ativo", "versao"]);
  const nome = texto(campos, "nome", "Nome", 1, 120);
  const papel = opcao(campos, "papel", "Papel", PAPEIS);
  const ativo = booleano(campos, "ativo", "Ativo");
  const versao = inteiro(campos, "versao", "Versão", 1, Number.MAX_SAFE_INTEGER);
  return emTransacao(db, () => {
    const linha = porId(db, id);
    if (linha === undefined) throw new ErroDeRegra("nao-encontrado", "Esta pessoa não existe.");
    const antes = paraUsuario(linha);
    if (antes.versao !== versao) throw new ErroDeRegra("versao-antiga", "Este usuário foi alterado por outra pessoa. Abra de novo para ver os dados atuais.");
    db.prepare("UPDATE usuarios SET nome = ?, papel = ?, ativo = ?, versao = versao + 1 WHERE id = ?").run(nome, papel, ativo ? 1 : 0, id);
    if (antes.ativo && antes.papel === "admin" && !db.prepare("SELECT 1 FROM usuarios WHERE papel = 'admin' AND ativo = 1").get()) {
      throw new ErroDeRegra("ultimo-admin", "Esta é a última pessoa com papel de admin ativa. Escolha outra antes de mudar esta.");
    }
    if (!ativo || papel !== antes.papel) db.prepare("DELETE FROM sessoes WHERE usuario_id = ?").run(id);
    return { ...antes, nome, papel, ativo, versao: versao + 1 };
  });
}

export function listarUsuarios(db: DatabaseSync): Usuario[] {
  return db.prepare("SELECT * FROM usuarios ORDER BY id").all().map(paraUsuario).sort((a, b) => ORDEM.compare(a.nome, b.nome));
}

/** Conta a tentativa antes de conferir a senha, para pedidos simultâneos não passarem juntos pelo limite (SG2). */
function contarTentativa(db: DatabaseSync, conta: string, origem: string | undefined, agora: number): number | bigint {
  return emTransacao(db, () => {
    db.prepare("DELETE FROM tentativas WHERE em <= ?").run(agora - JANELA);
    const livreEm = (chave: string, limite: number) => {
      const linha = db.prepare("SELECT em FROM tentativas WHERE chave = ? ORDER BY em DESC LIMIT 1 OFFSET ?").get(chave, limite - 1);
      return linha === undefined ? 0 : Number(linha.em) + JANELA;
    };
    const falta = Math.max(livreEm(conta, ERROS_POR_CONTA), origem === undefined ? 0 : livreEm(origem, ERROS_POR_ORIGEM)) - agora;
    if (falta > 0) throw new ErroDeRegra("muitas-tentativas", "Muitas tentativas. Espere alguns minutos e tente de novo.", undefined, Math.ceil(falta / 1000));
    const gravar = db.prepare("INSERT INTO tentativas (chave, em) VALUES (?, ?)");
    const daConta = gravar.run(conta, agora).lastInsertRowid;
    return origem === undefined ? daConta : gravar.run(origem, agora).lastInsertRowid;
  });
}

export async function entrar(db: DatabaseSync, dados: unknown, origem: string, agora = new Date()): Promise<{ usuario: Usuario; token: string }> {
  const campos = objeto(dados, ["usuario", "senha"]);
  const nome = texto(campos, "usuario", "Nome de acesso", 1, 30).toLowerCase();
  const senha = senhaDe(campos, "senha", "Senha", 1);
  const conta = `conta:${nome}`;
  const daOrigem = contarTentativa(db, conta, `origem:${origem}`, agora.getTime());

  const lida = db.prepare("SELECT id, senha_hash FROM usuarios WHERE usuario = ?").get(nome);
  const hash = String(lida?.senha_hash ?? HASH_DE_NINGUEM);
  const certa = await confere(senha, hash);

  return emTransacao(db, () => {
    // De novo: a pessoa pode ter sido inativada ou trocado a senha durante o cálculo.
    const linha = lida && porId(db, Number(lida.id));
    if (!certa || linha === undefined || linha.ativo !== 1 || linha.senha_hash !== hash) throw new ErroDeRegra("credenciais", "Nome de acesso ou senha incorretos.");
    // Da origem sai só esta tentativa: limpar tudo deixaria quem tem uma conta zerar o limite e testar as dos outros.
    db.prepare("DELETE FROM tentativas WHERE chave = ? OR id = ?").run(conta, daOrigem);
    db.prepare("DELETE FROM sessoes WHERE expira_em <= ?").run(agora.getTime());
    const token = randomBytes(32).toString("base64url");
    db.prepare("INSERT INTO sessoes (token_hash, usuario_id, criada_em, expira_em) VALUES (?, ?, ?, ?)")
      .run(hashDoToken(token), Number(linha.id), agora.toISOString(), agora.getTime() + DURACAO_DA_SESSAO);
    return { usuario: paraUsuario(linha), token };
  });
}

export function usuarioDaSessao(db: DatabaseSync, token: string, agora = new Date()): Usuario | undefined {
  const linha = db.prepare("SELECT u.* FROM sessoes s JOIN usuarios u ON u.id = s.usuario_id WHERE s.token_hash = ? AND s.expira_em > ? AND u.ativo = 1")
    .get(hashDoToken(token), agora.getTime());
  return linha && paraUsuario(linha);
}

export function sair(db: DatabaseSync, token: string): void {
  db.prepare("DELETE FROM sessoes WHERE token_hash = ?").run(hashDoToken(token));
}

/** Para quem esqueceu a senha (SG12): não pede a atual, então nenhuma rota pode chamar. */
export async function definirSenha(db: DatabaseSync, usuario: string, nova: string): Promise<Usuario> {
  const nome = texto({ usuario }, "usuario", "Nome de acesso", 1, 30).toLowerCase();
  const hash = await gerarHash(senhaDe({ nova }, "nova", "Senha nova", 10));
  return emTransacao(db, () => {
    const linha = db.prepare("UPDATE usuarios SET senha_hash = ? WHERE usuario = ? RETURNING *").get(hash, nome);
    if (linha === undefined) throw new ErroDeRegra("nao-encontrado", `Não existe pessoa com o nome de acesso ${nome}.`, "usuario");
    const pessoa = paraUsuario(linha);
    db.prepare("DELETE FROM sessoes WHERE usuario_id = ?").run(pessoa.id);
    // As da origem ficam: são de todos que entram pelo mesmo endereço.
    db.prepare("DELETE FROM tentativas WHERE chave IN (?, ?)").run(`conta:${nome}`, `troca:${pessoa.id}`);
    return pessoa;
  });
}

export async function trocarSenha(db: DatabaseSync, usuarioId: number, dados: unknown, token: string, agora = new Date()): Promise<void> {
  const campos = objeto(dados, ["atual", "nova"]);
  const atual = senhaDe(campos, "atual", "Senha atual", 1);
  const nova = senhaDe(campos, "nova", "Senha nova", 10);
  // `invalido`, e não `credenciais`: este vira 401, que a tela trata como sessão perdida.
  const naoConfere = () => new ErroDeRegra("invalido", "Senha atual: não confere.", "atual");

  // Chave própria: errar aqui não impede a pessoa de entrar.
  const troca = `troca:${usuarioId}`;
  contarTentativa(db, troca, undefined, agora.getTime());

  const hash = String(porId(db, usuarioId)?.senha_hash ?? HASH_DE_NINGUEM);
  if (!(await confere(atual, hash))) throw naoConfere();
  const novoHash = await gerarHash(nova);

  emTransacao(db, () => {
    // De novo: durante o cálculo a sessão pode ter caído ou outro pedido ter trocado a senha.
    const sessao = hashDoToken(token);
    if (!db.prepare("SELECT 1 FROM sessoes WHERE token_hash = ? AND usuario_id = ? AND expira_em > ?").get(sessao, usuarioId, agora.getTime())) throw new ErroDeRegra("sem-sessao", "Sua sessão terminou. Entre de novo.");
    if (db.prepare("UPDATE usuarios SET senha_hash = ? WHERE id = ? AND senha_hash = ?").run(novoHash, usuarioId, hash).changes === 0) throw naoConfere();
    db.prepare("DELETE FROM sessoes WHERE usuario_id = ? AND token_hash <> ?").run(usuarioId, sessao);
    db.prepare("DELETE FROM tentativas WHERE chave = ?").run(troca);
  });
}
