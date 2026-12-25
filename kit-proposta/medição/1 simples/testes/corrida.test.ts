import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { promisify } from "node:util";
import { abrir } from "../src/arquivo.ts";

const rodar = promisify(execFile);

test("lançamentos ao mesmo tempo: nenhum some", async () => {
  const pasta = mkdtempSync(join(tmpdir(), "gastos-"));
  const caminho = join(pasta, "g.json");
  // Cada processo faz 25 alterações seguidas, para que as janelas de leitura e gravação se cruzem.
  const codigo = `import { alterar } from ${JSON.stringify(new URL("../src/arquivo.ts", import.meta.url).href)};
    for (let i = 0; i < 25; i++) alterar(${JSON.stringify(caminho)}, (d) => d.gastos.push(
      { id: d.proximoId++, data: "2026-12-24", centavos: 1, categoria: "a", descricao: "" }));`;
  try {
    await Promise.all(Array.from({ length: 6 }, () => rodar(process.execPath, ["--input-type=module", "-e", codigo])));
    assert.equal(abrir(caminho).gastos.length, 150);
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
});
