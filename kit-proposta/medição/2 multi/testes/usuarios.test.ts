// Regra "Usuário" (protocolos/backend.md) e SG1 a SG4 e SG11 (protocolos/seguranca.md).
import assert from "node:assert/strict";
import crypto, { createHash, randomBytes, scryptSync } from "node:crypto";
import { syncBuiltinESMExports } from "node:module";
import type { DatabaseSync } from "node:sqlite";
import { test, type TestContext } from "node:test";
import { abrirBanco } from "../src/banco/conexao.ts";
import { ErroDeRegra, type CodigoDeErro } from "../src/erros.ts";
import { criarUsuario, entrar, listarUsuarios, mudarUsuario, sair, trocarSenha, usuarioDaSessao } from "../src/regras/usuarios.ts";

// Sorteadas a cada execução: nenhuma senha fica escrita no código.
const SENHA = randomBytes(12).toString("hex");
const OUTRA = randomBytes(12).toString("hex");
const INICIO = new Date("2026-12-24T12:00:00.000Z");
const MINUTO = 60_000;
const HORA = 60 * MINUTO;
const depois = (ms: number) => new Date(INICIO.getTime() + ms);

function banco(t: TestContext): DatabaseSync {
  const db = abrirBanco(":memory:");
  t.after(() => db.close());
  return db;
}

const dados = (mais = {}) => ({ usuario: "ana", nome: "Ana", papel: "admin", senha: SENHA, ...mais });
const numero = (db: DatabaseSync, sql: string, ...valores: (string | number)[]) => Number(Object.values(db.prepare(sql).get(...valores) ?? {})[0]);
const sessoes = (db: DatabaseSync) => numero(db, "SELECT count(*) FROM sessoes");
const tentativas = (db: DatabaseSync) => numero(db, "SELECT count(*) FROM tentativas");
const versaoDe = (db: DatabaseSync, id: number) => numero(db, "SELECT versao FROM usuarios WHERE id = ?", id);
/** Edita com a versão atual, para os testes que não tratam dela. */
const mudar = (db: DatabaseSync, id: number, mudanca: object) => mudarUsuario(db, id, { ...mudanca, versao: versaoDe(db, id) });
const recusa = (codigo: CodigoDeErro, campo?: string) => (erro: unknown) => {
  assert.ok(erro instanceof ErroDeRegra, String(erro));
  assert.equal(erro.codigo, codigo);
  if (campo !== undefined) assert.equal(erro.campo, campo);
  return true;
};
const codigoDe = (r: PromiseSettledResult<unknown>) => (r.status === "fulfilled" ? "ok" : r.reason instanceof ErroDeRegra ? r.reason.codigo : String(r.reason));
const contar = (resultados: PromiseSettledResult<unknown>[], codigo: string) => resultados.filter((r) => codigoDe(r) === codigo).length;

/** Conta os cálculos de verdade: a resposta sozinha não mostra se a senha foi conferida antes de contar a tentativa. */
function vigiarScrypt(t: TestContext) {
  const calculo = t.mock.method(crypto, "scrypt");
  syncBuiltinESMExports();
  t.after(() => {
    calculo.mock.restore();
    syncBuiltinESMExports();
  });
  return calculo;
}

test("criar: devolve o usuário sem o hash e a lista sai por nome", async (t) => {
  const db = banco(t);
  assert.deepEqual(await criarUsuario(db, dados({ usuario: "zeca", nome: "Zeca" })), { id: 1, usuario: "zeca", nome: "Zeca", papel: "admin", ativo: true, versao: 1 });
  await criarUsuario(db, dados({ usuario: "b.o-b_1", nome: "bob", papel: "operador" }));
  assert.deepEqual(listarUsuarios(db), [
    { id: 2, usuario: "b.o-b_1", nome: "bob", papel: "operador", ativo: true, versao: 1 },
    { id: 1, usuario: "zeca", nome: "Zeca", papel: "admin", ativo: true, versao: 1 },
  ]);
});

test("listar: acento não manda para o fim, e maiúscula não desempata", async (t) => {
  const db = banco(t);
  for (const [i, nome] of ["Zeca", "bob", "Água", "Bob", "Ágata", "agora"].entries()) await criarUsuario(db, dados({ usuario: `p-${i}`, nome }));
  assert.deepEqual(listarUsuarios(db).map((u) => u.nome), ["Ágata", "agora", "Água", "bob", "Bob", "Zeca"]);
});

test("criar: entrada inválida é recusada no campo certo e nada é gravado", async (t) => {
  const db = banco(t);
  const casos: [unknown, string | undefined][] = [
    [null, undefined], [[], undefined], ["ana", undefined],
    [dados({ ativo: true }), "ativo"],
    [dados({ usuario: undefined }), "usuario"], [dados({ usuario: 7 }), "usuario"],
    [dados({ usuario: "an" }), "usuario"], [dados({ usuario: "a".repeat(31) }), "usuario"],
    [dados({ usuario: "Ana" }), "usuario"], [dados({ usuario: "joão" }), "usuario"], [dados({ usuario: "ana b" }), "usuario"],
    [dados({ nome: " " }), "nome"], [dados({ nome: "a".repeat(121) }), "nome"],
    [dados({ papel: "chefe" }), "papel"],
    [dados({ senha: undefined }), "senha"], [dados({ senha: 1234567890 }), "senha"],
    [dados({ senha: "a".repeat(9) }), "senha"], [dados({ senha: "a".repeat(201) }), "senha"],
  ];
  for (const [entrada, campo] of casos) await assert.rejects(criarUsuario(db, entrada), recusa("invalido", campo));
  assert.deepEqual(listarUsuarios(db), []);
  await criarUsuario(db, dados({ usuario: "abc", senha: "a".repeat(10) }));
  await criarUsuario(db, dados({ usuario: "a".repeat(30), senha: "a".repeat(200) }));
});

test("criar: nome de acesso é único, também em pedidos simultâneos", async (t) => {
  const db = banco(t);
  const r = await Promise.allSettled([criarUsuario(db, dados()), criarUsuario(db, dados({ nome: "Outra" }))]);
  assert.equal(contar(r, "ok"), 1);
  assert.equal(contar(r, "usuario-repetido"), 1);
  await assert.rejects(criarUsuario(db, dados()), recusa("usuario-repetido", "usuario"));
});

test("criar: nome de acesso com caractere invisível não vira outra pessoa", async (t) => {
  const db = banco(t);
  await criarUsuario(db, dados());
  for (const invisivel of ["\u200B", "\u00AD"]) await assert.rejects(criarUsuario(db, dados({ usuario: "ana" + invisivel })), recusa("usuario-repetido", "usuario"));
  for (const usuario of ["ana\u200D", "\u200B".repeat(3)]) await assert.rejects(criarUsuario(db, dados({ usuario })), recusa("invalido", "usuario"));
});

test("SG1: scrypt com os parâmetros guardados junto e sal próprio", async (t) => {
  const db = banco(t);
  await criarUsuario(db, dados());
  await criarUsuario(db, dados({ usuario: "bia" }));
  const hashes = db.prepare("SELECT senha_hash FROM usuarios ORDER BY id").all().map((l) => String(l.senha_hash));
  assert.notEqual(hashes[0], hashes[1]);
  for (const guardado of hashes) {
    const [nome, N, r, p, sal, hash] = guardado.split("$");
    assert.deepEqual([nome, N, r, p], ["scrypt", "32768", "8", "1"]);
    const salCru = Buffer.from(String(sal), "base64");
    assert.equal(salCru.length, 16);
    const esperado = scryptSync(SENHA, salCru, 32, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
    assert.equal(hash, esperado.toString("base64"));
  }
});

test("senha não é aparada nem normalizada; maiúsculas no nome de acesso não importam", async (t) => {
  const db = banco(t);
  const composta = `  ${SENHA}\u00e9 `;
  await criarUsuario(db, dados({ senha: composta }));
  const { usuario, token } = await entrar(db, { usuario: " ANA ", senha: composta }, "a", INICIO);
  assert.deepEqual(usuario, { id: 1, usuario: "ana", nome: "Ana", papel: "admin", ativo: true, versao: 1 });
  assert.deepEqual(usuarioDaSessao(db, token, INICIO), usuario);
  for (const senha of [composta.trim(), composta.normalize("NFD")]) {
    await assert.rejects(entrar(db, { usuario: "ana", senha }, "a", INICIO), recusa("credenciais"));
  }
});

test("entrar: entrada malformada é recusada", async (t) => {
  const db = banco(t);
  for (const entrada of [undefined, [], {}, { usuario: "ana" }, { usuario: 1, senha: SENHA }, { usuario: "ana", senha: ["x"] }, { usuario: "ana", senha: "a".repeat(201) }, { usuario: "ana", senha: SENHA, papel: "admin" }]) {
    await assert.rejects(entrar(db, entrada, "a", INICIO), recusa("invalido"));
  }
  assert.equal(tentativas(db), 0);
});

test("SG2: 40 entradas simultâneas com senha errada conferem no máximo 10", async (t) => {
  const db = banco(t);
  await criarUsuario(db, dados());
  const calculo = vigiarScrypt(t);
  const r = await Promise.allSettled(Array.from({ length: 40 }, (_, i) => entrar(db, { usuario: i % 2 ? "ana" : "ANA", senha: OUTRA }, `origem-${i}`, INICIO)));
  assert.equal(contar(r, "credenciais"), 10);
  assert.equal(contar(r, "muitas-tentativas"), 30);
  assert.equal(calculo.mock.callCount(), 10);

  // Bloqueada, nem a senha certa entra; `esperar` conta os segundos que faltam.
  await assert.rejects(entrar(db, { usuario: "ana", senha: SENHA }, "outra", depois(MINUTO + 500)), (erro) => {
    recusa("muitas-tentativas")(erro);
    assert.equal((erro as ErroDeRegra).esperar, 14 * 60);
    return true;
  });
  await assert.rejects(entrar(db, { usuario: "ana", senha: SENHA }, "outra", depois(15 * MINUTO - 1)), (erro) => (erro as ErroDeRegra).esperar === 1);
  assert.equal(sessoes(db), 0);
  await entrar(db, { usuario: "ana", senha: SENHA }, "outra", depois(15 * MINUTO));
});

test("SG2: o bloqueio acaba quando a mais antiga das 10 últimas sai da janela", async (t) => {
  const db = banco(t);
  await criarUsuario(db, dados());
  for (let i = 0; i < 10; i++) await assert.rejects(entrar(db, { usuario: "ana", senha: OUTRA }, "a", depois(i * MINUTO)), recusa("credenciais"));
  await assert.rejects(entrar(db, { usuario: "ana", senha: OUTRA }, "a", depois(10 * MINUTO)), (erro) => (erro as ErroDeRegra).esperar === 5 * 60);
  await assert.rejects(entrar(db, { usuario: "ana", senha: OUTRA }, "a", depois(15 * MINUTO)), recusa("credenciais"));
  await assert.rejects(entrar(db, { usuario: "ana", senha: OUTRA }, "a", depois(15 * MINUTO)), (erro) => (erro as ErroDeRegra).esperar === 60);
});

test("SG2: 50 erros por origem, em contas diferentes, bloqueiam só aquela origem", async (t) => {
  const db = banco(t);
  await criarUsuario(db, dados());
  const r = await Promise.allSettled(Array.from({ length: 60 }, (_, i) => entrar(db, { usuario: `pessoa-${i}`, senha: OUTRA }, "a", INICIO)));
  assert.equal(contar(r, "credenciais"), 50);
  assert.equal(contar(r, "muitas-tentativas"), 10);
  await assert.rejects(entrar(db, { usuario: "ana", senha: SENHA }, "a", INICIO), (erro) => recusa("muitas-tentativas")(erro) && (erro as ErroDeRegra).esperar === 15 * 60);
  await entrar(db, { usuario: "ana", senha: SENHA }, "b", INICIO);
  await entrar(db, { usuario: "ana", senha: SENHA }, "a", depois(15 * MINUTO));
});

test("SG2: entrar certo limpa a conta, mas não os erros da origem", async (t) => {
  const db = banco(t);
  await criarUsuario(db, dados());
  for (let volta = 0; volta < 2; volta++) {
    for (let i = 0; i < 9; i++) await assert.rejects(entrar(db, { usuario: "ana", senha: OUTRA }, "a", INICIO), recusa("credenciais"));
    await entrar(db, { usuario: "ana", senha: SENHA }, "a", INICIO);
  }
  // Sobram os 18 erros da origem; as duas entradas certas não contam.
  assert.equal(tentativas(db), 18);
});

test("SG2: 40 trocas de senha simultâneas com a atual errada conferem no máximo 10", async (t) => {
  const db = banco(t);
  await criarUsuario(db, dados());
  const { token } = await entrar(db, { usuario: "ana", senha: SENHA }, "a", INICIO);
  const calculo = vigiarScrypt(t);
  const r = await Promise.allSettled(Array.from({ length: 40 }, () => trocarSenha(db, 1, { atual: OUTRA, nova: OUTRA }, token, INICIO)));
  assert.equal(calculo.mock.callCount(), 10);
  assert.equal(contar(r, "invalido"), 10);
  const barradas = r.filter((x) => codigoDe(x) === "muitas-tentativas");
  assert.equal(barradas.length, 30);
  for (const x of barradas) assert.equal(x.status === "rejected" && x.reason.esperar, 15 * 60);

  // Bloqueada, nem a senha atual certa passa.
  await assert.rejects(trocarSenha(db, 1, { atual: SENHA, nova: OUTRA }, token, depois(15 * MINUTO - 1)), (erro) => recusa("muitas-tentativas")(erro) && (erro as ErroDeRegra).esperar === 1);
  assert.equal(calculo.mock.callCount(), 10);
  await trocarSenha(db, 1, { atual: SENHA, nova: OUTRA }, token, depois(15 * MINUTO));
});

test("SG2: o limite da troca de senha é da pessoa e separado do limite da entrada", async (t) => {
  const db = banco(t);
  await criarUsuario(db, dados());
  await criarUsuario(db, dados({ usuario: "bia" }));
  const ana = await entrar(db, { usuario: "ana", senha: SENHA }, "a", INICIO);
  const bia = await entrar(db, { usuario: "bia", senha: SENHA }, "a", INICIO);
  const errar = (token: string, id: number) => trocarSenha(db, id, { atual: OUTRA, nova: OUTRA }, token, INICIO);

  for (let i = 0; i < 10; i++) await assert.rejects(errar(ana.token, 1), recusa("invalido", "atual"));
  await assert.rejects(errar(ana.token, 1), recusa("muitas-tentativas"));
  // Entrar continua podendo, e não serve para zerar o limite da troca.
  await entrar(db, { usuario: "ana", senha: SENHA }, "a", INICIO);
  await assert.rejects(errar(ana.token, 1), recusa("muitas-tentativas"));

  for (let i = 0; i < 10; i++) await assert.rejects(entrar(db, { usuario: "bia", senha: OUTRA }, "a", INICIO), recusa("credenciais"));
  await assert.rejects(entrar(db, { usuario: "bia", senha: SENHA }, "a", INICIO), recusa("muitas-tentativas"));
  await assert.rejects(errar(bia.token, 2), recusa("invalido", "atual"));
  await trocarSenha(db, 2, { atual: SENHA, nova: OUTRA }, bia.token, INICIO);
  // Trocar também não zera o limite da entrada.
  await assert.rejects(entrar(db, { usuario: "bia", senha: OUTRA }, "a", INICIO), recusa("muitas-tentativas"));
});

test("SG2: a troca certa limpa o limite, e entrada malformada não o gasta", async (t) => {
  const db = banco(t);
  await criarUsuario(db, dados());
  const { token } = await entrar(db, { usuario: "ana", senha: SENHA }, "a", INICIO);
  await assert.rejects(trocarSenha(db, 1, { atual: SENHA, nova: "curta" }, token, INICIO), recusa("invalido", "nova"));
  assert.equal(tentativas(db), 0);
  for (const [atual, nova] of [[SENHA, OUTRA], [OUTRA, SENHA]]) {
    for (let i = 0; i < 9; i++) await assert.rejects(trocarSenha(db, 1, { atual: nova, nova }, token, INICIO), recusa("invalido", "atual"));
    assert.equal(tentativas(db), 9);
    await trocarSenha(db, 1, { atual, nova }, token, INICIO);
    assert.equal(tentativas(db), 0);
  }
});

test("SG3: conta inexistente, inativa e senha errada respondem igual e no mesmo tempo", async (t) => {
  const db = banco(t);
  await criarUsuario(db, dados());
  await criarUsuario(db, dados({ usuario: "bia", papel: "operador" }));
  mudar(db, 2, { nome: "Bia", papel: "operador", ativo: false });
  const casos = [{ usuario: "ana", senha: OUTRA }, { usuario: "ninguem", senha: SENHA }, { usuario: "bia", senha: SENHA }, { usuario: "ação!", senha: SENHA }];
  const tempos: number[][] = casos.map(() => []);
  const erros = new Set<string>();
  for (let volta = 0; volta < 7; volta++) {
    for (const [i, caso] of casos.entries()) {
      const comeco = performance.now();
      await assert.rejects(entrar(db, caso, "a", INICIO), (erro) => {
        recusa("credenciais")(erro);
        const { message, campo, esperar } = erro as ErroDeRegra;
        erros.add(JSON.stringify([message, campo, esperar]));
        return true;
      });
      tempos[i]?.push(performance.now() - comeco);
    }
  }
  assert.equal(erros.size, 1);
  const medianas = tempos.map((l) => l.toSorted((a, b) => a - b)[3] ?? 0);
  assert.ok(Math.min(...medianas) > Math.max(...medianas) / 2, `medianas em ms: ${medianas.join(", ")}`);

  // O limite também não conta quem existe: a conta inventada bloqueia do mesmo jeito.
  for (let i = 0; i < 3; i++) await assert.rejects(entrar(db, { usuario: "ninguem", senha: SENHA }, "b", INICIO), recusa("credenciais"));
  await assert.rejects(entrar(db, { usuario: "ninguem", senha: SENHA }, "b", INICIO), recusa("muitas-tentativas"));
});

test("SG4 e SG11: o banco guarda só o SHA-256 do token, de 32 bytes, e nenhuma senha", async (t) => {
  const db = banco(t);
  await criarUsuario(db, dados());
  const { token } = await entrar(db, { usuario: "ana", senha: SENHA }, "a", INICIO);
  const outro = await entrar(db, { usuario: "ana", senha: SENHA }, "a", INICIO);
  assert.notEqual(token, outro.token);
  assert.equal(Buffer.from(token, "base64url").length, 32);
  assert.equal(numero(db, "SELECT count(*) FROM sessoes WHERE token_hash = ?", createHash("sha256").update(token).digest("hex")), 1);
  await assert.rejects(entrar(db, { usuario: "ana", senha: OUTRA }, "a", INICIO), (erro) => !String((erro as Error).stack).includes(OUTRA));
  const tudo = JSON.stringify(["SELECT * FROM usuarios", "SELECT * FROM sessoes", "SELECT * FROM tentativas"].map((sql) => db.prepare(sql).all()));
  for (const segredo of [token, SENHA, OUTRA]) assert.ok(!tudo.includes(segredo));
});

test("SG4: a sessão vale 12 horas e morre ao sair", async (t) => {
  const db = banco(t);
  await criarUsuario(db, dados());
  const a = await entrar(db, { usuario: "ana", senha: SENHA }, "a", INICIO);
  const b = await entrar(db, { usuario: "ana", senha: SENHA }, "a", INICIO);
  assert.equal(usuarioDaSessao(db, a.token, depois(12 * HORA - 1))?.usuario, "ana");
  assert.equal(usuarioDaSessao(db, a.token, depois(12 * HORA)), undefined);
  assert.equal(usuarioDaSessao(db, "inventado", INICIO), undefined);
  sair(db, a.token);
  assert.equal(usuarioDaSessao(db, a.token, INICIO), undefined);
  assert.equal(usuarioDaSessao(db, b.token, INICIO)?.usuario, "ana");
});

test("SG4: entrar apaga as sessões vencidas de todas as pessoas, e só elas", async (t) => {
  const db = banco(t);
  await criarUsuario(db, dados());
  await criarUsuario(db, dados({ usuario: "bia" }));
  await entrar(db, { usuario: "ana", senha: SENHA }, "a", INICIO);
  await entrar(db, { usuario: "bia", senha: SENHA }, "a", INICIO);
  const valida = await entrar(db, { usuario: "ana", senha: SENHA }, "a", depois(1));
  assert.equal(sessoes(db), 3);
  const nova = await entrar(db, { usuario: "bia", senha: SENHA }, "a", depois(12 * HORA));
  assert.equal(sessoes(db), 2);
  assert.equal(usuarioDaSessao(db, valida.token, depois(12 * HORA))?.usuario, "ana");
  assert.equal(usuarioDaSessao(db, nova.token, depois(12 * HORA))?.usuario, "bia");
});

test("SG4: inativar ou mudar o papel derruba as sessões da pessoa; mudar o nome, não", async (t) => {
  const db = banco(t);
  await criarUsuario(db, dados());
  await criarUsuario(db, dados({ usuario: "bia", nome: "Bia", papel: "operador" }));
  const ana = await entrar(db, { usuario: "ana", senha: SENHA }, "a", INICIO);
  const entrarBia = async () => (await entrar(db, { usuario: "bia", senha: SENHA }, "a", INICIO)).token;

  let bia = await entrarBia();
  assert.deepEqual(mudar(db, 2, { nome: "Beatriz", papel: "operador", ativo: true }), { id: 2, usuario: "bia", nome: "Beatriz", papel: "operador", ativo: true, versao: 2 });
  assert.equal(usuarioDaSessao(db, bia, INICIO)?.nome, "Beatriz");

  mudar(db, 2, { nome: "Bia", papel: "admin", ativo: true });
  assert.equal(usuarioDaSessao(db, bia, INICIO), undefined);

  bia = await entrarBia();
  mudar(db, 2, { nome: "Bia", papel: "admin", ativo: false });
  assert.equal(usuarioDaSessao(db, bia, INICIO), undefined);
  // Reativar não ressuscita a sessão antiga.
  mudar(db, 2, { nome: "Bia", papel: "admin", ativo: true });
  assert.equal(usuarioDaSessao(db, bia, INICIO), undefined);
  assert.equal(usuarioDaSessao(db, ana.token, INICIO)?.usuario, "ana");
});

test("SG4: trocar a senha derruba as outras sessões e mantém a atual", async (t) => {
  const db = banco(t);
  await criarUsuario(db, dados());
  await criarUsuario(db, dados({ usuario: "bia" }));
  const atual = await entrar(db, { usuario: "ana", senha: SENHA }, "a");
  const outra = await entrar(db, { usuario: "ana", senha: SENHA }, "a");
  const bia = await entrar(db, { usuario: "bia", senha: SENHA }, "a");
  await trocarSenha(db, 1, { atual: SENHA, nova: OUTRA }, atual.token);
  assert.equal(usuarioDaSessao(db, atual.token)?.usuario, "ana");
  assert.equal(usuarioDaSessao(db, outra.token), undefined);
  assert.equal(usuarioDaSessao(db, bia.token)?.usuario, "bia");
  await assert.rejects(entrar(db, { usuario: "ana", senha: SENHA }, "a"), recusa("credenciais"));
  await entrar(db, { usuario: "ana", senha: OUTRA }, "a");
});

test("trocar a senha: recusas não mudam nada", async (t) => {
  const db = banco(t);
  await criarUsuario(db, dados());
  const { token } = await entrar(db, { usuario: "ana", senha: SENHA }, "a");
  await assert.rejects(trocarSenha(db, 1, { atual: OUTRA, nova: OUTRA }, token), recusa("invalido", "atual"));
  await assert.rejects(trocarSenha(db, 1, { atual: SENHA, nova: "curta" }, token), recusa("invalido", "nova"));
  await assert.rejects(trocarSenha(db, 1, { nova: OUTRA }, token), recusa("invalido", "atual"));
  await assert.rejects(trocarSenha(db, 1, { atual: SENHA, nova: OUTRA, id: 2 }, token), recusa("invalido", "id"));
  await assert.rejects(trocarSenha(db, 1, { atual: SENHA, nova: OUTRA }, "inventado"), recusa("sem-sessao"));
  await entrar(db, { usuario: "ana", senha: SENHA }, "a");
});

test("SG4: trocar a senha exige sessão que ainda vale e que é da própria pessoa", async (t) => {
  const db = banco(t);
  await criarUsuario(db, dados());
  await criarUsuario(db, dados({ usuario: "bia" }));
  const ana = await entrar(db, { usuario: "ana", senha: SENHA }, "a", INICIO);
  const bia = await entrar(db, { usuario: "bia", senha: SENHA }, "a", INICIO);
  const troca = { atual: SENHA, nova: OUTRA };
  await assert.rejects(trocarSenha(db, 1, troca, ana.token, depois(12 * HORA)), recusa("sem-sessao"));
  await assert.rejects(trocarSenha(db, 1, troca, bia.token, INICIO), recusa("sem-sessao"));
  await entrar(db, { usuario: "ana", senha: SENHA }, "a", INICIO);
  await trocarSenha(db, 1, troca, ana.token, depois(12 * HORA - 1));
});

test("BE4: o que mudou durante o cálculo do hash é visto na hora de gravar", async (t) => {
  const db = banco(t);
  await criarUsuario(db, dados());
  await criarUsuario(db, dados({ usuario: "bia", nome: "Bia", papel: "operador" }));

  const entrando = entrar(db, { usuario: "bia", senha: SENHA }, "a");
  mudar(db, 2, { nome: "Bia", papel: "operador", ativo: false });
  await assert.rejects(entrando, recusa("credenciais"));
  assert.equal(sessoes(db), 0);

  const comSenhaVelha = entrar(db, { usuario: "ana", senha: SENHA }, "a");
  db.prepare("UPDATE usuarios SET senha_hash = 'trocada' WHERE id = 1").run();
  await assert.rejects(comSenhaVelha, recusa("credenciais"));
  assert.equal(sessoes(db), 0);
});

test("BE4: de duas trocas de senha simultâneas só uma vale, e sessão derrubada no meio não troca", async (t) => {
  const db = banco(t);
  await criarUsuario(db, dados());
  const { token } = await entrar(db, { usuario: "ana", senha: SENHA }, "a");
  const r = await Promise.allSettled([OUTRA, `${OUTRA}2`].map((nova) => trocarSenha(db, 1, { atual: SENHA, nova }, token)));
  assert.equal(contar(r, "ok"), 1);
  assert.equal(contar(r, "invalido"), 1);

  const valida = r[0]?.status === "fulfilled" ? OUTRA : `${OUTRA}2`;
  const trocando = trocarSenha(db, 1, { atual: valida, nova: SENHA }, token);
  sair(db, token);
  await assert.rejects(trocando, recusa("sem-sessao"));
  await entrar(db, { usuario: "ana", senha: valida }, "a");
});

test("mudar: o sistema nunca fica sem admin ativo", async (t) => {
  const db = banco(t);
  await criarUsuario(db, dados());
  await criarUsuario(db, dados({ usuario: "bia", nome: "Bia" }));
  mudar(db, 2, { nome: "Bia", papel: "admin", ativo: false });
  const { token } = await entrar(db, { usuario: "ana", senha: SENHA }, "a", INICIO);
  for (const mudanca of [{ papel: "operador", ativo: true }, { papel: "admin", ativo: false }]) {
    assert.throws(() => mudar(db, 1, { nome: "Outro", ...mudanca }), recusa("ultimo-admin"));
  }
  assert.equal(usuarioDaSessao(db, token, INICIO)?.nome, "Ana");
  mudar(db, 1, { nome: "Ana Maria", papel: "admin", ativo: true });
  mudar(db, 2, { nome: "Bia", papel: "admin", ativo: true });
  assert.equal(mudar(db, 1, { nome: "Ana", papel: "operador", ativo: true }).papel, "operador");
});

test("mudar: com versão antiga nada muda, e quem foi inativado continua inativo", async (t) => {
  const db = banco(t);
  await criarUsuario(db, dados());
  const bia = await criarUsuario(db, dados({ usuario: "bia", nome: "Bia", papel: "operador" }));
  const inativa = { ...bia, ativo: false, versao: 2 };
  assert.deepEqual(mudarUsuario(db, 2, { nome: "Bia", papel: "operador", ativo: false, versao: 1 }), inativa);
  // A janela aberta antes: só o nome foi mexido, mas o pedido leva o "ativo" que ela leu.
  assert.throws(() => mudarUsuario(db, 2, { nome: "Beatriz", papel: "operador", ativo: true, versao: 1 }), recusa("versao-antiga"));
  assert.throws(() => mudarUsuario(db, 2, { nome: "Beatriz", papel: "operador", ativo: true, versao: 3 }), recusa("versao-antiga"));
  assert.deepEqual(listarUsuarios(db)[1], inativa);
  assert.deepEqual(mudarUsuario(db, 2, { nome: "Beatriz", papel: "operador", ativo: false, versao: 2 }), { ...inativa, nome: "Beatriz", versao: 3 });
});

test("mudar: só edição gravada soma versão; recusa e troca de senha, não", async (t) => {
  const db = banco(t);
  await criarUsuario(db, dados());
  const { token } = await entrar(db, { usuario: "ana", senha: SENHA }, "a");
  assert.throws(() => mudarUsuario(db, 1, { nome: "Ana", papel: "operador", ativo: true, versao: 1 }), recusa("ultimo-admin"));
  await trocarSenha(db, 1, { atual: SENHA, nova: OUTRA }, token);
  assert.equal(listarUsuarios(db)[0]?.versao, 1);
});

test("mudar: entrada inválida e pessoa inexistente são recusadas", async (t) => {
  const db = banco(t);
  await criarUsuario(db, dados());
  const certo = { nome: "Ana", papel: "admin", ativo: true, versao: 1 };
  assert.throws(() => mudarUsuario(db, 99, certo), recusa("nao-encontrado"));
  const casos: [unknown, string | undefined][] = [
    [null, undefined], [{ ...certo, usuario: "x" }, "usuario"], [{ ...certo, nome: "" }, "nome"],
    [{ ...certo, papel: "Admin" }, "papel"], [{ ...certo, ativo: 1 }, "ativo"], [{ ...certo, ativo: undefined }, "ativo"],
    [{ ...certo, versao: undefined }, "versao"], [{ ...certo, versao: "1" }, "versao"], [{ ...certo, versao: 0 }, "versao"],
  ];
  for (const [entrada, campo] of casos) assert.throws(() => mudarUsuario(db, 1, entrada), recusa("invalido", campo));
});
