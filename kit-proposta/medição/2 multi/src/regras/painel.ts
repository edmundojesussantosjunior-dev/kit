import type { DatabaseSync } from "node:sqlite";
import type { Painel } from "../tipos.ts";

const DIAS = 30;

const doisDigitos = (numero: number) => String(numero).padStart(2, "0");
const dataLocal = (data: Date) => `${String(data.getFullYear()).padStart(4, "0")}-${doisDigitos(data.getMonth() + 1)}-${doisDigitos(data.getDate())}`;

interface Dia {
  rotulo: string;
  inicio: string;
  fim: string;
}

interface Limites {
  de: string;
  ate: string;
  inicio: string;
  fim: string;
  antesInicio: string;
  dias: Dia[];
}

/** 30 dias locais completos até ontem e os 30 dias imediatamente anteriores a `de`. */
function montarLimites(agora: Date): Limites {
  const ano = agora.getFullYear();
  const mes = agora.getMonth();
  const dia = agora.getDate();
  const dias: Dia[] = [];
  for (let i = 0; i < DIAS; i++) {
    dias.push({
      rotulo: dataLocal(new Date(ano, mes, dia - DIAS + i, 12)),
      inicio: new Date(ano, mes, dia - DIAS + i).toISOString(),
      fim: new Date(ano, mes, dia - DIAS + i + 1).toISOString(),
    });
  }
  return {
    de: dataLocal(new Date(ano, mes, dia - DIAS, 12)),
    ate: dataLocal(new Date(ano, mes, dia - 1, 12)),
    inicio: new Date(ano, mes, dia - DIAS).toISOString(),
    fim: new Date(ano, mes, dia).toISOString(),
    antesInicio: new Date(ano, mes, dia - 2 * DIAS).toISOString(),
    dias,
  };
}

/** Movimentos do tipo no intervalo, sem o estorno; o índice movimentos_por_data cobre a contagem. */
const CONTAGEM = `SELECT count(*) AS total
FROM movimentos m
WHERE m.tipo = ? AND m.criado_em >= ? AND m.criado_em < ?
  AND m.estorno_de IS NULL`;

/** Originais que foram estornados em qualquer data e estão no intervalo. */
const ESTORNADAS = `WITH estornos AS MATERIALIZED (
  SELECT e.estorno_de AS movimento_id
  FROM movimentos e
  WHERE e.estorno_de IS NOT NULL
)
SELECT orig.tipo AS tipo, orig.criado_em AS criadoEm
FROM estornos x
CROSS JOIN movimentos orig ON orig.id = x.movimento_id
WHERE orig.estorno_de IS NULL
  AND orig.criado_em >= ? AND orig.criado_em < ?`;

/** O índice único de estorno_de responde max() sem varrer a tabela; nulo quando ninguém foi estornado. */
const temEstorno = (db: DatabaseSync) => typeof db.prepare("SELECT max(estorno_de) AS ultimo FROM movimentos").get()?.ultimo === "number";

export function montarPainel(db: DatabaseSync, agora = new Date()): Painel {
  const limites = montarLimites(agora);
  const totais = db.prepare(`SELECT count(*) AS produtos,
    coalesce(sum(CASE WHEN minimo > 0 AND saldo <= minimo THEN 1 ELSE 0 END), 0) AS baixos
    FROM produtos WHERE ativo = 1`).get();
  const contar = db.prepare(CONTAGEM);
  const contarEm = (tipo: "entrada" | "saida", inicio: string, fim: string) => Number(contar.get(tipo, inicio, fim)?.total);

  const porDia = limites.dias.map((dia) => ({ dia: dia.rotulo, saidas: contarEm("saida", dia.inicio, dia.fim) }));
  let entradas = contarEm("entrada", limites.inicio, limites.fim);
  let saidas = contarEm("saida", limites.inicio, limites.fim);
  let entradasAntes = contarEm("entrada", limites.antesInicio, limites.inicio);
  let saidasAntes = contarEm("saida", limites.antesInicio, limites.inicio);

  if (temEstorno(db)) {
    for (const linha of db.prepare(ESTORNADAS).all(limites.antesInicio, limites.fim)) {
      const tipo = String(linha.tipo);
      const criadoEm = String(linha.criadoEm);
      const antes = criadoEm < limites.inicio;
      if (tipo === "entrada") {
        if (antes) entradasAntes -= 1;
        else entradas -= 1;
      } else if (antes) {
        saidasAntes -= 1;
      } else {
        saidas -= 1;
        const item = porDia[limites.dias.findIndex((dia) => criadoEm >= dia.inicio && criadoEm < dia.fim)];
        if (item !== undefined) item.saidas -= 1;
      }
    }
  }

  return {
    dias: 30,
    de: limites.de,
    ate: limites.ate,
    produtos: Number(totais?.produtos),
    baixos: Number(totais?.baixos),
    entradas,
    saidas,
    entradasAntes,
    saidasAntes,
    porDia,
  };
}
