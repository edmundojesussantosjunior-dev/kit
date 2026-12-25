// A porta da tela para a API (web/src/api.ts): FR3 de protocolos/front.md e o contrato de protocolos/api.md.
import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { rotas } from "../src/api/rotas.ts";
import { rotasDeAcesso } from "../src/api/servidor.ts";
import type * as servidor from "../src/tipos.ts";
import type * as tela from "../web/src/api.ts";
import { api, assumirConta, ErroDaApi, observarSessao } from "../web/src/api.ts";

const ana: tela.Usuario = { id: 1, usuario: "ana", nome: "Ana", papel: "admin", ativo: true, versao: 1 };

type Iguais<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
// Quem confere é o `npm run tipos`, não a execução: um campo diferente entre a tela e o servidor deixa de aceitar o `true`.
({ usuario: true, produto: true, movimento: true, pagina: true }) satisfies {
  usuario: Iguais<tela.Usuario, servidor.Usuario>;
  produto: Iguais<tela.Produto, servidor.Produto>;
  movimento: Iguais<tela.Movimento, servidor.Movimento>;
  pagina: Iguais<tela.Pagina<tela.Produto>, servidor.Pagina<servidor.Produto>>;
};

/** Uma chamada de cada função. O id é sempre 7, e nenhum outro número é 7, para trocar argumentos aparecer no caminho. */
const chamadas = {
  entrar: () => api.entrar({ usuario: "ana", senha: "" }),
  sair: () => api.sair(),
  eu: () => api.eu(),
  trocarSenha: () => api.trocarSenha({ atual: "", nova: "" }),
  produtos: () => api.produtos({ busca: "a&b", situacao: "baixo", pagina: 2 }),
  produto: () => api.produto(7),
  criarProduto: () => api.criarProduto({ sku: "PAR-1", nome: "Parafuso", unidade: "un", minimo: 5 }),
  editarProduto: () => api.editarProduto(7, { nome: "Parafuso", unidade: "un", minimo: 5, versao: 1 }),
  arquivarProduto: () => api.arquivarProduto(7),
  movimentos: () => api.movimentos(7, 2),
  movimentar: () => api.movimentar({ produtoId: 7, tipo: "entrada", quantidade: 1, motivo: "Compra", chave: "chave-0001" }),
  estornar: () => api.estornar(7),
  ensaiarImportacao: () => api.ensaiarImportacao([]),
  criarImportacao: () => api.criarImportacao({ arquivo: "a.csv", chave: "chave-0001" }),
  importarLinhas: () => api.importarLinhas(7, []),
  desfazerImportacao: () => api.desfazerImportacao(7),
  importacoes: () => api.importacoes(2),
  painel: () => api.painel(),
  reposicao: () => api.reposicao({ dias: 90, pagina: 2 }),
  reposicaoInteira: () => api.reposicaoInteira(90),
  usuarios: () => api.usuarios(),
  criarUsuario: () => api.criarUsuario({ usuario: "beto", nome: "Beto", papel: "operador", senha: "" }),
  editarUsuario: () => api.editarUsuario(7, { nome: "Beto", papel: "operador", ativo: true, versao: 1 }),
} satisfies Record<keyof typeof api, () => Promise<unknown>>;
type Nome = keyof typeof chamadas;
const nomes = Object.keys(chamadas) as Nome[];
/** Enviadas mesmo com a conta trocada: as leituras e a própria entrada. */
const LIVRES: Nome[] = ["entrar", "eu", "produtos", "produto", "movimentos", "importacoes", "painel", "reposicao", "reposicaoInteira", "usuarios"];

const recusa = (status: number, codigo: string, mensagem: string, campo?: string) => Response.json({ erro: { codigo, mensagem, campo } }, { status });
const semSessao = () => recusa(401, "sem-sessao", "Entre para continuar.");

type Responder = (init: RequestInit) => Response | Promise<Response>;
interface Aviso { key: string | null }

/** Um navegador de mentira. `armazenamento` pode ser um que lança, como o do navegador que bloqueia os dados do site. */
function preparar(t: TestContext, responder: Responder = () => new Response(null, { status: 204 }), armazenamento?: () => Pick<Storage, "getItem" | "setItem" | "removeItem">) {
  const guardado = new Map<string, string>();
  const local = {
    getItem: (chave: string) => guardado.get(chave) ?? null,
    setItem: (chave: string, valor: string) => void guardado.set(chave, valor),
    removeItem: (chave: string) => void guardado.delete(chave),
  };
  const ouvintes: ((aviso: Aviso) => void)[] = [];
  const falsos: Record<string, PropertyDescriptor> = {
    localStorage: { get: armazenamento ?? (() => local) },
    addEventListener: { value: (tipo: string, ouvinte: (aviso: Aviso) => void) => { if (tipo === "storage") ouvintes.push(ouvinte); } },
  };
  for (const [nome, falso] of Object.entries(falsos)) {
    const antes = Object.getOwnPropertyDescriptor(globalThis, nome);
    Object.defineProperty(globalThis, nome, { ...falso, configurable: true });
    t.after(() => {
      if (antes === undefined) Reflect.deleteProperty(globalThis, nome);
      else Object.defineProperty(globalThis, nome, antes);
    });
  }
  const avisos = t.mock.method(console, "warn", () => {});
  const pedidos: { caminho: string; init: RequestInit }[] = [];
  t.mock.method(globalThis, "fetch", async (caminho: string, init: RequestInit) => {
    pedidos.push({ caminho, init });
    return responder(init);
  });
  const perdida = t.mock.fn();
  const mudou = t.mock.fn();
  observarSessao(perdida, mudou);
  // O módulo guarda a conta entre um teste e outro.
  assumirConta(null);
  return { guardado, ouvintes, pedidos, avisos, perdida, mudou };
}

/** Confere o erro inteiro: a classe, o código, a mensagem como veio e o campo. */
const erroDaApi = (codigo: string, mensagem: string, campo?: string) => (erro: unknown) => {
  assert.ok(erro instanceof ErroDaApi, String(erro));
  assert.deepEqual([erro.codigo, erro.message, erro.campo], [codigo, mensagem, campo]);
  return true;
};
const SEM_CONEXAO = erroDaApi("sem-conexao", "Não deu para falar com o servidor. Confira a conexão e tente de novo.");
const CONTA_MUDOU = erroDaApi("sem-sessao", "A conta mudou em outra aba. Nada foi enviado.");

test("FR3: o erro da API chega com código, mensagem e campo", async (t) => {
  const respostas = [recusa(400, "invalido", "Diga o nome.", "nome"), recusa(409, "sku-repetido", "Já existe."), Response.json({}, { status: 500 })];
  preparar(t, () => respostas.shift() ?? assert.fail("pedido a mais"));
  await assert.rejects(chamadas.criarProduto(), erroDaApi("invalido", "Diga o nome.", "nome"));
  await assert.rejects(chamadas.criarProduto(), erroDaApi("sku-repetido", "Já existe."));
  await assert.rejects(chamadas.criarProduto(), erroDaApi("interno", "O servidor não conseguiu responder. Tente de novo em instantes."));
});

test("a resposta boa volta como veio, e a vazia não é erro", async (t) => {
  const respostas = [Response.json({ usuario: ana }), new Response(null, { status: 204 })];
  const { pedidos } = preparar(t, () => respostas.shift() ?? assert.fail("pedido a mais"));
  assert.deepEqual(await chamadas.criarUsuario(), { usuario: ana });
  assert.equal(await chamadas.sair(), undefined);
  assert.deepEqual(pedidos.map(({ init }) => [init.headers, init.body]), [
    [{ "Content-Type": "application/json" }, JSON.stringify({ usuario: "beto", nome: "Beto", papel: "operador", senha: "" })],
    [undefined, undefined],
  ]);
});

test("resposta que não é JSON tem mensagem própria, com qualquer status", async (t) => {
  for (const status of [200, 502]) {
    await t.test(String(status), async (t) => {
      preparar(t, () => new Response("<h1>Proxy</h1>", { status }));
      await assert.rejects(api.eu(), erroDaApi("interno", "O servidor respondeu algo que esta tela não entende. Tente de novo em instantes."));
    });
  }
});

test("falha de rede tem mensagem própria, antes ou no meio da resposta", async (t) => {
  const cortada = () => new Response(new ReadableStream({ start: (saida) => saida.error(new TypeError("terminated")) }));
  for (const [quando, responder] of Object.entries({ antes: () => Promise.reject(new TypeError("fetch failed")), "no meio": cortada })) {
    await t.test(quando, async (t) => {
      const { perdida } = preparar(t, responder);
      // Com um sinal que ninguém cancelou: ter sinal não basta para a falha passar por cancelamento.
      await assert.rejects(api.produto(7, new AbortController().signal), SEM_CONEXAO);
      assert.equal(perdida.mock.callCount(), 0);
    });
  }
});

test("pedido cancelado não vira erro de conexão", async (t) => {
  // Só responde ao sinal que recebeu: se ele não for repassado, o pedido não é cancelado.
  preparar(t, ({ signal }) => new Promise((pronto, falhar) => {
    if (!signal) pronto(Response.json({}));
    else signal.addEventListener("abort", () => falhar(signal.reason));
  }));
  const comSinal = {
    produtos: (sinal: AbortSignal) => api.produtos({}, sinal),
    produto: (sinal: AbortSignal) => api.produto(7, sinal),
    movimentos: (sinal: AbortSignal) => api.movimentos(7, 1, sinal),
    usuarios: (sinal: AbortSignal) => api.usuarios(sinal),
  };
  for (const [nome, chamar] of Object.entries(comSinal)) {
    const controle = new AbortController();
    const pedido = chamar(controle.signal);
    controle.abort();
    await assert.rejects(pedido, (erro) => erro === controle.signal.reason, nome);
  }
});

test("FR3: sem-sessao leva à entrada; credenciais e os demais, não", async (t) => {
  const respostas = [recusa(401, "credenciais", "Usuário ou senha errados."), recusa(403, "proibido", "Só admin."), semSessao()];
  const { perdida, mudou } = preparar(t, () => respostas.shift() ?? assert.fail("pedido a mais"));
  await assert.rejects(chamadas.entrar(), erroDaApi("credenciais", "Usuário ou senha errados."));
  await assert.rejects(api.usuarios(), erroDaApi("proibido", "Só admin."));
  assert.equal(perdida.mock.callCount(), 0);
  await assert.rejects(api.eu(), erroDaApi("sem-sessao", "Entre para continuar."));
  assert.deepEqual([perdida.mock.callCount(), mudou.mock.callCount()], [1, 0]);
});

test("um sem-sessao atrasado não derruba quem acabou de entrar", async (t) => {
  const { promise, resolve } = Promise.withResolvers<Response>();
  const { perdida } = preparar(t, () => promise);
  assumirConta(ana);
  const pedido = api.eu();
  // A mesma pessoa de novo: comparar só o id da conta deixaria este passar.
  assumirConta(ana);
  resolve(semSessao());
  await assert.rejects(pedido, erroDaApi("sem-sessao", "Entre para continuar."));
  assert.equal(perdida.mock.callCount(), 0);
});

test("com a conta trocada em outra aba, nada que muda é enviado; leitura e entrada continuam", async (t) => {
  const outraAba = {
    "outra pessoa entrou": (guardado: Map<string, string>) => guardado.set("conta", "2"),
    "a pessoa saiu": (guardado: Map<string, string>) => guardado.clear(),
  };
  for (const [caso, trocar] of Object.entries(outraAba)) {
    await t.test(caso, async (t) => {
      const { guardado, pedidos, perdida, mudou } = preparar(t);
      assumirConta(ana);
      await chamadas.sair();
      assert.equal(pedidos.length, 1, "com a conta igual, o pedido segue");
      trocar(guardado);
      const barradas = nomes.filter((nome) => !LIVRES.includes(nome));
      for (const nome of barradas) await assert.rejects(chamadas[nome](), CONTA_MUDOU, nome);
      assert.equal(pedidos.length, 1, "nenhum saiu");
      assert.deepEqual([mudou.mock.callCount(), perdida.mock.callCount()], [barradas.length, 0]);
      for (const nome of LIVRES) await chamadas[nome]();
      assert.equal(pedidos.length, 1 + LIVRES.length);
      assert.equal(mudou.mock.callCount(), barradas.length);
    });
  }
});

test("a troca de conta em outra aba avisa na hora; outra chave, não", (t) => {
  const { ouvintes, mudou } = preparar(t);
  const avisar = (key: string | null) => ouvintes.forEach((ouvinte) => ouvinte({ key }));
  avisar("tema");
  assert.equal(mudou.mock.callCount(), 0);
  avisar("conta");
  // `null` é o navegador dizendo que tudo foi apagado.
  avisar(null);
  assert.equal(mudou.mock.callCount(), 2);
});

test("sem localStorage, nada quebra", async (t) => {
  const { pedidos, avisos, mudou } = preparar(t, undefined, () => { throw new DOMException("bloqueado", "SecurityError"); });
  assumirConta(ana);
  assert.ok(avisos.mock.callCount() > 0);
  for (const nome of nomes) await chamadas[nome]();
  assert.equal(pedidos.length, nomes.length);
  assumirConta(null);
  assert.equal(mudou.mock.callCount(), 0);
});

test("com o armazenamento cheio, a marca que não foi gravada não barra nenhum envio", async (t) => {
  for (const marca of [null, "2"]) {
    await t.test(`marca lida: ${marca}`, async (t) => {
      const cheio = { getItem: () => marca, setItem: () => { throw new DOMException("cheio", "QuotaExceededError"); }, removeItem: () => {} };
      const { pedidos, avisos, mudou } = preparar(t, undefined, () => cheio);
      assumirConta(ana);
      assert.equal(avisos.mock.callCount(), 1);
      for (const nome of nomes) await assert.doesNotReject(chamadas[nome](), nome);
      assert.equal(pedidos.length, nomes.length);
      assert.equal(mudou.mock.callCount(), 0);
    });
  }
});

test("com o armazenamento cheio, a marca da conta anterior não fica para enganar a outra aba", (t) => {
  let marca: string | null = null;
  const cheio = { getItem: () => marca, setItem: () => { throw new DOMException("cheio", "QuotaExceededError"); }, removeItem: () => { marca = null; } };
  preparar(t, undefined, () => cheio);
  marca = "2";
  assumirConta(ana);
  assert.equal(marca, null);
});

test("duas abas, uma sem conseguir gravar: a troca de avisos para e só a troca real de conta barra o envio", async (t) => {
  const guardado = new Map<string, string>();
  const avisosPendentes: number[] = [];
  /** O navegador só avisa a outra aba, e só quando o valor muda. */
  const abrirAba = (outra: number, grava: boolean) => ({
    getItem: (chave: string) => guardado.get(chave) ?? null,
    setItem: (chave: string, valor: string) => {
      if (!grava) throw new DOMException("cheio", "QuotaExceededError");
      if (guardado.get(chave) !== valor) avisosPendentes.push(outra);
      guardado.set(chave, valor);
    },
    removeItem: (chave: string) => { if (guardado.delete(chave)) avisosPendentes.push(outra); },
  });
  const locais = [abrirAba(1, true), abrirAba(0, false)] as const;
  let local: (typeof locais)[number] = locais[0];
  const { ouvintes, mudou } = preparar(t, undefined, () => local);
  // O endereço diferente dá outra instância do módulo, com a conta dela; numa variável, porque o tsc não acha arquivo com "?".
  const endereco = "../web/src/api.ts?aba=quebrada";
  const quebrada = await import(endereco) as typeof tela;
  let noServidor = ana;
  const naSaudavel = () => { local = locais[0]; assumirConta(noServidor); };
  const naQuebrada = () => { local = locais[1]; quebrada.assumirConta(noServidor); };
  // Como em principal.ts: cada aviso confere a sessão e assume a conta que o servidor disser.
  mudou.mock.mockImplementation(() => void naSaudavel());
  quebrada.observarSessao(() => {}, naQuebrada);
  const entregarAvisos = () => {
    for (let entregues = 0; avisosPendentes.length > 0; entregues++) {
      assert.ok(entregues < 10, "as abas não param de avisar uma à outra");
      ouvintes[avisosPendentes.shift() ?? assert.fail()]?.({ key: "conta" });
    }
  };
  const enviarDaSaudavel = () => { local = locais[0]; return chamadas.criarProduto(); };

  naQuebrada();
  naSaudavel();
  entregarAvisos();
  await assert.doesNotReject(enviarDaSaudavel());

  noServidor = { ...ana, id: 2 };
  naQuebrada();
  assert.equal(guardado.has("conta"), false, "a marca da conta anterior é apagada");
  await assert.rejects(enviarDaSaudavel(), CONTA_MUDOU);
  entregarAvisos();
  await assert.doesNotReject(enviarDaSaudavel());
});

test("contrato: cada função usa uma rota que existe, e toda rota tem uma função", async (t) => {
  assert.deepEqual(nomes.toSorted(), Object.keys(api).toSorted(), "função sem exemplo em `chamadas`");
  const { pedidos } = preparar(t);
  for (const nome of nomes) await chamadas[nome]();
  const usadas = pedidos.map(({ caminho, init }) => `${init.method} ${caminho.replace(/\?.*/, "").replace(/\/7(?=\/|$)/, "/:id")}`);
  assert.deepEqual(usadas.toSorted(), [...rotasDeAcesso, ...rotas].map(({ metodo, caminho }) => `${metodo} ${caminho}`).filter((r) => r !== "GET /api/saude").toSorted());
});

test("contrato: a consulta leva os filtros escapados e omite os vazios", async (t) => {
  const { pedidos } = preparar(t);
  await chamadas.produtos();
  await api.produtos({ busca: "" });
  await chamadas.movimentos();
  assert.deepEqual(pedidos.map(({ caminho }) => caminho), ["/api/produtos?busca=a%26b&situacao=baixo&pagina=2", "/api/produtos", "/api/produtos/7/movimentos?pagina=2"]);
});
