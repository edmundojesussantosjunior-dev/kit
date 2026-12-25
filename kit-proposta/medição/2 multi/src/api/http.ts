import type { IncomingMessage } from "node:http";
import type { DatabaseSync } from "node:sqlite";
import { ErroDeRegra, type CodigoDeErro } from "../erros.ts";
import type { Usuario } from "../tipos.ts";

const LIMITE_DO_CORPO = 64 * 1024;

export interface Pedido {
  db: DatabaseSync;
  /** O `:id` do caminho; 0 em rota sem ele. */
  id: number;
  consulta: URLSearchParams;
  /** `undefined` quando o pedido vem sem corpo. */
  corpo: unknown;
  /** Endereço de quem conectou. */
  origem: string;
}

export interface PedidoComSessao extends Pedido {
  usuario: Usuario;
  token: string;
}

export interface Resposta {
  status: number;
  corpo?: unknown;
  cabecalhos?: Record<string, string>;
}

/** `operador` é qualquer pessoa com sessão; admin também pode. */
export type Rota = { metodo: "GET" | "POST" | "PUT" | "DELETE"; caminho: string } & (
  | { quem: "publica"; atender: (pedido: Pedido) => Resposta | Promise<Resposta> }
  | { quem: "operador" | "admin"; atender: (pedido: PedidoComSessao) => Resposta | Promise<Resposta> }
);

/** Recusa que só existe em HTTP; as outras são `ErroDeRegra`. */
export class ErroHttp extends Error {
  readonly status: number;
  readonly codigo: string;
  readonly cabecalhos: Record<string, string>;
  constructor(status: number, codigo: string, mensagem: string, cabecalhos: Record<string, string> = {}, causa?: unknown) {
    super(mensagem, causa === undefined ? undefined : { cause: causa });
    this.status = status;
    this.codigo = codigo;
    this.cabecalhos = cabecalhos;
  }
}

const STATUS: Record<CodigoDeErro, number> = {
  "invalido": 400,
  "credenciais": 401,
  "sem-sessao": 401,
  "proibido": 403,
  "nao-encontrado": 404,
  "sku-repetido": 409,
  "usuario-repetido": 409,
  "saldo-insuficiente": 409,
  "tem-saldo": 409,
  "ja-estornado": 409,
  "estorno-de-estorno": 409,
  "versao-antiga": 409,
  "chave-repetida": 409,
  "ultimo-admin": 409,
  "ja-desfeita": 409,
  "muitas-tentativas": 429,
};

/** A resposta de uma recusa esperada, ou `undefined` se o erro é defeito. */
export function respostaDaRecusa(erro: unknown): Resposta | undefined {
  if (erro instanceof ErroHttp) return { status: erro.status, corpo: { erro: { codigo: erro.codigo, mensagem: erro.message } }, cabecalhos: erro.cabecalhos };
  if (!(erro instanceof ErroDeRegra)) return undefined;
  return {
    status: STATUS[erro.codigo],
    corpo: { erro: { codigo: erro.codigo, mensagem: erro.message, campo: erro.campo } },
    cabecalhos: erro.esperar === undefined ? {} : { "Retry-After": String(erro.esperar) },
  };
}

export async function lerCorpo(req: IncomingMessage): Promise<unknown> {
  if (req.headers["transfer-encoding"] === undefined && Number(req.headers["content-length"] ?? 0) === 0) return undefined;
  if (req.headers["content-type"]?.split(";")[0]?.trim().toLowerCase() !== "application/json") {
    throw new ErroHttp(415, "tipo-de-conteudo", "Envie os dados em application/json.");
  }
  const bytes = await lerBytes(req);
  try {
    // "fatal": byte que não é UTF-8 é recusado, em vez de virar "�" no cadastro.
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    // Sem repassar o erro original: a mensagem dele traz um pedaço do corpo.
    throw new ErroDeRegra("invalido", "Os dados enviados não são um JSON válido.");
  }
}

function lerBytes(req: IncomingMessage): Promise<Buffer> {
  return new Promise((resolver, recusar) => {
    // Um bloco que dobra quando falta espaço, e não a lista dos pedaços: em pedaços de 1 byte, os objetos dela ocupariam centenas de vezes o corpo.
    let bloco = Buffer.alloc(0);
    let total = 0;
    // Passou do limite, o resto é lido e descartado, e a recusa espera o fim do envio: responder no meio às vezes derruba a conexão, e a pessoa perde o 413.
    req.on("data", (parte: Buffer) => {
      const inicio = total;
      total += parte.length;
      if (total > LIMITE_DO_CORPO) {
        bloco = Buffer.alloc(0);
        return;
      }
      if (total > bloco.length) {
        const maior = Buffer.alloc(Math.min(LIMITE_DO_CORPO, Math.max(total, bloco.length * 2)));
        bloco.copy(maior);
        bloco = maior;
      }
      parte.copy(bloco, inicio);
    });
    req.on("end", () => {
      if (total <= LIMITE_DO_CORPO) resolver(bloco.subarray(0, total));
      else recusar(new ErroHttp(413, "grande-demais", "Os dados enviados passam de 64 KB."));
    });
    req.on("error", () => recusar(new ErroDeRegra("invalido", "O pedido chegou incompleto.")));
  });
}
