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
