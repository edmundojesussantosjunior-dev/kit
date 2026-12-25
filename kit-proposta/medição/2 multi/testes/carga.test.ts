// AP3 (protocolos/api.md): o que um corpo pode ocupar de memória, contado também quando ele chega em pedaços minúsculos.
import assert from "node:assert/strict";
import { once } from "node:events";
import { connect, type AddressInfo } from "node:net";
import { test, type TestContext } from "node:test";
import { setImmediate as proximaVolta } from "node:timers/promises";
import { setFlagsFromString } from "node:v8";
import { runInNewContext } from "node:vm";
import { rotas } from "../src/api/rotas.ts";
import { criarServidor } from "../src/api/servidor.ts";
import { abrirBanco } from "../src/banco/conexao.ts";

const MB = 1024 * 1024;
const recebidos: unknown[] = [];
// Rota só deste arquivo: sem sessão, como a de entrar, e mostra o corpo que chegou.
rotas.push({ metodo: "POST", caminho: "/api/carga", quem: "publica", atender: ({ corpo }) => { recebidos.push(corpo); return { status: 204 }; } });

async function preparar(t: TestContext) {
  const db = abrirBanco(":memory:");
  const servidor = criarServidor(db);
  servidor.listen(0, "127.0.0.1");
  await once(servidor, "listening");
  t.after(async () => {
    servidor.closeAllConnections();
    await new Promise((pronto) => servidor.close(pronto));
    db.close();
  });
  return { servidor, port: (servidor.address() as AddressInfo).port };
}

const CABECALHO = "POST /api/carga HTTP/1.1\r\nHost: x\r\nConnection: close\r\nContent-Type: application/json\r\nTransfer-Encoding: chunked\r\n\r\n";
/** Cada byte num pedaço só dele. */
const deUmEmUm = (corpo: string) => Buffer.from([...Buffer.from(corpo)].map((byte) => `1\r\n${String.fromCharCode(byte)}\r\n`).join(""), "latin1");

test("AP3: corpo em pedaços de 1 byte ocupa o tamanho dele, e não um objeto por pedaço", async (t) => {
  const { servidor, port } = await preparar(t);
  setFlagsFromString("--expose-gc");
  const coletar = runInNewContext("gc") as () => void;
  const emUso = async () => {
    // Duas vezes: a segunda espera a limpeza que a primeira deixou correndo.
    for (let i = 0; i < 2; i++) { coletar(); await proximaVolta(); }
    const { heapUsed, arrayBuffers } = process.memoryUsage();
    return heapUsed + arrayBuffers;
  };
  const CONEXOES = 10;
  const TAMANHO = 65_000;
  const chegouTudo = new Promise<void>((pronto) => {
    let total = 0;
    servidor.on("request", (req) => req.on("data", (parte: Buffer) => { if ((total += parte.length) === CONEXOES * TAMANHO) pronto(); }));
  });
  // Um bloco só, enviado por todas: o que crescer é do servidor.
  const pedacos = deUmEmUm("1".repeat(TAMANHO));
  const antes = await emUso();
  const conexoes = Array.from({ length: CONEXOES }, () => connect(port, "127.0.0.1"));
  t.after(() => { for (const conexao of conexoes) conexao.destroy(); });
  for (const conexao of conexoes) {
    conexao.write(CABECALHO);
    conexao.write(pedacos);
  }
  await chegouTudo;
  // Sem terminar o envio: depois do fim, até o que foi guardado já pode ser coletado.
  const cresceu = (await emUso()) - antes;
  assert.ok(cresceu < 16 * MB, `${Math.round(cresceu / MB)} MB guardados para ${CONEXOES} corpos de 64 KB`);
});

test("AP3: corpo em pedaços de 1 byte chega inteiro e na ordem", async (t) => {
  const { port } = await preparar(t);
  const enviado = { nome: "Pão de açúcar", numeros: Array.from({ length: 3000 }, (_, i) => i) };
  const conexao = connect(port, "127.0.0.1");
  conexao.end(Buffer.concat([Buffer.from(CABECALHO), deUmEmUm(JSON.stringify(enviado)), Buffer.from("0\r\n\r\n")]));
  const [resposta] = await once(conexao, "data");
  assert.match(String(resposta), /^HTTP\/1\.1 204 /);
  assert.deepEqual(recebidos, [enviado]);
});
