// Arquivo temporário: prova que o CI barra um PR com teste pulado. Sai antes de fechar o PR.
const test = require("node:test");
test.skip("deve ser barrado", () => {});
