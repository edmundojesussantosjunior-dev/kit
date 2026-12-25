import type { DatabaseSync } from "node:sqlite";
import { emTransacao } from "../banco/conexao.ts";
import { ErroDeRegra } from "../erros.ts";
import type { Movimento, Pagina, TipoDeMovimento, Usuario } from "../tipos.ts";
import { acharProduto, paginar } from "./produtos.ts";
import { comMilhar, inteiro, objeto, opcao, texto } from "./validar.ts";

const SALDO_MAXIMO = 1_000_000_000;
// O nome vem por subconsulta, não por JOIN: assim só é buscado para as linhas da página, não para as que o OFFSET pula.
const COLUNAS = `SELECT m.id, m.produto_id AS produtoId, m.tipo, m.quantidade, m.motivo, m.usuario_id AS autorId, m.criado_em AS criadoEm, m.estorno_de AS estornoDe,
  (SELECT nome FROM usuarios WHERE id = m.usuario_id) AS autor,
  EXISTS (SELECT 1 FROM movimentos e WHERE e.estorno_de = m.id) AS estornado
  FROM movimentos m`;

const ler = (linha: Record<string, unknown>) => ({ ...linha, estornado: linha.estornado === 1 }) as Movimento;

function acharMovimento(db: DatabaseSync, id: number): Movimento {
  const linha = db.prepare(COLUNAS + " WHERE m.id = ?").get(id);
  if (linha === undefined) throw new ErroDeRegra("nao-encontrado", "Movimento não encontrado.");
  return ler(linha);
}

export function movimentar(db: DatabaseSync, autor: Usuario, dados: unknown): { movimento: Movimento; saldo: number; repetido: boolean } {
  const campos = objeto(dados, ["produtoId", "tipo", "quantidade", "motivo", "chave"]);
  const produtoId = inteiro(campos, "produtoId", "Produto", 1, Number.MAX_SAFE_INTEGER);
  const tipo = opcao(campos, "tipo", "Tipo", ["entrada", "saida"]);
  const quantidade = inteiro(campos, "quantidade", "Quantidade", 1, 1_000_000);
  const motivo = texto(campos, "motivo", "Motivo", 0, 200);
  const chave = texto(campos, "chave", "Chave", 8, 64);
  if (!/^[A-Za-z0-9-]+$/.test(chave)) throw new ErroDeRegra("invalido", "Chave: use só letras sem acento, números e hífen.", "chave");
  return emTransacao(db, () => {
    // Antes de olhar produto e saldo: o pedido repetido já mudou os dois.
    const anterior = db.prepare("SELECT id FROM movimentos WHERE chave = ?").get(chave);
    if (anterior === undefined) return { ...lancar(db, autor, { produtoId, tipo, quantidade, motivo, chave, estornoDe: null }), repetido: false };
    const movimento = acharMovimento(db, Number(anterior.id));
    if (movimento.produtoId !== produtoId || movimento.tipo !== tipo || movimento.quantidade !== quantidade || movimento.motivo !== motivo || movimento.autorId !== autor.id) {
      throw new ErroDeRegra("chave-repetida", "Este pedido já foi usado para outro movimento. Recarregue a página e tente de novo.", "chave");
    }
    // Direto na tabela porque o produto pode ter sido arquivado depois.
    const saldo = Number(db.prepare("SELECT saldo FROM produtos WHERE id = ?").get(produtoId)?.saldo);
    return { movimento, saldo, repetido: true };
  });
}

export function estornar(db: DatabaseSync, autor: Usuario, movimentoId: number): { movimento: Movimento; saldo: number } {
  return emTransacao(db, () => estornarNaTransacao(db, autor, movimentoId));
}

/** Quem chama já abriu a transação. */
export function estornarNaTransacao(db: DatabaseSync, autor: Usuario, movimentoId: number): { movimento: Movimento; saldo: number } {
  const original = acharMovimento(db, movimentoId);
  // Antes de dono e situação: em produto arquivado, o movimento também conta como não encontrado.
  acharProduto(db, original.produtoId);
  if (autor.papel !== "admin" && original.autorId !== autor.id) throw new ErroDeRegra("proibido", "Você só pode estornar os movimentos que fez.");
  if (original.estornoDe !== null) throw new ErroDeRegra("estorno-de-estorno", "Um estorno não pode ser estornado.");
  if (original.estornado) throw new ErroDeRegra("ja-estornado", "Este movimento já foi estornado.");
  return lancar(db, autor, {
    produtoId: original.produtoId,
    tipo: original.tipo === "entrada" ? "saida" : "entrada",
    quantidade: original.quantidade,
    motivo: `Estorno do movimento ${original.id}`,
    // Os dois-pontos não são aceitos em movimentar(): ninguém consegue ocupar esta chave antes.
    chave: `estorno:${original.id}`,
    estornoDe: original.id,
  });
}

export function listarMovimentos(db: DatabaseSync, produtoId: number, pagina?: number): Pagina<Movimento> {
  acharProduto(db, produtoId);
  return paginar(db, "SELECT count(*) AS total FROM movimentos WHERE produto_id = ?", COLUNAS + " WHERE m.produto_id = ? ORDER BY m.id DESC LIMIT ? OFFSET ?", [produtoId], pagina, ler);
}

/** Muda o saldo e grava o movimento. Quem chama já abriu a transação. */
export function lancar(db: DatabaseSync, autor: Usuario, novo: { produtoId: number; tipo: TipoDeMovimento; quantidade: number; motivo: string; chave: string; estornoDe: number | null }) {
  const atual = acharProduto(db, novo.produtoId).saldo;
  const saldo = novo.tipo === "entrada" ? atual + novo.quantidade : atual - novo.quantidade;
  if (saldo < 0) throw new ErroDeRegra("saldo-insuficiente", `Saldo insuficiente: o saldo atual é ${comMilhar(atual)}.`, "quantidade");
  if (saldo > SALDO_MAXIMO) throw new ErroDeRegra("invalido", `O saldo passaria do máximo de ${comMilhar(SALDO_MAXIMO)}; o saldo atual é ${comMilhar(atual)}.`, "quantidade");
  db.prepare("UPDATE produtos SET saldo = ? WHERE id = ?").run(saldo, novo.produtoId);
  const { lastInsertRowid } = db.prepare("INSERT INTO movimentos (produto_id, usuario_id, tipo, quantidade, motivo, chave, estorno_de, criado_em) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .run(novo.produtoId, autor.id, novo.tipo, novo.quantidade, novo.motivo, novo.chave, novo.estornoDe, new Date().toISOString());
  return { movimento: acharMovimento(db, Number(lastInsertRowid)), saldo };
}
