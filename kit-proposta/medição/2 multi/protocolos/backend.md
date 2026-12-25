# Protocolo de backend

Vale para `src/`. Regra de negócio mora em `src/regras/`; a API só traduz HTTP e o banco só guarda. Quem viola, não entrega.

| ID | Regra | Como verificar |
|---|---|---|
| BE1 | Camadas: `api` → `regras` → `banco`. `regras` não conhece HTTP; `banco` não conhece regra; nada importa de `api` | `testes/protocolos.test.ts` lê os imports |
| BE2 | Toda entrada chega às regras como `unknown` e passa por `src/regras/validar.ts` | teste com campo errado, faltando, a mais e de outro tipo |
| BE3 | Recusa esperada é `ErroDeRegra` com código de `src/erros.ts`; o resto é defeito e vira 500 | testes conferem o `codigo`, não só que lançou |
| BE4 | O que lê e depois grava fica numa transação só (`emTransacao`), sem `await` dentro | teste com pedidos simultâneos |
| BE5 | Só o Node em produção; TypeScript apagável (sem `enum`, `namespace` nem propriedade no construtor); importe com `.ts` | `npm run tipos`; `package.json` sem `dependencies` |
| BE6 | Contratos de `src/tipos.ts`, `src/erros.ts` e `src/regras/validar.ts` só mudam pela coordenadora | diff |
| BE7 | Relógio entra como parâmetro opcional (`agora = new Date()`) onde o tempo muda o resultado | teste sem esperar de verdade |

## Assinaturas combinadas

```ts
// src/regras/usuarios.ts
criarUsuario(db, dados: unknown): Promise<Usuario>                 // {usuario, nome, papel, senha}
mudarUsuario(db, id: number, dados: unknown): Usuario              // {nome, papel, ativo, versao}
listarUsuarios(db): Usuario[]
entrar(db, dados: unknown, origem: string, agora?: Date): Promise<{ usuario: Usuario; token: string }>
usuarioDaSessao(db, token: string, agora?: Date): Usuario | undefined
sair(db, token: string): void
definirSenha(db, usuario: string, nova: string): Promise<Usuario>    // sem a atual; só para o comando nova-senha (SG12)
trocarSenha(db, usuarioId: number, dados: unknown, token: string, agora?: Date): Promise<void>   // {atual, nova}
// src/regras/produtos.ts
listarProdutos(db, filtro: { busca?: string; situacao?: "todos" | "baixo"; pagina?: number }): Pagina<Produto>
acharProduto(db, id: number): Produto
criarProduto(db, dados: unknown): Produto                          // {sku, nome, unidade, minimo}
mudarProduto(db, id: number, dados: unknown): Produto              // {nome, unidade, minimo, versao}
arquivarProduto(db, id: number): void
// src/regras/movimentos.ts
movimentar(db, autor: Usuario, dados: unknown): { movimento: Movimento; saldo: number; repetido: boolean }
estornar(db, autor: Usuario, movimentoId: number): { movimento: Movimento; saldo: number }
listarMovimentos(db, produtoId: number, pagina?: number): Pagina<Movimento>
// src/regras/importacao.ts
ensaiar(db, autor: Usuario, dados: unknown): ResultadoDaLinha[]                                        // {linhas}; não grava nada
criarImportacao(db, autor: Usuario, dados: unknown): { importacao: Importacao; repetido: boolean }     // {arquivo, chave}
importarLinhas(db, autor: Usuario, id: number, dados: unknown): { resultados: ResultadoDaLinha[]; importacao: Importacao }   // {linhas}
desfazerImportacao(db, autor: Usuario, id: number): { importacao: Importacao; desfeitos: number; mantidos: string[] }
listarImportacoes(db, pagina?: number): Pagina<Importacao>
// src/regras/painel.ts
montarPainel(db, agora?: Date): Painel
// src/regras/reposicao.ts
listarReposicao(db, filtro: { dias?: 30 | 90; pagina?: number }, agora?: Date): Pagina<ItemDeReposicao> & PeriodoDeReposicao
reposicaoInteira(db, filtro: { dias?: 30 | 90 }, agora?: Date): { itens: ItemDeReposicao[] } & PeriodoDeReposicao
```

## Regras de negócio

- **Produto:** SKU de 1 a 30 caracteres, único sem diferenciar maiúsculas, guardado em maiúsculas; não muda depois. Nome de 1 a 120; unidade de 1 a 10; mínimo de 0 a 1.000.000. Nasce com saldo 0 e versão 1.
- **Editar produto** exige a `versao` lida; se mudou, `versao-antiga`. **Arquivar** exige saldo 0 (`tem-saldo`); arquivado some das listas e não aceita mudança nem movimento (`nao-encontrado`), mas o SKU continua ocupado. Vale também para o histórico e o estorno dele; só repetir a chave de um movimento já feito continua devolvendo o mesmo movimento.
- **Estoque baixo:** `minimo > 0` e `saldo <= minimo`.
- **Movimento:** quantidade inteira de 1 a 1.000.000; motivo de 0 a 200. Saída maior que o saldo: `saldo-insuficiente`, e a mensagem diz o saldo atual. Saldo máximo: 1.000.000.000 (`invalido`).
- **Chave** (`chave`, 8 a 64 caracteres entre letras, números e `-`): identifica a intenção. Repetir com os mesmos dados e o mesmo autor devolve o movimento já feito (`repetido: true`) sem mexer no saldo; com dados ou autor diferentes, `chave-repetida`.
- **Estorno:** cria o movimento contrário, com motivo "Estorno do movimento N". Operador estorna só o que ele fez (`proibido`); admin, qualquer um. Um estorno por movimento (`ja-estornado`); estorno não se estorna (`estorno-de-estorno`); estornar entrada já consumida é `saldo-insuficiente`.
- **Usuário:** nome de acesso de 3 a 30 caracteres (letras minúsculas sem acento, números, `.`, `-`, `_`), único; ao entrar, maiúsculas não fazem diferença (nem para o limite de tentativas); senha de 10 a 200 caracteres, sem aparar. O sistema nunca fica sem admin ativo (`ultimo-admin`). **Editar pessoa** exige a `versao` lida; se mudou, `versao-antiga`: sem isso, salvar uma tela aberta antes devolvia o acesso de quem tinha sido inativado. Trocar a senha não muda a versão.
- **Importação** (só admin): a planilha vai em blocos de 1 a 100 linhas, cada bloco numa transação. Quando a linha é válida e o SKU está livre, o produto nasce e o saldo maior que 0 entra como movimento de entrada, com motivo "Saldo inicial da importação N" e chave `importacao:N:linha`. SKU de produto ativo: `pulada`, e nada nele muda. SKU de produto arquivado por um desfazer: volta com o cadastro da planilha (`gravada`). SKU arquivado de outro jeito, ou campo inválido: `recusada`. Uma linha ruim não derruba as outras. O motivo diz o que corrigir e não repete o conteúdo da linha.
- **Repetir** um bloco devolve os mesmos resultados sem gravar de novo: é assim que se continua uma importação interrompida. O **ensaio** decide igual à carga e não deixa nada gravado.
- **Desfazer importação** (só admin): estorna e arquiva cada produto gravado por ela que ninguém tocou depois (mesma `versao` e nenhum outro movimento, sem contar os de importação já desfeita). Os tocados ficam como estão, e a resposta traz o SKU deles. Só uma vez (`ja-desfeita`); importação desfeita não recebe linha.
- **Reposição:** ver a ficha em `PLAN.md` §3 (D14). Só produto ativo, do que acaba antes para o que acaba depois; sem saída, no fim, por nome.
- **Painel:** ver a ficha em `PLAN.md` §3 (D17). Conta movimentos, não soma quantidades de unidades diferentes.
- **Texto:** caractere invisível de formato (U+200B, U+00AD…) não conta como conteúdo e não entra em SKU, unidade nem nome de acesso; em nome e motivo só fica o que emoji composto e escrita precisam (U+200D, U+200C).
- **Listas:** 20 por página; página fora do alcance devolve `itens: []` com o `total` certo. Produtos e pessoas por nome, em ordem alfabética do português (acento não manda para o fim); movimentos do mais novo para o mais velho. A busca olha SKU e nome, sem diferenciar maiúsculas nem acentos, e trata `%` e `_` como texto comum.
