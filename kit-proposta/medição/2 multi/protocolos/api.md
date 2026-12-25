# Protocolo de API

Vale para `src/api/`. JSON em tudo, sob `/api`. Este contrato é o que o front usa: mudou aqui, muda nos dois na mesma entrega.

| ID | Regra | Como verificar |
|---|---|---|
| AP1 | Rota declara método, caminho e quem pode (`publica`, `operador`, `admin`); sem declaração, não existe rota | teste percorre a tabela de rotas sem sessão e como operador |
| AP2 | Erro tem sempre a forma `{ "erro": { "codigo", "mensagem", "campo"? } }`, inclusive 404, 405, 413 e 500 | teste por status |
| AP3 | Corpo só em `application/json`, até 64 KB; JSON inválido é 400, tipo errado 415, grande demais 413, respondido quando o envio termina. Recusa que vem antes de ler o corpo (sessão, permissão, tipo) pode fechar a conexão se o envio for enorme | teste de cada um |
| AP4 | Erro inesperado responde 500 genérico; o detalhe vai para o log, sem senha, cookie nem corpo | teste força um erro |
| AP5 | `id` na URL é inteiro positivo; senão 404. Consulta com valor inválido é 400 | teste |
| AP6 | Status e códigos são os da tabela abaixo | teste por código |
| AP7 | Resposta da API nunca é guardada: `Cache-Control: no-store` | teste |

| Status | Códigos |
|---|---|
| 400 | `invalido` |
| 401 | `sem-sessao`, `credenciais` |
| 403 | `proibido` |
| 404 | `nao-encontrado` |
| 405 / 413 / 415 | `metodo` / `grande-demais` / `tipo-de-conteudo` |
| 409 | os demais códigos de `src/erros.ts` |
| 429 | `muitas-tentativas`, com `Retry-After` em segundos (`ErroDeRegra.esperar`) |
| 500 | `interno` |
| 503 | `indisponivel` |

| Rota | Quem | Corpo | Resposta |
|---|---|---|---|
| `POST /api/entrar` | publica | `{usuario, senha}` | 200 `{usuario}` + cookie `sessao` |
| `POST /api/sair` | operador | — | 204, apaga a sessão e o cookie |
| `GET /api/eu` | operador | — | 200 `{usuario}` |
| `POST /api/senha` | operador | `{atual, nova}` | 204; derruba as outras sessões da pessoa. Senha atual errada: 400 `invalido` no campo `atual` (401 mandaria a pessoa para a entrada) |
| `GET /api/produtos?busca=&situacao=&ordem=nome|sku|saldo&sentido=asc|desc&pagina=` | operador | — | 200 `Pagina<Produto>` |
| `GET /api/produtos/:id` | operador | — | 200 `{produto}` |
| `POST /api/produtos` | admin | `{sku, nome, unidade, minimo}` | 201 `{produto}` |
| `PUT /api/produtos/:id` | admin | `{nome, unidade, minimo, versao}` | 200 `{produto}` |
| `DELETE /api/produtos/:id` | admin | — | 204 (arquiva) |
| `GET /api/produtos/:id/movimentos?pagina=` | operador | — | 200 `Pagina<Movimento>` |
| `POST /api/movimentos` | operador | `{produtoId, tipo, quantidade, motivo, chave}` | 201, ou 200 se repetido: `{movimento, saldo}` |
| `POST /api/movimentos/:id/estorno` | operador | — | 201 `{movimento, saldo}` |
| `GET /api/saude` | publica | — | 200 `{ok: true}` se o banco responde; senão 503 `indisponivel`. Não diz versão, caminho nem causa |
| `POST /api/importacoes/ensaio` | admin | `{linhas}` | 200 `{resultados}`; nada é gravado |
| `POST /api/importacoes` | admin | `{arquivo, chave}` | 201, ou 200 se repetido: `{importacao}` |
| `POST /api/importacoes/:id/linhas` | admin | `{linhas}`, de 1 a 100 (cabe em 64 KB) | 200 `{resultados, importacao}` |
| `POST /api/importacoes/:id/desfazer` | admin | — | 200 `{importacao, desfeitos, mantidos}` |
| `GET /api/importacoes?pagina=` | admin | — | 200 `Pagina<Importacao>` |
| `GET /api/painel` | operador | — | 200 `Painel`; não aceita parâmetro |
| `GET /api/reposicao?dias=&pagina=` | operador | — | 200 `Pagina<ItemDeReposicao>` com `dias`, `de`, `ate`; `dias` é 30 (padrão) ou 90 |
| `GET /api/reposicao/inteira?dias=` | operador | — | 200 `{itens, dias, de, ate}`, para exportar |
| `GET /api/usuarios` | admin | — | 200 `{usuarios}` |
| `POST /api/usuarios` | admin | `{usuario, nome, papel, senha}` | 201 `{usuario}` |
| `PUT /api/usuarios/:id` | admin | `{nome, papel, ativo, versao}` | 200 `{usuario}` |

`operador` quer dizer "qualquer pessoa com sessão": admin também pode.

```ts
// src/api/servidor.ts
criarServidor(db: DatabaseSync, opcoes?: { pastaWeb?: string; registrar?: (linha: string) => void }): http.Server
```
