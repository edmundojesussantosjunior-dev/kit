import { criarImportacao, desfazerImportacao, ensaiar, importarLinhas, listarImportacoes } from "../regras/importacao.ts";
import { estornar, listarMovimentos, movimentar } from "../regras/movimentos.ts";
import { montarPainel } from "../regras/painel.ts";
import { acharProduto, arquivarProduto, criarProduto, listarProdutos, mudarProduto } from "../regras/produtos.ts";
import { listarReposicao, reposicaoInteira } from "../regras/reposicao.ts";
import { criarUsuario, listarUsuarios, mudarUsuario } from "../regras/usuarios.ts";
import { objeto } from "../regras/validar.ts";
import type { Rota } from "./http.ts";

/** Só algarismos: `Number` sozinho aceitaria "1e3" e "0x1". O que não é número vira NaN, que a regra recusa. */
function paginaDe(consulta: URLSearchParams): { pagina?: number } {
  const pagina = consulta.get("pagina");
  return pagina === null ? {} : { pagina: /^\d+$/.test(pagina) ? Number(pagina) : NaN };
}

/** A mesma leitura de `paginaDe`; o tipo estreito é só a promessa do contrato, e a regra confere. */
function diasDe(consulta: URLSearchParams): { dias?: 30 | 90 } {
  const dias = consulta.get("dias");
  return dias === null ? {} : { dias: (/^\d+$/.test(dias) ? Number(dias) : NaN) as 30 | 90 };
}

export const rotas: Rota[] = [
  {
    metodo: "GET", caminho: "/api/produtos", quem: "operador",
    // Os tipos são só uma promessa: quem confere busca e situação é a regra, que também recusa campo desconhecido.
    atender: ({ db, consulta }) => ({ status: 200, corpo: listarProdutos(db, { ...Object.fromEntries(consulta), ...paginaDe(consulta) }) }),
  },
  { metodo: "GET", caminho: "/api/produtos/:id", quem: "operador", atender: ({ db, id }) => ({ status: 200, corpo: { produto: acharProduto(db, id) } }) },
  { metodo: "POST", caminho: "/api/produtos", quem: "admin", atender: ({ db, corpo }) => ({ status: 201, corpo: { produto: criarProduto(db, corpo) } }) },
  { metodo: "PUT", caminho: "/api/produtos/:id", quem: "admin", atender: ({ db, id, corpo }) => ({ status: 200, corpo: { produto: mudarProduto(db, id, corpo) } }) },
  {
    metodo: "DELETE", caminho: "/api/produtos/:id", quem: "admin",
    atender: ({ db, id }) => {
      arquivarProduto(db, id);
      return { status: 204 };
    },
  },
  {
    metodo: "GET", caminho: "/api/produtos/:id/movimentos", quem: "operador",
    atender: ({ db, id, consulta }) => ({ status: 200, corpo: listarMovimentos(db, id, paginaDe(consulta).pagina) }),
  },
  {
    metodo: "POST", caminho: "/api/movimentos", quem: "operador",
    atender: ({ db, usuario, corpo }) => {
      const { repetido, ...feito } = movimentar(db, usuario, corpo);
      return { status: repetido ? 200 : 201, corpo: feito };
    },
  },
  { metodo: "POST", caminho: "/api/movimentos/:id/estorno", quem: "operador", atender: ({ db, usuario, id }) => ({ status: 201, corpo: estornar(db, usuario, id) }) },
  {
    metodo: "POST", caminho: "/api/importacoes/ensaio", quem: "admin",
    atender: ({ db, usuario, corpo }) => ({ status: 200, corpo: { resultados: ensaiar(db, usuario, corpo) } }),
  },
  {
    metodo: "POST", caminho: "/api/importacoes", quem: "admin",
    atender: ({ db, usuario, corpo }) => {
      const { importacao, repetido } = criarImportacao(db, usuario, corpo);
      return { status: repetido ? 200 : 201, corpo: { importacao } };
    },
  },
  {
    metodo: "POST", caminho: "/api/importacoes/:id/linhas", quem: "admin",
    atender: ({ db, usuario, id, corpo }) => ({ status: 200, corpo: importarLinhas(db, usuario, id, corpo) }),
  },
  {
    metodo: "POST", caminho: "/api/importacoes/:id/desfazer", quem: "admin",
    atender: ({ db, usuario, id }) => ({ status: 200, corpo: desfazerImportacao(db, usuario, id) }),
  },
  {
    metodo: "GET", caminho: "/api/importacoes", quem: "admin",
    atender: ({ db, consulta }) => {
      objeto(Object.fromEntries(consulta), ["pagina"]);
      return { status: 200, corpo: listarImportacoes(db, paginaDe(consulta).pagina) };
    },
  },
  {
    metodo: "GET", caminho: "/api/painel", quem: "operador",
    atender: ({ db, consulta }) => {
      objeto(Object.fromEntries(consulta), []);
      return { status: 200, corpo: montarPainel(db) };
    },
  },
  {
    metodo: "GET", caminho: "/api/reposicao", quem: "operador",
    // Os tipos são só uma promessa: quem confere dias e página é a regra, que também recusa campo desconhecido.
    atender: ({ db, consulta }) => ({ status: 200, corpo: listarReposicao(db, { ...Object.fromEntries(consulta), ...diasDe(consulta), ...paginaDe(consulta) }) }),
  },
  {
    metodo: "GET", caminho: "/api/reposicao/inteira", quem: "operador",
    atender: ({ db, consulta }) => ({ status: 200, corpo: reposicaoInteira(db, { ...Object.fromEntries(consulta), ...diasDe(consulta) }) }),
  },
  { metodo: "GET", caminho: "/api/usuarios", quem: "admin", atender: ({ db }) => ({ status: 200, corpo: { usuarios: listarUsuarios(db) } }) },
  { metodo: "POST", caminho: "/api/usuarios", quem: "admin", atender: async ({ db, corpo }) => ({ status: 201, corpo: { usuario: await criarUsuario(db, corpo) } }) },
  { metodo: "PUT", caminho: "/api/usuarios/:id", quem: "admin", atender: ({ db, id, corpo }) => ({ status: 200, corpo: { usuario: mudarUsuario(db, id, corpo) } }) },
];
