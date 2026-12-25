export interface Migracao {
  versao: number;
  sql: string;
}

/** Migração publicada não se edita: mudança de esquema é uma versão nova no fim da lista (BD1). */
export const migracoes: Migracao[] = [
  {
    versao: 1,
    sql: `
      CREATE TABLE usuarios (
        id INTEGER PRIMARY KEY,
        usuario TEXT NOT NULL UNIQUE COLLATE NOCASE CHECK (length(usuario) BETWEEN 3 AND 30),
        nome TEXT NOT NULL CHECK (length(nome) > 0),
        papel TEXT NOT NULL CHECK (papel IN ('admin', 'operador')),
        senha_hash TEXT NOT NULL CHECK (length(senha_hash) > 0),
        ativo INTEGER NOT NULL CHECK (ativo IN (0, 1)),
        criado_em TEXT NOT NULL
      ) STRICT;

      CREATE TABLE sessoes (
        token_hash TEXT NOT NULL PRIMARY KEY,
        usuario_id INTEGER NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
        criada_em TEXT NOT NULL,
        expira_em INTEGER NOT NULL
      ) STRICT;
      CREATE INDEX sessoes_por_usuario ON sessoes (usuario_id);

      CREATE TABLE tentativas (
        id INTEGER PRIMARY KEY,
        chave TEXT NOT NULL,
        em INTEGER NOT NULL
      ) STRICT;
      CREATE INDEX tentativas_por_chave ON tentativas (chave, em);

      CREATE TABLE produtos (
        id INTEGER PRIMARY KEY,
        sku TEXT NOT NULL UNIQUE COLLATE NOCASE CHECK (length(sku) BETWEEN 1 AND 30),
        nome TEXT NOT NULL CHECK (length(nome) BETWEEN 1 AND 120),
        busca TEXT NOT NULL,
        unidade TEXT NOT NULL CHECK (length(unidade) BETWEEN 1 AND 10),
        minimo INTEGER NOT NULL CHECK (minimo BETWEEN 0 AND 1000000),
        saldo INTEGER NOT NULL CHECK (saldo BETWEEN 0 AND 1000000000),
        versao INTEGER NOT NULL CHECK (versao >= 1),
        ativo INTEGER NOT NULL CHECK (ativo IN (0, 1)),
        criado_em TEXT NOT NULL,
        CHECK (ativo = 1 OR saldo = 0)
      ) STRICT;
      -- busca começa pelo nome sem acento e dá a ordem da lista: por nome com NOCASE, "Água" viria depois de "Zinco".
      -- busca, minimo e saldo no índice deixam filtrar sem abrir a tabela, o que pesa com 50 mil produtos.
      CREATE INDEX produtos_por_nome ON produtos (ativo, busca, id, minimo, saldo);

      CREATE TABLE movimentos (
        id INTEGER PRIMARY KEY,
        produto_id INTEGER NOT NULL REFERENCES produtos (id),
        usuario_id INTEGER NOT NULL REFERENCES usuarios (id),
        tipo TEXT NOT NULL CHECK (tipo IN ('entrada', 'saida')),
        quantidade INTEGER NOT NULL CHECK (quantidade BETWEEN 1 AND 1000000),
        motivo TEXT NOT NULL CHECK (length(motivo) <= 200),
        chave TEXT NOT NULL UNIQUE CHECK (length(chave) BETWEEN 8 AND 64),
        estorno_de INTEGER UNIQUE REFERENCES movimentos (id),
        criado_em TEXT NOT NULL
      ) STRICT;
      CREATE INDEX movimentos_por_produto ON movimentos (produto_id, id);

      CREATE TRIGGER movimentos_nao_muda BEFORE UPDATE ON movimentos
      BEGIN SELECT RAISE(ABORT, 'movimento não pode ser alterado'); END;
      CREATE TRIGGER movimentos_nao_sai BEFORE DELETE ON movimentos
      BEGIN SELECT RAISE(ABORT, 'movimento não pode ser apagado'); END;
    `,
  },
  {
    versao: 2,
    sql: "ALTER TABLE usuarios ADD COLUMN versao INTEGER NOT NULL DEFAULT 1 CHECK (versao >= 1)",
  },
];
