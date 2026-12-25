// Confere no código as regras dos protocolos que dão para ler por máquina.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const raiz = join(import.meta.dirname, "..");
const arquivos = (pasta: string) => (existsSync(join(raiz, pasta)) ? readdirSync(join(raiz, pasta), { recursive: true, encoding: "utf8" }) : [])
  .filter((a) => a.endsWith(".ts")).map((a) => join(pasta, a).replaceAll("\\", "/"));
const ler = (arquivo: string) => readFileSync(join(raiz, arquivo), "utf8");

test("BE1: as camadas só olham para baixo", () => {
  const proibido: Record<string, RegExp> = { "src/regras": /from "(\.\.\/api|node:http)/, "src/banco": /from "(\.\.\/(api|regras)|node:http)/ };
  for (const [pasta, regra] of Object.entries(proibido)) {
    for (const a of arquivos(pasta)) assert.doesNotMatch(ler(a), regra, a);
  }
});

test("BE5: nenhuma dependência em produção", () => {
  assert.equal(JSON.parse(ler("package.json")).dependencies, undefined);
});

test("BD6: nenhum texto colado em SQL", () => {
  for (const a of arquivos("src")) {
    for (const [trecho] of ler(a).matchAll(/`[^`]*`|"[^"\n]*"/g)) {
      if (/^.\s*(SELECT|INSERT|UPDATE|DELETE|WITH|PRAGMA)\b/.test(trecho)) assert.doesNotMatch(trecho, /\$\{/, `${a}: ${trecho.slice(0, 80)}`);
    }
  }
});

test("FR2: a tela não cria HTML a partir de texto", () => {
  for (const a of arquivos("web/src")) assert.doesNotMatch(ler(a), /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(/, a);
});

test("FR12: a cor do tema aparece em toda tela", () => {
  const secao = (titulo: string) => ler("DESIGN.md").replaceAll("\r\n", "\n").split(`\n## ${titulo}\n`)[1]?.split("\n## ")[0] ?? "";
  const linhas = (titulo: string) => secao(titulo).split("\n").filter((l) => l.startsWith("| ")).slice(1).map((l) => l.split("|").map((c) => c.trim()));
  const mapa = new Map(linhas("Onde a cor aparece").map((c) => [c[1], c[2] ?? ""]));
  assert.ok(mapa.size > 0, "DESIGN.md sem a tabela de cor");
  const estilo = ler("web/estilo.css");
  // Classe montada em código ("selo-" + tom) aparece como `selo("x", "aviso")`: basta a raiz e o tom estarem no fonte.
  const fonte = ler("web/index.html") + arquivos("web/src").filter((a) => !a.endsWith("/base.ts")).map(ler).join("\n");
  for (const [, tela = ""] of linhas("Catálogo de telas")) {
    const classes = [...(mapa.get(tela) ?? "").matchAll(/`\.([a-z-]+)`/g)].map(([, classe = ""]) => classe);
    assert.ok(classes.length > 0, `${tela}: sem elemento de cor`);
    for (const classe of classes) {
      assert.ok(estilo.includes(`.${classe}`) || classe === "selo-acento", `${tela}: .${classe} não existe no estilo`);
      const partes = classe === "avatar" ? ["pessoa("] : classe.split(/-(?=(?:acento|bom|aviso|ruim|info|alta)$)/);
      for (const parte of partes) assert.ok(fonte.includes(parte), `${tela}: .${classe} não é usada`);
    }
  }
});
