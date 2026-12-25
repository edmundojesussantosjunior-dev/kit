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

export interface Pagina<T> {
  itens: T[];
  total: number;
  pagina: number;
  porPagina: number;
}
