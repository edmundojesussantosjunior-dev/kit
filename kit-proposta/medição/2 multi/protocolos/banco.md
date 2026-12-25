# Protocolo de banco (SQLite)

Vale para `src/banco/` e para todo SQL. Banco: `node:sqlite` (`DatabaseSync`), um arquivo.

| ID | Regra | Como verificar |
|---|---|---|
| BD1 | O esquema só muda por migração nova em `src/banco/migracoes.ts`; migração publicada não se edita. `PRAGMA user_version` guarda a última aplicada | teste: banco na versão N-1 com dados abre, migra e não perde nada |
| BD2 | Cada migração roda numa transação: falhou, volta inteira. Banco de versão **mais nova** que o programa é recusado sem ser tocado | teste com migração que falha e com `user_version` alto |
| BD3 | Tabelas `STRICT`; `foreign_keys=ON`, `journal_mode=WAL`, `busy_timeout=5000`, ligados em toda conexão | teste lê os `PRAGMA` e tenta violar |
| BD4 | O que nunca pode ser falso é `CHECK`, `UNIQUE`, `NOT NULL` ou `FOREIGN KEY` no banco, além da regra no código | teste grava direto no SQL e é recusado |
| BD5 | Movimento só entra: `UPDATE` e `DELETE` em `movimentos` são barrados por gatilho | teste tenta os dois |
| BD6 | Valor sempre por parâmetro (`?`); texto nunca é colado no SQL | `testes/protocolos.test.ts` acusa `${` dentro de SQL; revisor lê o resto |
| BD7 | Escrita composta usa `emTransacao` (`BEGIN IMMEDIATE`) | leitura + teste de corrida com dois processos |
| BD8 | Consulta de lista usa índice com 50 mil produtos e 200 mil movimentos: até 100 ms cada | teste ou script de carga |
| BD9 | Cópia de segurança pela API `backup`, com o sistema no ar; a cópia abre e passa em `PRAGMA integrity_check` | teste |
| BD10 | Arquivo que não abre, não é banco ou não aceita escrita é recusado ao iniciar, em português, com o caminho e o que fazer. A cópia de segurança só é dita pronta depois de conferida; se não passar, não sobra arquivo | teste por caso, inclusive com uma página estragada no meio |

## Funções combinadas

```ts
// src/banco/conexao.ts
abrirBanco(caminho: string, migracoes?: Migracao[]): DatabaseSync   // liga os PRAGMA e migra; ":memory:" vale
emTransacao<T>(db: DatabaseSync, fazer: () => T): T                 // BEGIN IMMEDIATE, COMMIT; ROLLBACK e relança se falhar
copiar(db: DatabaseSync, destino: string): Promise<void>            // recusa destino que já existe
// src/banco/migracoes.ts
interface Migracao { versao: number; sql: string }                  // versões 1, 2, 3… sem buraco
```

## Tabelas (versão 4)

- **usuarios:** id, usuario (único, `NOCASE`), nome, papel (`admin`/`operador`), senha_hash, ativo (0/1), criado_em, versao (≥ 1; entrou na migração 2, com 1 para quem já existia)
- **sessoes:** token_hash (chave), usuario_id, criada_em, expira_em; some com o usuário
- **tentativas:** id, chave, em (milissegundos); índice por (chave, em)
- **produtos:** id, sku (único, `NOCASE`), nome, busca (nome e SKU normalizados, nesta ordem, separados por quebra de linha; serve para procurar e para ordenar a lista), unidade, minimo (≥ 0), saldo (≥ 0), versao (≥ 1), ativo (0/1), criado_em; índices por (ativo, busca, id, minimo, saldo) e, da versão 4, por (ativo, sku, …) e (ativo, saldo, …), um para cada ordem da lista
- **movimentos:** id, produto_id, usuario_id, tipo (`entrada`/`saida`), quantidade (> 0), motivo, chave (única), estorno_de (único, pode ser nulo), criado_em; índices por (produto_id, id) e por (tipo, criado_em, produto_id, quantidade, estorno_de)
- **importacoes** (versão 3): id, usuario_id, arquivo (só o nome), chave (única), criada_em, desfeita_em (nulo até desfazer)
- **importacao_linhas** (versão 3): (importacao_id, linha) é a chave; resultado (`gravada`/`pulada`/`recusada`), motivo (nulo só em gravada), produto_id, versao e movimento_id (só em gravada; o movimento é nulo quando o saldo era 0), desfeita (0/1). O conteúdo da linha recusada não é guardado

Datas em texto ISO 8601 UTC, menos `tentativas.em` e `sessoes.expira_em` (inteiro, milissegundos).
