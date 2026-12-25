/** Contrato entre banco, regras, API e testes. Mudar aqui é decisão da coordenadora (PLAN.md §3). */
export type Papel = "admin" | "operador";
export type TipoDeMovimento = "entrada" | "saida";

export interface Usuario {
  id: number;
  usuario: string;
  nome: string;
  papel: Papel;
  ativo: boolean;
  /** Sobe a cada edição, menos na troca de senha; quem edita devolve a que leu. */
  versao: number;
}

export interface Produto {
  id: number;
  sku: string;
  nome: string;
  unidade: string;
  minimo: number;
  saldo: number;
  /** Sobe a cada mudança de cadastro; quem edita devolve a que leu. */
  versao: number;
}

export interface Movimento {
  id: number;
  produtoId: number;
  tipo: TipoDeMovimento;
  quantidade: number;
  motivo: string;
  /** Nome de quem fez. */
  autor: string;
  autorId: number;
  /** ISO 8601 em UTC. */
  criadoEm: string;
  /** Movimento que este desfaz, ou null. */
  estornoDe: number | null;
  /** Já existe um estorno deste movimento. */
  estornado: boolean;
}

/** Uma linha da planilha, já com números. `linha` é a posição no arquivo: o cabeçalho é a 1. */
export interface LinhaDeImportacao {
  linha: number;
  sku: string;
  nome: string;
  unidade: string;
  minimo: number;
  saldo: number;
}

export interface ResultadoDaLinha {
  linha: number;
  /** `pulada`: o SKU já existe, e o cadastro dele não muda. */
  resultado: "gravada" | "pulada" | "recusada";
  /** `null` só em `gravada`. */
  motivo: string | null;
}

export interface Importacao {
  id: number;
  arquivo: string;
  autor: string;
  criadaEm: string;
  desfeitaEm: string | null;
  gravadas: number;
  puladas: number;
  recusadas: number;
  /** Soma dos saldos iniciais gravados; é o que se compara com o arquivo. */
  unidades: number;
}

/** Contagem de movimentos, não de quantidades: "3 kg + 2 un" não é número de nada. Estorno e estornado não contam. */
export interface Painel {
  /** Sempre 30 dias locais completos, até ontem. */
  dias: 30;
  de: string;
  ate: string;
  produtos: number;
  /** Produtos ativos no estoque mínimo ou abaixo dele. */
  baixos: number;
  entradas: number;
  saidas: number;
  /** Os 30 dias anteriores a `de`. */
  entradasAntes: number;
  saidasAntes: number;
  /** Um item por dia, do mais antigo ao mais novo, inclusive os dias sem saída. */
  porDia: { dia: string; saidas: number }[];
}

export interface ItemDeReposicao {
  id: number;
  sku: string;
  nome: string;
  unidade: string;
  saldo: number;
  minimo: number;
  /** Saídas do período, sem as estornadas nem os estornos. */
  saidas: number;
  /** Dias completos que entraram na conta: menos que o período se o produto é mais novo que ele. */
  diasContados: number;
  /** Dias que o saldo ainda dura no ritmo do período; `null` quando não houve saída. */
  cobertura: number | null;
}

/** Período em dias locais completos; `ate` é ontem, incluído. */
export interface PeriodoDeReposicao { dias: 30 | 90; de: string; ate: string }

export interface Pagina<T> {
  itens: T[];
  total: number;
  pagina: number;
  porPagina: number;
}
