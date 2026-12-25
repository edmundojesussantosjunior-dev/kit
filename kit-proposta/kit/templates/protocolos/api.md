# Protocolo de API

Vale para `<src/api/>`. JSON em tudo, sob `</api>`. Este contrato é o que o front usa: mudou aqui, muda nos dois na mesma entrega.

<!-- Ao copiar: troque tudo entre <…>, apague a regra que não se aplica e este comentário. -->

| ID | Regra | Como verificar |
|---|---|---|
| AP1 | Rota declara método, caminho e quem pode (`publica`, `<papéis>`); sem declaração, não existe rota | teste percorre a tabela de rotas sem sessão e com cada papel |
| AP2 | Erro tem sempre a forma `{ "erro": { "codigo", "mensagem", "campo"? } }`, inclusive 404, 405, 413 e 500 | teste por status |
| AP3 | Corpo só em `application/json`, até `<64 KB>`; JSON inválido é 400, tipo errado 415, grande demais 413, respondido quando o envio termina. Recusa anterior à leitura do corpo (sessão, permissão, tipo) pode fechar a conexão se o envio for enorme | teste de cada um |
| AP4 | Erro inesperado responde 500 genérico; o detalhe vai para o log, sem senha, cookie nem corpo | teste força um erro |
| AP5 | Identificador na URL em formato inválido é 404. Consulta com valor inválido é 400 | teste |
| AP6 | Status e códigos são os da tabela abaixo | teste por código |
| AP7 | Resposta da API nunca é guardada: `Cache-Control: no-store`. Exceção: `<rotas públicas que podem>` | teste |

| Status | Quando | Códigos |
|---|---|---|
| 400 | dado inválido; também senha atual errada na troca de senha, porque 401 mandaria a pessoa para a entrada | `invalido` |
| 401 | sem sessão; entrada recusada | `sem-sessao`, `credenciais` |
| 403 | tem sessão, mas o papel não pode | `proibido` |
| 404 | não existe, ou é de outra pessoa e não se quer revelar | `nao-encontrado` |
| 405 / 413 / 415 | método, tamanho, tipo | `metodo` / `grande-demais` / `tipo-de-conteudo` |
| 409 | a regra de negócio recusa agora (versão antiga, repetido, sem saldo) | `<códigos da lista de erros>` |
| 429 | tentativas demais, com `Retry-After` em segundos | `muitas-tentativas` |
| 500 | defeito | `interno` |

## Rotas

| Rota | Quem | Corpo | Resposta |
|---|---|---|---|
| `<GET /api/itens?busca=&pagina=>` | `<papel>` | — | `<200 {itens, total}>` |
| `<POST /api/itens>` | `<papel>` | `<{campos, chave}>` | `<201 {item}, ou 200 se a chave se repetiu>` |
| `<PUT /api/itens/:id>` | `<papel>` | `<{campos, versao}>` | `<200 {item}>` |

<!-- Diga o que cada papel inclui (o admin também pode o que o operador pode?). -->
