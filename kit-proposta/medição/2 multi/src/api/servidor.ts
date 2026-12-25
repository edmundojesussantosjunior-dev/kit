import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { join } from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { ErroDeRegra } from "../erros.ts";
import { entrar, sair, trocarSenha, usuarioDaSessao } from "../regras/usuarios.ts";
import { ErroHttp, lerCorpo, respostaDaRecusa, type Resposta, type Rota } from "./http.ts";
import { rotas } from "./rotas.ts";

/** A mesma duração da sessão no banco (SG4). */
const VALIDADE_DO_COOKIE = 12 * 60 * 60;
/** Quanto um pedido tem para chegar inteiro (SG8). É o padrão do Node, escrito aqui para não mudar com ele. */
const PRAZO_DO_ENVIO = 5 * 60_000;
const CABECALHOS = {
  "Content-Security-Policy": "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Cache-Control": "no-store",
};

const cookie = (token: string, validade: number) => ({ "Set-Cookie": `sessao=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${validade}` });

export const rotasDeAcesso: Rota[] = [
  {
    metodo: "POST", caminho: "/api/entrar", quem: "publica",
    atender: async ({ db, corpo, origem }) => {
      const { usuario, token } = await entrar(db, corpo, origem);
      return { status: 200, corpo: { usuario }, cabecalhos: cookie(token, VALIDADE_DO_COOKIE) };
    },
  },
  {
    metodo: "POST", caminho: "/api/sair", quem: "operador",
    atender: ({ db, token }) => {
      sair(db, token);
      return { status: 204, cabecalhos: cookie("", 0) };
    },
  },
  { metodo: "GET", caminho: "/api/eu", quem: "operador", atender: ({ usuario }) => ({ status: 200, corpo: { usuario } }) },
  {
    metodo: "GET", caminho: "/api/saude", quem: "publica",
    atender: ({ db }) => {
      try {
        db.prepare("SELECT * FROM usuarios LIMIT 1").get();
        return { status: 200, corpo: { ok: true } };
      } catch (causa) {
        throw new ErroHttp(503, "indisponivel", "O sistema não está conseguindo ler os dados.", {}, causa);
      }
    },
  },
  {
    metodo: "POST", caminho: "/api/senha", quem: "operador",
    atender: async ({ db, usuario, corpo, token }) => {
      await trocarSenha(db, usuario.id, corpo, token);
      return { status: 204 };
    },
  },
];

interface Arquivo { tipo: string; bytes: Buffer }

/** Lidos uma vez, ao iniciar: o caminho pedido só é procurado nesta lista e nunca chega ao disco (SG9). */
function lerTela(pasta: string): Map<string, Arquivo> {
  const tela = new Map<string, Arquivo>();
  const incluir = (caminho: string, nome: string, tipo: string) => tela.set(caminho, { tipo: `${tipo}; charset=utf-8`, bytes: readFileSync(join(pasta, nome)) });
  if (existsSync(join(pasta, "index.html"))) for (const caminho of ["/", "/index.html"]) incluir(caminho, "index.html", "text/html");
  if (existsSync(join(pasta, "estilo.css"))) incluir("/estilo.css", "estilo.css", "text/css");
  if (existsSync(join(pasta, "dist"))) {
    for (const item of readdirSync(join(pasta, "dist"), { withFileTypes: true })) {
      if (item.isFile() && item.name.endsWith(".js")) incluir(`/dist/${item.name}`, `dist/${item.name}`, "text/javascript");
    }
  }
  return tela;
}

/** Só `id` inteiro positivo casa; 15 algarismos cabem com folga num inteiro seguro. */
const padraoDe = (caminho: string) => new RegExp(`^${caminho.replace(":id", "([1-9]\\d{0,14})")}$`);

/** SG6. O esquema fica de fora: atrás de um proxy HTTPS, o servidor não sabe qual a pessoa usou. */
function recusarOutraOrigem({ headers }: IncomingMessage): void {
  const { origin, host } = headers;
  const site = headers["sec-fetch-site"];
  const deFora = origin !== undefined && (!URL.canParse(origin) || new URL(origin).host !== host);
  if (deFora || (site !== undefined && site !== "same-origin" && site !== "none")) throw new ErroDeRegra("proibido", "Este pedido veio de outro endereço.");
}

function autorizar(db: DatabaseSync, quem: "operador" | "admin", token: string) {
  const usuario = usuarioDaSessao(db, token);
  if (usuario === undefined) throw new ErroDeRegra("sem-sessao", "Entre para continuar.");
  if (quem === "admin" && usuario.papel !== "admin") throw new ErroDeRegra("proibido", "Só admin pode fazer isto.");
  return { usuario, token };
}

export function criarServidor(db: DatabaseSync, { pastaWeb = join(import.meta.dirname, "../../web"), registrar = console.error }: { pastaWeb?: string; registrar?: (linha: string) => void } = {}): Server {
  const tela = lerTela(pastaWeb);
  const tabela = [...rotasDeAcesso, ...rotas].map((rota) => ({ rota, padrao: padraoDe(rota.caminho) }));

  async function atender(req: IncomingMessage, caminho: string, consulta: string): Promise<Resposta> {
    const daqui = tabela.filter(({ padrao }) => padrao.test(caminho));
    if (daqui.length === 0) throw new ErroDeRegra("nao-encontrado", "Este endereço não existe.");
    const achada = daqui.find(({ rota }) => rota.metodo === req.method);
    if (achada === undefined) throw metodoErrado(daqui.map(({ rota }) => rota.metodo).join(", "));
    const { rota, padrao } = achada;
    if (rota.metodo !== "GET") recusarOutraOrigem(req);

    const token = /(?:^|;\s*)sessao=([^;]*)/.exec(req.headers.cookie ?? "")?.[1] ?? "";
    // Antes do corpo, para quem não pode não ocupar memória.
    if (rota.quem !== "publica") autorizar(db, rota.quem, token);
    const corpo = rota.metodo === "GET" ? undefined : await lerCorpo(req);
    const pedido = { db, id: Number(padrao.exec(caminho)?.[1] ?? 0), consulta: new URLSearchParams(consulta), corpo, origem: req.socket.remoteAddress ?? "desconhecida" };
    if (rota.quem === "publica") return rota.atender(pedido);
    // De novo: a sessão pode ter caído enquanto o corpo chegava.
    return rota.atender({ ...pedido, ...autorizar(db, rota.quem, token) });
  }

  const servidor = createServer({ requestTimeout: PRAZO_DO_ENVIO }, async (req, res) => {
    const [caminho = "", ...resto] = (req.url ?? "").split("?");
    const consulta = resto.join("?");
    for (const [nome, valor] of Object.entries(CABECALHOS)) res.setHeader(nome, valor);
    try {
      const arquivo = tela.get(caminho);
      if (arquivo === undefined) responder(res, await atender(req, caminho, consulta));
      else if (req.method !== "GET") throw metodoErrado("GET");
      else res.writeHead(200, { "Content-Type": arquivo.tipo, "Cache-Control": "no-cache" }).end(arquivo.bytes);
    } catch (erro) {
      const recusa = respostaDaRecusa(erro);
      const causa = erro instanceof Error ? erro.cause : undefined;
      if (recusa === undefined || causa !== undefined) {
        const detalhe = recusa === undefined ? erro : causa;
        registrar(`${new Date().toISOString()} ${req.method} ${caminho} ${detalhe instanceof Error ? detalhe.stack : String(detalhe)}`);
      }
      responder(res, recusa ?? { status: 500, corpo: { erro: { codigo: "interno", mensagem: "Algo deu errado aqui. Tente de novo em instantes." } } });
    }
  });
  // Sem isto, o Node responde 417 sozinho a um Expect que não conhece, sem os cabeçalhos (SG8) nem o formato do erro (AP2).
  servidor.on("checkExpectation", (req, res) => servidor.emit("request", req, res));
  return servidor;
}

const metodoErrado = (aceitos: string) => new ErroHttp(405, "metodo", "Este endereço não aceita este método.", { Allow: aceitos });

function responder(res: ServerResponse, { status, corpo, cabecalhos }: Resposta): void {
  if (corpo === undefined) {
    res.writeHead(status, cabecalhos).end();
    return;
  }
  const texto = JSON.stringify(corpo);
  res.writeHead(status, { ...cabecalhos, "Content-Type": "application/json; charset=utf-8" }).end(texto);
}
