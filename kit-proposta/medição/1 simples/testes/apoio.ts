import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach } from "node:test";

/** Cada teste roda numa pasta temporária própria, com o seu arquivo de dados. */
export function preparar() {
  const local = { pasta: "", arquivo: "" };
  beforeEach(() => {
    local.pasta = mkdtempSync(join(tmpdir(), "gastos-"));
    local.arquivo = join(local.pasta, "g.json");
  });
  afterEach(() => rmSync(local.pasta, { recursive: true, force: true }));
  const gastos = (...args: string[]) => {
    const r = spawnSync(process.execPath, [join(import.meta.dirname, "../src/cli.ts"), ...args], {
      encoding: "utf8", cwd: local.pasta, env: { ...process.env, GASTOS_ARQUIVO: local.arquivo },
    });
    return { codigo: r.status, saida: r.stdout, erro: r.stderr };
  };
  return { local, gastos };
}
