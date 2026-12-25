import type { DatabaseSync } from "node:sqlite";
import { emTransacao } from "../banco/conexao.ts";
import { ErroDeRegra } from "../erros.ts";
import type { Importacao, Pagina, ResultadoDaLinha, Usuario } from "../tipos.ts";
import { estornarNaTransacao, lancar } from "./movimentos.ts";
import { arquivarNaTransacao, inserirProduto, lerCadastro, paginar, reativarProduto, type Cadastro } from "./produtos.ts";
import { inteiro, objeto, texto } from "./validar.ts";

const COLUNAS = `SELECT i.id, i.arquivo, i.criada_em AS criadaEm, i.desfeita_em AS desfeitaEm,
  (SELECT nome FROM usuarios WHERE id = i.usuario_id) AS autor,
  (SELECT count(*) FROM importacao_linhas l WHERE l.importacao_id = i.id AND l.resultado = 'gravada') AS gravadas,
  (SELECT count(*) FROM importacao_linhas l WHERE l.importacao_id = i.id AND l.resultado = 'pulada') AS puladas,
  (SELECT count(*) FROM importacao_linhas l WHERE l.importacao_id = i.id AND l.resultado = 'recusada') AS recusadas,
  (SELECT coalesce(sum(m.quantidade), 0) FROM importacao_linhas l JOIN movimentos m ON m.id = l.movimento_id WHERE l.importacao_id = i.id) AS unidades
  FROM importacoes i`;

const FIM_DO_ENSAIO = Symbol("fim do ensaio");

type ItemDoBloco = { linha: number; campos: Record<string, unknown> };

const ler = (linha: Record<string, unknown>): Importacao => ({
  id: Number(linha.id),
  arquivo: String(linha.arquivo),
  autor: String(linha.autor),
  criadaEm: String(linha.criadaEm),
  desfeitaEm: linha.desfeitaEm === null || linha.desfeitaEm === undefined ? null : String(linha.desfeitaEm),
  gravadas: Number(linha.gravadas),
  puladas: Number(linha.puladas),
  recusadas: Number(linha.recusadas),
  unidades: Number(linha.unidades),
});

function acharImportacao(db: DatabaseSync, id: number): Importacao {
  const linha = db.prepare(COLUNAS + " WHERE i.id = ?").get(id);
  if (linha === undefined) throw new ErroDeRegra("nao-encontrado", "Importação não encontrada.");
  return ler(linha);
}

function acharAberta(db: DatabaseSync, id: number): Importacao {
  const importacao = acharImportacao(db, id);
  if (importacao.desfeitaEm !== null) throw new ErroDeRegra("ja-desfeita", "Esta importação já foi desfeita.");
  return importacao;
}

function lerBloco(dados: unknown): ItemDoBloco[] {
  const campos = objeto(dados, ["linhas"]);
  const linhas = campos.linhas;
  if (!Array.isArray(linhas) || linhas.length < 1 || linhas.length > 100) {
    throw new ErroDeRegra("invalido", "Linhas: envie de 1 a 100 linhas.", "linhas");
  }
  const vistas = new Set<number>();
  return linhas.map((bruto) => {
    if (typeof bruto !== "object" || bruto === null || Array.isArray(bruto)) {
      throw new ErroDeRegra("invalido", "Linhas: cada linha precisa ser um objeto.", "linhas");
    }
    const camposDaLinha = bruto as Record<string, unknown>;
    const linha = inteiro(camposDaLinha, "linha", "Linha", 2, 1_000_000);
    if (vistas.has(linha)) throw new ErroDeRegra("invalido", "Linha: repetida dentro do bloco.", "linha");
    vistas.add(linha);
    return { linha, campos: camposDaLinha };
  });
}

function lerLinha(campos: Record<string, unknown>): { cadastro: Cadastro; saldo: number } {
  const { linha: _linha, saldo: saldoBruto, ...cadastroCampos } = campos;
  const cadastro = lerCadastro(cadastroCampos);
  const saldo = inteiro({ saldo: saldoBruto }, "saldo", "Saldo", 0, 1_000_000);
  return { cadastro, saldo };
}

function gravarRecusa(db: DatabaseSync, importacaoId: number, linha: number, resultado: "pulada" | "recusada", motivo: string): ResultadoDaLinha {
  db.prepare("INSERT INTO importacao_linhas (importacao_id, linha, resultado, motivo, produto_id, versao, movimento_id, desfeita) VALUES (?, ?, ?, ?, NULL, NULL, NULL, 0)")
    .run(importacaoId, linha, resultado, motivo);
  return { linha, resultado, motivo };
}

function processarLinha(db: DatabaseSync, autor: Usuario, importacaoId: number, { linha, campos }: ItemDoBloco): ResultadoDaLinha {
  const guardado = db.prepare("SELECT resultado, motivo FROM importacao_linhas WHERE importacao_id = ? AND linha = ?").get(importacaoId, linha);
  if (guardado !== undefined) {
    return {
      linha,
      resultado: String(guardado.resultado) as ResultadoDaLinha["resultado"],
      motivo: guardado.motivo === null ? null : String(guardado.motivo),
    };
  }

  let lido: { cadastro: Cadastro; saldo: number };
  try {
    lido = lerLinha(campos);
  } catch (erro) {
    if (!(erro instanceof ErroDeRegra)) throw erro;
    return gravarRecusa(db, importacaoId, linha, "recusada", erro.message);
  }
  const { cadastro, saldo } = lido;

  const existente = db.prepare("SELECT id, ativo FROM produtos WHERE sku = ?").get(cadastro.sku);
  if (existente !== undefined && Number(existente.ativo) === 1) {
    return gravarRecusa(db, importacaoId, linha, "pulada", "Este SKU já existe; o cadastro dele não mudou.");
  }

  let produto;
  if (existente !== undefined) {
    const ultima = db.prepare("SELECT desfeita FROM importacao_linhas WHERE produto_id = ? AND resultado = 'gravada' ORDER BY importacao_id DESC LIMIT 1")
      .get(Number(existente.id));
    if (ultima === undefined || Number(ultima.desfeita) !== 1) {
      return gravarRecusa(db, importacaoId, linha, "recusada", "Este SKU é de um produto arquivado.");
    }
    produto = reativarProduto(db, Number(existente.id), cadastro);
  } else {
    produto = inserirProduto(db, cadastro);
  }

  let movimentoId: number | null = null;
  if (saldo > 0) {
    const { movimento } = lancar(db, autor, {
      produtoId: produto.id,
      tipo: "entrada",
      quantidade: saldo,
      motivo: `Saldo inicial da importação ${importacaoId}`,
      chave: `importacao:${importacaoId}:${linha}`,
      estornoDe: null,
    });
    movimentoId = movimento.id;
  }
  db.prepare("INSERT INTO importacao_linhas (importacao_id, linha, resultado, motivo, produto_id, versao, movimento_id, desfeita) VALUES (?, ?, 'gravada', NULL, ?, ?, ?, 0)")
    .run(importacaoId, linha, produto.id, produto.versao, movimentoId);
  return { linha, resultado: "gravada", motivo: null };
}

function processarLinhas(db: DatabaseSync, autor: Usuario, importacaoId: number, itens: ItemDoBloco[]): ResultadoDaLinha[] {
  return itens.map((item) => processarLinha(db, autor, importacaoId, item));
}

export function ensaiar(db: DatabaseSync, autor: Usuario, dados: unknown): ResultadoDaLinha[] {
  const itens = lerBloco(dados);
  let resultados: ResultadoDaLinha[] = [];
  try {
    emTransacao(db, () => {
      const { lastInsertRowid } = db.prepare("INSERT INTO importacoes (usuario_id, arquivo, chave, criada_em) VALUES (?, ?, ?, ?)")
        .run(autor.id, "Ensaio", "ensaio:provisorio", new Date().toISOString());
      resultados = processarLinhas(db, autor, Number(lastInsertRowid), itens);
      throw FIM_DO_ENSAIO;
    });
  } catch (erro) {
    if (erro !== FIM_DO_ENSAIO) throw erro;
  }
  return resultados;
}

export function criarImportacao(db: DatabaseSync, autor: Usuario, dados: unknown): { importacao: Importacao; repetido: boolean } {
  const campos = objeto(dados, ["arquivo", "chave"]);
  const arquivo = texto(campos, "arquivo", "Arquivo", 1, 200);
  const chave = texto(campos, "chave", "Chave", 8, 64);
  if (!/^[A-Za-z0-9-]+$/.test(chave)) throw new ErroDeRegra("invalido", "Chave: use só letras sem acento, números e hífen.", "chave");
  return emTransacao(db, () => {
    const anterior = db.prepare("SELECT id, arquivo, usuario_id FROM importacoes WHERE chave = ?").get(chave);
    if (anterior !== undefined) {
      if (anterior.arquivo === arquivo && Number(anterior.usuario_id) === autor.id) {
        return { importacao: acharImportacao(db, Number(anterior.id)), repetido: true };
      }
      throw new ErroDeRegra("chave-repetida", "Esta chave já foi usada para outra importação. Recarregue a página e tente de novo.", "chave");
    }
    const { lastInsertRowid } = db.prepare("INSERT INTO importacoes (usuario_id, arquivo, chave, criada_em) VALUES (?, ?, ?, ?)")
      .run(autor.id, arquivo, chave, new Date().toISOString());
    return { importacao: acharImportacao(db, Number(lastInsertRowid)), repetido: false };
  });
}

export function importarLinhas(db: DatabaseSync, autor: Usuario, id: number, dados: unknown): { resultados: ResultadoDaLinha[]; importacao: Importacao } {
  const itens = lerBloco(dados);
  return emTransacao(db, () => {
    acharAberta(db, id);
    const resultados = processarLinhas(db, autor, id, itens);
    return { resultados, importacao: acharImportacao(db, id) };
  });
}

export function desfazerImportacao(db: DatabaseSync, autor: Usuario, id: number): { importacao: Importacao; desfeitos: number; mantidos: string[] } {
  return emTransacao(db, () => {
    acharAberta(db, id);
    const linhas = db.prepare("SELECT linha, produto_id AS produtoId, versao, movimento_id AS movimentoId FROM importacao_linhas WHERE importacao_id = ? AND resultado = 'gravada' ORDER BY linha").all(id);
    let desfeitos = 0;
    const mantidos: string[] = [];
    for (const linha of linhas) {
      const produtoId = Number(linha.produtoId);
      const movimentoId = linha.movimentoId === null ? null : Number(linha.movimentoId);
      const produto = db.prepare("SELECT sku, ativo, versao FROM produtos WHERE id = ?").get(produtoId);
      const outros = Number(db.prepare(`SELECT count(*) AS n FROM movimentos m
        WHERE m.produto_id = ? AND m.id IS NOT ?
          AND NOT EXISTS (SELECT 1 FROM importacao_linhas l
            WHERE l.desfeita = 1 AND l.movimento_id IS NOT NULL
              AND (l.movimento_id = m.id OR l.movimento_id = m.estorno_de))`).get(produtoId, movimentoId)?.n);
      const intocado = produto !== undefined && Number(produto.ativo) === 1 && Number(produto.versao) === Number(linha.versao) && outros === 0;
      if (!intocado) {
        mantidos.push(String(produto?.sku));
        continue;
      }
      if (movimentoId !== null) estornarNaTransacao(db, autor, movimentoId);
      arquivarNaTransacao(db, produtoId);
      db.prepare("UPDATE importacao_linhas SET desfeita = 1 WHERE importacao_id = ? AND linha = ?").run(id, Number(linha.linha));
      desfeitos++;
    }
    db.prepare("UPDATE importacoes SET desfeita_em = ? WHERE id = ?").run(new Date().toISOString(), id);
    return { importacao: acharImportacao(db, id), desfeitos, mantidos };
  });
}

export function listarImportacoes(db: DatabaseSync, pagina?: number): Pagina<Importacao> {
  return paginar(db, "SELECT count(*) AS total FROM importacoes", COLUNAS + " ORDER BY i.id DESC LIMIT ? OFFSET ?", [], pagina, ler);
}
