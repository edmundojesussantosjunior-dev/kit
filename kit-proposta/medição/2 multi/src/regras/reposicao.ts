import type { DatabaseSync } from "node:sqlite";
import { ErroDeRegra } from "../erros.ts";
import type { ItemDeReposicao, Pagina, PeriodoDeReposicao } from "../tipos.ts";
import { inteiro, objeto } from "./validar.ts";

const POR_PAGINA = 20;
const UM_DIA = 86_400_000;

/** Soma as saídas brutas do período uma vez por produto; o índice movimentos_por_data cobre a consulta. */
const BRUTAS = `brutas AS (
  SELECT m.produto_id AS produto_id, SUM(m.quantidade) AS total
  FROM movimentos m
  WHERE m.tipo = 'saida'
    AND m.criado_em >= ? AND m.criado_em < ?
    AND m.estorno_de IS NULL
  GROUP BY m.produto_id
)`;

/**
 * Originais de saída que foram estornados (em qualquer data) e estão no período.
 * Sai primeiro dos estornos, que são poucos, e só busca no primário a origem de cada um.
 */
const ESTORNADAS = `estornos AS MATERIALIZED (
  SELECT e.estorno_de AS movimento_id
  FROM movimentos e
  WHERE e.estorno_de IS NOT NULL
),
estornadas AS MATERIALIZED (
  SELECT orig.produto_id AS produto_id, SUM(orig.quantidade) AS total
  FROM estornos x
  CROSS JOIN movimentos orig ON orig.id = x.movimento_id
  WHERE orig.tipo = 'saida'
    AND orig.estorno_de IS NULL
    AND orig.criado_em >= ? AND orig.criado_em < ?
  GROUP BY orig.produto_id
)`;

/** Saídas válidas de um produto novo antes do corte: sem produto novo, `novos` vem vazio e não junta nada. */
const ANTES = `antes AS MATERIALIZED (
  SELECT m.produto_id AS produto_id, SUM(m.quantidade) AS total
  FROM novos n
  CROSS JOIN movimentos m ON m.produto_id = n.produto_id AND m.criado_em < n.corte
  WHERE m.tipo = 'saida'
    AND m.criado_em >= ? AND m.criado_em < ?
    AND m.estorno_de IS NULL
    AND m.id NOT IN (SELECT e.estorno_de FROM movimentos e WHERE e.estorno_de IS NOT NULL)
  GROUP BY m.produto_id
)`;

/** Produtos cadastrados dentro do período, com o corte e os dias que contam: chegam em JSON. */
const NOVOS = `novos AS MATERIALIZED (
  SELECT CAST(json_extract(j.value, '$.id') AS INTEGER) AS produto_id,
         json_extract(j.value, '$.corte') AS corte,
         CAST(json_extract(j.value, '$.dias') AS INTEGER) AS dias
  FROM json_each(?) AS j
)`;

const SELECAO = `
SELECT id, sku, nome, unidade, saldo, minimo, saidas, diasContados,
  CASE WHEN diasContados = 0 OR saidas = 0 THEN NULL
       ELSE CAST(saldo * diasContados / saidas AS INTEGER) END AS cobertura
FROM itens`;

const ORDEM = `
ORDER BY cobertura IS NULL, cobertura, busca, id`;

/** Consulta única: sem produto novo, `novos` vem vazio e as junções de novos e antes não mudam nada. */
const CONSULTA = "WITH " + BRUTAS + ",\n" + ESTORNADAS + ",\n" + NOVOS + ",\n" + ANTES + `,
itens AS (
  SELECT p.id, p.sku, p.nome, p.unidade, p.saldo, p.minimo, p.busca,
         COALESCE(b.total, 0) - COALESCE(e.total, 0) - COALESCE(a.total, 0) AS saidas,
         COALESCE(n.dias, CAST(? AS INTEGER)) AS diasContados
  FROM produtos p NOT INDEXED
  LEFT JOIN brutas b ON b.produto_id = p.id
  LEFT JOIN estornadas e ON e.produto_id = p.id
  LEFT JOIN novos n ON n.produto_id = p.id
  LEFT JOIN antes a ON a.produto_id = p.id
  WHERE p.ativo = 1
)` + SELECAO + ORDEM;

interface PeriodoCalculado {
  periodo: PeriodoDeReposicao;
  inicioIso: string;
  fimIso: string;
  /** Dia local do início como serial UTC, só para contar dias de calendário sem sofrer com horário de verão. */
  inicioCivil: number;
}

interface Ajuste {
  id: number;
  corte: string;
  dias: number;
}

interface Consulta {
  sql: string;
  valores: (string | number)[];
}

const doisDigitos = (numero: number) => String(numero).padStart(2, "0");
const dataLocal = (data: Date) => `${String(data.getFullYear()).padStart(4, "0")}-${doisDigitos(data.getMonth() + 1)}-${doisDigitos(data.getDate())}`;

function lerDias(campos: Record<string, unknown>): 30 | 90 {
  if (campos.dias === undefined) return 30;
  const dias = inteiro(campos, "dias", "Dias", 30, 90);
  if (dias === 30 || dias === 90) return dias;
  throw new ErroDeRegra("invalido", "Dias: escolha 30 ou 90.", "dias");
}

/** Período de dias locais completos até ontem: começa à meia-noite local de `dias` dias atrás e termina à de hoje. */
function montarPeriodo(dias: 30 | 90, agora: Date): PeriodoCalculado {
  const ano = agora.getFullYear();
  const mes = agora.getMonth();
  const dia = agora.getDate();
  return {
    periodo: {
      dias,
      de: dataLocal(new Date(ano, mes, dia - dias, 12)),
      ate: dataLocal(new Date(ano, mes, dia - 1, 12)),
    },
    inicioIso: new Date(ano, mes, dia - dias).toISOString(),
    fimIso: new Date(ano, mes, dia).toISOString(),
    inicioCivil: Date.UTC(ano, mes, dia - dias),
  };
}

/**
 * Produto cadastrado dentro do período só conta os dias locais completos depois do dia do cadastro,
 * e só as saídas a partir da meia-noite local seguinte. Fora isso, não é exceção e não recebe ajuste.
 */
function acharAjustes(db: DatabaseSync, periodo: PeriodoCalculado): Ajuste[] {
  // Sem índice: o índice por nome obrigaria a abrir a tabela linha a linha só para ler criado_em.
  const linhas = db.prepare("SELECT id, criado_em FROM produtos NOT INDEXED WHERE ativo = 1 AND criado_em >= ?").all(periodo.inicioIso);
  return linhas.map((linha) => {
    const criado = new Date(String(linha.criado_em));
    const ano = criado.getFullYear();
    const mes = criado.getMonth();
    const dia = criado.getDate();
    const indice = Math.round((Date.UTC(ano, mes, dia) - periodo.inicioCivil) / UM_DIA);
    const dias = Math.max(0, periodo.periodo.dias - 1 - indice);
    const corte = dias === 0 ? periodo.fimIso : new Date(ano, mes, dia + 1).toISOString();
    return { id: Number(linha.id), corte, dias };
  });
}

function montarConsulta(db: DatabaseSync, periodo: PeriodoCalculado): Consulta {
  const ajustes = acharAjustes(db, periodo);
  return {
    sql: CONSULTA,
    valores: [periodo.inicioIso, periodo.fimIso, periodo.inicioIso, periodo.fimIso, JSON.stringify(ajustes), periodo.inicioIso, periodo.fimIso, periodo.periodo.dias],
  };
}

function lerItem(linha: Record<string, unknown>): ItemDeReposicao {
  return {
    id: Number(linha.id),
    sku: String(linha.sku),
    nome: String(linha.nome),
    unidade: String(linha.unidade),
    saldo: Number(linha.saldo),
    minimo: Number(linha.minimo),
    saidas: Number(linha.saidas),
    diasContados: Number(linha.diasContados),
    cobertura: linha.cobertura === null ? null : Number(linha.cobertura),
  };
}

export function listarReposicao(db: DatabaseSync, filtro: { dias?: 30 | 90; pagina?: number }, agora = new Date()): Pagina<ItemDeReposicao> & PeriodoDeReposicao {
  const campos = objeto(filtro, ["dias", "pagina"]);
  const dias = lerDias(campos);
  const pagina = campos.pagina === undefined ? 1 : inteiro(campos, "pagina", "Página", 1, Number.MAX_SAFE_INTEGER);
  const periodo = montarPeriodo(dias, agora);
  const total = Number(db.prepare("SELECT count(*) AS total FROM produtos WHERE ativo = 1").get()?.total);
  const inicio = (pagina - 1) * POR_PAGINA;
  let itens: ItemDeReposicao[] = [];
  if (inicio < total) {
    const consulta = montarConsulta(db, periodo);
    itens = db.prepare(consulta.sql + " LIMIT ? OFFSET ?").all(...consulta.valores, POR_PAGINA, inicio).map(lerItem);
  }
  return { itens, total, pagina, porPagina: POR_PAGINA, ...periodo.periodo };
}

export function reposicaoInteira(db: DatabaseSync, filtro: { dias?: 30 | 90 }, agora = new Date()): { itens: ItemDeReposicao[] } & PeriodoDeReposicao {
  const campos = objeto(filtro, ["dias"]);
  const dias = lerDias(campos);
  const periodo = montarPeriodo(dias, agora);
  const consulta = montarConsulta(db, periodo);
  const itens = db.prepare(consulta.sql).all(...consulta.valores).map(lerItem);
  return { itens, ...periodo.periodo };
}
