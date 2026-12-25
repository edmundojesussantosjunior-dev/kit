// Única porta para a API (FR3). Os tipos repetem os de src/tipos.ts: a tela não importa código do servidor.
export type Papel = "admin" | "operador";
export type TipoDeMovimento = "entrada" | "saida";
export interface Usuario { id: number; usuario: string; nome: string; papel: Papel; ativo: boolean; versao: number }
export interface Produto { id: number; sku: string; nome: string; unidade: string; minimo: number; saldo: number; versao: number }
export interface Movimento {
  id: number; produtoId: number; tipo: TipoDeMovimento; quantidade: number; motivo: string; autor: string; autorId: number;
  criadoEm: string; estornoDe: number | null; estornado: boolean;
}
export interface LinhaDeImportacao { linha: number; sku: string; nome: string; unidade: string; minimo: number; saldo: number }
export interface ResultadoDaLinha { linha: number; resultado: "gravada" | "pulada" | "recusada"; motivo: string | null }
export interface Importacao {
  id: number; arquivo: string; autor: string; criadaEm: string; desfeitaEm: string | null;
  gravadas: number; puladas: number; recusadas: number; unidades: number;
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
  id: number; sku: string; nome: string; unidade: string; saldo: number; minimo: number;
  saidas: number; diasContados: number; cobertura: number | null;
}
export interface PeriodoDeReposicao { dias: 30 | 90; de: string; ate: string }
export interface Pagina<T> { itens: T[]; total: number; pagina: number; porPagina: number }

/** A mensagem do servidor vai para a tela como veio. Sem resposta dele, o código é `sem-conexao`. */
export class ErroDaApi extends Error {
  readonly codigo: string;
  readonly campo: string | undefined;
  constructor(codigo: string, mensagem: string, campo?: string) {
    super(mensagem);
    this.codigo = codigo;
    this.campo = campo;
  }
}

const CHAVE_DA_CONTA = "conta";
let conta: string | null = null;
/** Muda a cada entrada ou saída nesta aba, para um 401 atrasado não derrubar quem acabou de entrar. */
let versaoDaConta = 0;
let aoPerderSessao = () => {};
let aoMudarConta = () => {};

/** `perdida`: o servidor não reconhece a sessão. `mudou`: outra aba entrou com outra conta ou saiu. */
export function observarSessao(perdida: () => void, mudou: () => void): void {
  aoPerderSessao = perdida;
  aoMudarConta = mudou;
  addEventListener("storage", (evento) => { if (evento.key === CHAVE_DA_CONTA || evento.key === null) mudou(); });
}

/** Diz de quem é a tela desta aba. As abas dividem o cookie, então dividem também esta marca. */
export function assumirConta(usuario: Usuario | null): void {
  conta = usuario === null ? null : String(usuario.id);
  versaoDaConta++;
  try {
    if (conta === null) localStorage.removeItem(CHAVE_DA_CONTA);
    // Com a marca já certa não há o que gravar, e falhar à toa a apagaria: a outra aba a regravaria, sem fim.
    else if (localStorage.getItem(CHAVE_DA_CONTA) !== conta) localStorage.setItem(CHAVE_DA_CONTA, conta);
  } catch (erro) {
    // A marca não foi gravada (com o armazenamento cheio, ler ainda funciona): compará-la recusaria todo envio.
    conta = null;
    console.warn("Sem armazenamento local: a troca de conta em outra aba só é notada ao voltar o foco.", erro);
    try {
      // A marca antiga diria à outra aba, ainda na conta anterior, que nada mudou.
      localStorage.removeItem(CHAVE_DA_CONTA);
    } catch (outro) {
      console.warn("A marca da conta anterior não pôde ser apagada.", outro);
    }
  }
}

function contaMudouEmOutraAba(): boolean {
  if (conta === null) return false;
  try {
    return localStorage.getItem(CHAVE_DA_CONTA) !== conta;
  } catch {
    // Já avisado em assumirConta; a conferência ao voltar o foco continua valendo.
    return false;
  }
}

async function pedir<T>(metodo: string, caminho: string, { corpo, sinal }: { corpo?: unknown; sinal?: AbortSignal | undefined } = {}): Promise<T> {
  // Antes de enviar: o clique que devolve o foco à aba pode ser o próprio "Salvar", com o cookie já de outra pessoa.
  if (metodo !== "GET" && caminho !== "/entrar" && contaMudouEmOutraAba()) {
    aoMudarConta();
    throw new ErroDaApi("sem-sessao", "A conta mudou em outra aba. Nada foi enviado.");
  }
  const versao = versaoDaConta;
  let resposta: Response;
  let texto: string;
  try {
    resposta = await fetch(`/api${caminho}`, {
      method: metodo,
      signal: sinal ?? null,
      ...(corpo === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) }),
    });
    texto = await resposta.text();
  } catch (erro) {
    if (sinal?.aborted) throw erro;
    throw new ErroDaApi("sem-conexao", "Não deu para falar com o servidor. Confira a conexão e tente de novo.");
  }
  let dados: unknown;
  try {
    dados = texto === "" ? undefined : JSON.parse(texto);
  } catch {
    throw new ErroDaApi("interno", "O servidor respondeu algo que esta tela não entende. Tente de novo em instantes.");
  }
  if (resposta.ok) return dados as T;
  const recusa = (dados as { erro?: { codigo: string; mensagem: string; campo?: string } } | undefined)?.erro;
  const erro = new ErroDaApi(recusa?.codigo ?? "interno", recusa?.mensagem ?? "O servidor não conseguiu responder. Tente de novo em instantes.", recusa?.campo);
  if (erro.codigo === "sem-sessao" && versao === versaoDaConta) aoPerderSessao();
  throw erro;
}

function consulta(valores: Record<string, string | number | undefined>): string {
  const partes = new URLSearchParams();
  for (const [nome, valor] of Object.entries(valores)) if (valor !== undefined && valor !== "") partes.set(nome, String(valor));
  return partes.size === 0 ? "" : `?${partes}`;
}

type Resultado = { movimento: Movimento; saldo: number };
type Sinal = AbortSignal | undefined;

export const api = {
  entrar: (corpo: { usuario: string; senha: string }) => pedir<{ usuario: Usuario }>("POST", "/entrar", { corpo }),
  sair: () => pedir<void>("POST", "/sair"),
  eu: () => pedir<{ usuario: Usuario }>("GET", "/eu"),
  trocarSenha: (corpo: { atual: string; nova: string }) => pedir<void>("POST", "/senha", { corpo }),
  produtos: (filtro: { busca?: string; situacao?: "todos" | "baixo"; ordem?: "nome" | "sku" | "saldo"; sentido?: "asc" | "desc"; pagina?: number }, sinal?: Sinal) => pedir<Pagina<Produto>>("GET", `/produtos${consulta(filtro)}`, { sinal }),
  produto: (id: number, sinal?: Sinal) => pedir<{ produto: Produto }>("GET", `/produtos/${id}`, { sinal }),
  criarProduto: (corpo: { sku: string; nome: string; unidade: string; minimo: number }) => pedir<{ produto: Produto }>("POST", "/produtos", { corpo }),
  editarProduto: (id: number, corpo: { nome: string; unidade: string; minimo: number; versao: number }) => pedir<{ produto: Produto }>("PUT", `/produtos/${id}`, { corpo }),
  arquivarProduto: (id: number) => pedir<void>("DELETE", `/produtos/${id}`),
  movimentos: (produtoId: number, pagina: number, sinal?: Sinal) => pedir<Pagina<Movimento>>("GET", `/produtos/${produtoId}/movimentos${consulta({ pagina })}`, { sinal }),
  movimentar: (corpo: { produtoId: number; tipo: TipoDeMovimento; quantidade: number; motivo: string; chave: string }) => pedir<Resultado>("POST", "/movimentos", { corpo }),
  estornar: (id: number) => pedir<Resultado>("POST", `/movimentos/${id}/estorno`),
  ensaiarImportacao: (linhas: LinhaDeImportacao[]) => pedir<{ resultados: ResultadoDaLinha[] }>("POST", "/importacoes/ensaio", { corpo: { linhas } }),
  criarImportacao: (corpo: { arquivo: string; chave: string }) => pedir<{ importacao: Importacao }>("POST", "/importacoes", { corpo }),
  importarLinhas: (id: number, linhas: LinhaDeImportacao[]) => pedir<{ resultados: ResultadoDaLinha[]; importacao: Importacao }>("POST", `/importacoes/${id}/linhas`, { corpo: { linhas } }),
  desfazerImportacao: (id: number) => pedir<{ importacao: Importacao; desfeitos: number; mantidos: string[] }>("POST", `/importacoes/${id}/desfazer`),
  importacoes: (pagina: number, sinal?: Sinal) => pedir<Pagina<Importacao>>("GET", `/importacoes${consulta({ pagina })}`, { sinal }),
  painel: (sinal?: Sinal) => pedir<Painel>("GET", "/painel", { sinal }),
  reposicao: (filtro: { dias: 30 | 90; pagina: number }, sinal?: Sinal) => pedir<Pagina<ItemDeReposicao> & PeriodoDeReposicao>("GET", `/reposicao${consulta(filtro)}`, { sinal }),
  reposicaoInteira: (dias: 30 | 90) => pedir<{ itens: ItemDeReposicao[] } & PeriodoDeReposicao>("GET", `/reposicao/inteira${consulta({ dias })}`),
  usuarios: (sinal?: Sinal) => pedir<{ usuarios: Usuario[] }>("GET", "/usuarios", { sinal }),
  criarUsuario: (corpo: { usuario: string; nome: string; papel: Papel; senha: string }) => pedir<{ usuario: Usuario }>("POST", "/usuarios", { corpo }),
  editarUsuario: (id: number, corpo: { nome: string; papel: Papel; ativo: boolean; versao: number }) => pedir<{ usuario: Usuario }>("PUT", `/usuarios/${id}`, { corpo }),
};
