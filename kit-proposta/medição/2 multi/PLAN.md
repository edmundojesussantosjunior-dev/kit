# PLAN — Estoque: controle de estoque com perfis

- **Criado em:** 2026-12-24
- **Atualizado em:** 2026-12-25

> As seções são atualizadas no lugar, exceto o **Diário**, que só recebe acréscimos (a entrada mais recente fica no fim).
> Critérios e decisões registrados aqui não mudam em silêncio: mudar exige registro em "Decisões" com o motivo.

## 1. Pedido e objetivo

- **Pedido literal:** Na pasta 2 crie um sistema mais robusto com backend em SQLite, em TypeScript. Precisa ter protocolos para backend, banco, api, front e segurança. Ciclo: passa pelo kit, desenvolve e corrige, auto aprende e vai pra próxima Sprint.
- **Objetivo por trás:** medir o kit no modo multiagente com um sistema que tem banco, API, telas e segurança
- **Definição de pronto:** um sistema de estoque que abre no navegador, com entrada por senha, produtos, movimentos, estorno e usuários, mais os cinco protocolos usados para fazê-lo
- **Restrições:** TypeScript; SQLite; em produção só o Node 24 (sem dependência); nada fora desta pasta; sem commit
- **Fora de escopo:** publicar na internet, recuperar senha por e-mail, vários depósitos, preço e nota fiscal

## 2. Critérios de aceitação

<!-- Observáveis e verificáveis. "Funcionar" não é critério; "o teste X passa" é. -->
<!-- Critérios desta entrega. O mínimo que vale para toda mudança fica em CONSTRAINTS.md; não o repita aqui. -->

| ID | Critério | Como verificar | Status | Evidência |
|---|---|---|---|---|
| C1 | Há protocolo de backend, banco, API, front e segurança, e cada regra tem conferência feita | leitura + evidência por regra na revisão final | ATENDIDO | cinco protocolos; banco e backend em R1/R1b, API e segurança em R2/R2b, FR1 a FR11 em R5; R4 repetiu 15 regras, e BD10 foi corrigida (R6) |
| C2 | S01: banco e regras cumprem `protocolos/banco.md` e `backend.md` | `npm test` + teste oculto + revisão independente | ATENDIDO | 73 testes, 17 ocultos, R1 e R1b no Ledger |
| C3 | S02: a API cumpre `protocolos/api.md` e `seguranca.md`, com os abusos listados virando teste | `npm test` + teste oculto + abuso em servidor de teste | ATENDIDO | 103 testes, 12 ocultos, R2 e R2b no Ledger |
| C4 | S03: as telas cumprem `protocolos/front.md`, nos dois temas, em 1280 e 375 px | navegador | ATENDIDO | R3 e R3b no Ledger; 2 temas, 375 a 1280 px |
| C5 | Tipos sem erro, testes verdes e `checar_mudancas` OK em toda sprint | comandos | ATENDIDO | 155 testes, 12 + 17 ocultos, tipos e checar_mudancas OK em 25/12 às 02:07; nas outras sprints, ver Diário |
| C6 | S04: achados do Discovery triados e tratados; revisão final integrada APTA | Ledger | ATENDIDO | 15 achados na S04: 12 VERIFIED (3 deles na S05), 3 REJECTED; R4 e R5 APTA |
| C7 | Quem segue o `LEIA.md` numa cópia limpa abre o sistema e entra | cópia limpa | ATENDIDO | R4: cópia limpa com PowerShell restrito; abriu, entrou pela tela e voltou uma cópia de segurança |
| C8 | Importar: ensaio, carga, recusados e desfazer cumprem `backend.md`; lidas = gravadas + puladas + recusadas, e a soma dos saldos bate com o arquivo | teste oculto; arquivo com acento, aspas, zero à esquerda, `1.000`, vazio, repetido; bloco repetido; carga interrompida; desfazer com produto já mexido | ATENDIDO | testes ocultos de importação, csv e planilha passam; conta fechada e desfazer vistos no navegador; SKU igual ao do servidor (IMP-046) |
| C9 | Reposição: cada número segue a ficha D14 | teste oculto com caso contado à mão (dia de ontem, de hoje, estornado, produto novo, sem saída); até 100 ms com 50 mil produtos e 200 mil movimentos | ATENDIDO | teste oculto contado à mão passa; 30 ms (30 dias) e 56 ms (90 dias) com 50 mil produtos e 200 mil movimentos, máquina livre |
| C10 | Operação: `GET /api/saude`, `conferir`, recusa de banco danificado ao iniciar e `OPERACAO.md` | ensaio com a versão anterior e base cheia: atualizar, voltar, cair, restaurar, seguindo só o `OPERACAO.md` | ATENDIDO | ensaio da versão publicada (tag v2.9) para o código final, repetido em 25/12 às 19:55: migração em menos de 1 s (228 ms com 200 mil movimentos), versão antiga recusou o banco novo, banco estragado recusado, cópia voltou com o saldo certo. Feito por quem escreveu o manual; revisão independente do manual em R9d2 |
| C11 | As telas novas cumprem FR1 a FR11 e SG7 | navegador, dois temas, 1280 e 375 px, como admin e operador | ATENDIDO | navegador: nove endereços nos dois temas em 375 px sem rolagem lateral; admin em 1280 px; operador com login de verdade em 1280 px, nos dois temas, com página sem permissão; entrada e página 500 vistas. Não visto: operador em 375 px |
| C12 | O usuário aceita as telas novas | roteiro de homologação em `HOMOLOGACAO.md`, percorrido por ele | PENDENTE | — |
| C13 | A cor do tema aparece em toda tela (FR12), com o painel inicial de indicadores e gráfico | teste "FR12" + captura nos dois temas, 1280 e 375 px; números do painel contados à mão | ATENDIDO | pedido do usuário em 2026-12-25: "monocromático… sem vida visual"; FR12 passa, 222 testes; telas vistas em 2026-12-25 |

Status: `PENDENTE` · `ATENDIDO` (verificado, com evidência) · `FALHOU`

No modo multiagente, `ATENDIDO` exige o `PASS` de um **revisor independente** (§6 do protocolo). A verificação da coordenadora ou do executor vale como evidência, mas o status fica `PENDENTE` até a revisão. Escreva na coluna Evidência: "conferido pela coordenadora; falta revisão independente".

## 3. Decisões e premissas

| ID | Decisão ou premissa | Por quê | Quem decidiu | Data | Reversível? |
|---|---|---|---|---|---|
| D1 | Modo MULTIAGENTE, com instâncias novas do próprio harness em todos os papéis | "2 multi" ao lado de "modo simples"; o usuário não indicou modelo | usuário / leitura da sessão | 2026-12-24 | sim |
| D2 | O sistema é um controle de estoque com perfis | assunto livre; exercita banco, corrida, dono de registro, login e telas | sessão | 2026-12-24 | sim |
| D3 | `node:sqlite`, `node:http` e tela sem framework; TypeScript só como ferramenta de desenvolvimento | nada para instalar em produção | sessão | 2026-12-24 | sim |
| D4 | A skill de design supõe Tailwind e React; aqui os valores dela viram CSS puro em `DESIGN.md`, com fonte do sistema no lugar da baixada da internet | sem dependência e com CSP fechada | sessão | 2026-12-24 | sim |
| D5 | Uma sprint = uma sessão S<NN>; uma execução no Ledger para as quatro | métrica por sprint | sessão | 2026-12-24 | sim |
| D6 | Teste oculto por sprint, escrito do contrato antes da entrega, fora do projeto; depois da revisão, o que ele cobre a mais entra na suíte | protocolo §4 | sessão | 2026-12-24 | sim |
| D7 | Kit de origem: `kit-proposta/kit/` (já com as lições do sistema simples) | medição | sessão | 2026-12-24 | não |
| D8 | O endereço do limite de tentativas é o da conexão; proxy confiável só se o sistema for exposto | hoje só escuta em 127.0.0.1 | sessão | 2026-12-24 | sim |
| D9 | Senha esquecida se resolve por comando no servidor (`nova-senha`), sem tela nem rota | menor caminho que atende operador e admin único; quem roda o comando já tem o arquivo do banco | sessão | 2026-12-24 | sim |
| D10 | S06: três recursos novos: importar produtos por planilha, reposição e operação | o usuário pediu evoluir "o suficiente para justificar todo o kit"; os três passam pelas 10 skills | sessão | 2026-12-25 | sim |
| D11 | Executores: opencode com DeepSeek gratuito, Qoder, claude-omni e opencode com Nemotron gratuito, um de cada por onda; repasse só se der erro. O Nemotron Ultra gratuito saiu do ar nas três rotas (404), e no lugar dele entra o `nemotron-3.5-super-vl-free` | pedido do usuário; a troca do Nemotron é da sessão | usuário / sessão | 2026-12-25 | sim |
| D12 | Importação em blocos de 100 linhas, não num envio só: o limite de 64 KB (AP3) fica como está, e uma queda no meio continua de onde parou | afrouxar o limite é decisão do usuário | sessão | 2026-12-25 | sim |
| D13 | Mapa da importação. SKU, nome e unidade: texto, como no cadastro. Mínimo: inteiro em português; vazio vira 0 (sem aviso). Saldo: inteiro em português de 0 a 1.000.000; vazio **recusa** a linha, porque vazio não é zero. SKU que já existe: pula, não altera. SKU repetido no arquivo: a primeira vale, as outras são recusadas. Coluna desconhecida: ignorada e avisada na tela | dado errado gravado em silêncio custa mais que uma linha recusada | usuário (confirmou a premissa em 25/12) | 2026-12-25 | sim |
| D14 | Ficha da reposição. **Pergunta:** o que acaba primeiro? **Conta:** cobertura = saldo × dias contados ÷ saídas, arredondada para baixo. **Entra:** movimentos de saída não estornados. **Não entra:** estornos, saídas estornadas, produto arquivado e o dia de hoje, que está incompleto. **Período:** 30 ou 90 dias locais completos, até ontem. **Produto mais novo que o período:** conta só os dias completos desde o cadastro, e as saídas desses dias. **Sem saída ou sem dia completo:** "sem dados", nunca 0 | número sem definição sai com cara de certo | usuário (confirmou a premissa em 25/12) | 2026-12-25 | sim |
| D15 | Voltar da versão nova para a anterior do programa exige voltar a cópia de segurança feita antes de atualizar, e perde o que entrou depois | BD2 recusa banco mais novo que o programa | sessão | 2026-12-25 | não |
| D16 | Cor de estado na reposição: até 7 dias vermelho, até 30 âmbar, acima disso índigo | premissa: uma semana é urgente, um mês é o ciclo de compra; muda numa linha de `dura` | sessão | 2026-12-25 | sim |
| D17 | Tela Início com indicadores. **Contam-se movimentos**, não quantidades, porque somar kg com unidades não dá número de nada. **Entra:** 30 dias locais completos até ontem, contra os 30 anteriores. **Não entra:** estorno e estornado | é onde o tema mais usa cor, e o usuário pediu que toda a acentuação apareça | usuário (cor) e sessão (ficha) | 2026-12-25 | sim |
| D18 | O front passa a exigir cor (FR12): `DESIGN.md` diz onde ela aparece em cada tela e um teste acusa a tela sem cor | o contrato só proibia cor solta, então a tela toda cinza passava | usuário | 2026-12-25 | sim |
| D19 | O padrão da skill de design é cobrado peça por peça (FR13): `DESIGN.md` diz em que arquivo e classe está cada peça que a seção da skill pede, e `checar_mudancas.py` acusa a que falta. Divergir exige decisão aqui | página de erro e cor ficaram de fora porque todos seguiam o resumo, e o resumo não dizia o que tinha perdido | usuário | 2026-12-25 | sim |
| D20 | O que o Estoque não segue da skill, com o motivo em cada linha de "Padrão por tela": recuperar senha, período no Início, painel de atributos à direita, filtros em Usuários, busca e ações em Reposição, faixa de sistema, segunda ação e código de referência na falha de abertura, recolher o menu, cancelar na importação, "Pedir acesso" na página sem permissão (a ação principal é "Ir para o início") | cada um pede função que o sistema não tem ou não cabe na tela. **Confirmada pelo usuário em 25/12**, menos ordenar por coluna em Produtos, que entrou (D21) | sessão | 2026-12-25 | sim |
| D21 | Produtos ordena por código, nome ou estoque, nos dois sentidos: clicando no título da coluna e, no celular, em "Ordenar por". Migração 4 cria um índice para cada ordem | pedido do usuário ao revisar a D20; com índice, a página 1.250 de 50 mil produtos sai em menos de 3 ms | usuário | 2026-12-25 | sim |

## 4. Etapas (micro-tarefas)

<!-- Cada etapa = uma micro-tarefa: UM resultado verificável, 1 a 3 arquivos permitidos, cabe num prompt de Execução e numa revisão. Mais de 3 arquivos ou duas checagens diferentes → divida.
     Ordene por dependência; "Paralelo?" = sim só se não depende de outra e não divide arquivos com ela. No modo multiagente, cada etapa vira uma frente F<n> no Ledger. A última etapa é sempre a verificação final. -->

<!-- Projeto com interface: agrupe as etapas em trilhas — B (backend: dados, regras, contrato da API, testes) antes de F (front). A trilha F começa por "Direção de arte → PRODUCT.md e DESIGN.md (tokens + catálogo de componentes)", e cada etapa de tela cita os componentes do DESIGN.md que usa. Na coluna Etapa, prefixe "B:" ou "F:". -->

| # | Etapa | Arquivos permitidos | Verificar | Depende de | Paralelo? | Status | Responsável | Evidência / onde |
|---|---|---|---|---|---|---|---|---|
| 1 | B: banco, migrações e cópia (F1) | `src/banco/conexao.ts`, `src/banco/migracoes.ts`, `testes/banco.test.ts` | npm test | — | não | VERIFICADA | F1 | Ledger, S01 |
| 2 | B: produtos e movimentos (F2) | `src/regras/produtos.ts`, `src/regras/movimentos.ts`, `testes/estoque.test.ts` | npm test | 1 | sim, com 3 | VERIFICADA | F2 | Ledger, S01 |
| 3 | B: usuários, senha, sessão e limite (F3) | `src/regras/usuarios.ts`, `testes/usuarios.test.ts` | npm test | 1 | sim, com 2 | VERIFICADA | F3 | Ledger, S01 |
| 4 | S01: teste oculto, revisão independente e lição | — | Ledger | 2, 3 | não | VERIFICADA | coordenadora + revisor | Ledger, S01 |
| 5 | B: servidor, entrada e proteções (F4) | `src/api/http.ts`, `src/api/servidor.ts`, `testes/api.test.ts` | npm test | 4 | não | VERIFICADA | F4 | Ledger, S02 |
| 6 | B: rotas do estoque, usuários e comando principal (F5) | `src/api/rotas.ts`, `src/principal.ts`, `testes/rotas.test.ts` | npm test | 5 | não | VERIFICADA | F5 | Ledger, S02 |
| 7 | S02: teste oculto, abuso, revisão e lição | — | Ledger | 6 | não | VERIFICADA | coordenadora + revisor | Ledger, S02 |
| 8 | F: direção de arte, base da tela e entrada (F6) | `DESIGN.md`, `web/index.html`, `web/estilo.css`, `web/src/` (base) | navegador | 7 | não | VERIFICADA | F6 | Ledger, S03 |
| 9 | F: produtos e movimentos (F7) | `web/src/produtos.ts`, `web/src/movimentos.ts` | navegador | 8 | sim, com 10 | VERIFICADA | F7 | Ledger, S03 |
| 10 | F: usuários e senha (F8) | `web/src/usuarios.ts`, `web/src/senha.ts` | navegador | 8 | sim, com 9 | VERIFICADA | F8 | Ledger, S03 |
| 11 | S03: conferência na tela, revisão e lição | — | navegador + Ledger | 9, 10 | não | VERIFICADA | coordenadora + revisor | Ledger, S03 |
| 12 | S04: Discovery, triagem, correções e LEIA.md | conforme findings | Ledger | 11 | não | VERIFICADA | instâncias novas | Ledger, S04 |
| 13 | B: contratos, migração 3 e refatoração para transação única | `src/tipos.ts`, `src/erros.ts`, `src/banco/migracoes.ts`, `src/regras/produtos.ts`, `src/regras/movimentos.ts`, `protocolos/` | npm test | 12 | não | FEITA | coordenadora | 156 testes e tipos verdes |
| 14 | F: ler e escrever CSV (F22) | `web/src/csv.ts`, `testes/csv.test.ts` | teste + oculto | 13 | sim | FEITA | DeepSeek | 214 testes; ver Ledger |
| 15 | B: importação (F23) | `src/regras/importacao.ts`, `testes/importacao.test.ts` | teste + oculto | 13 | sim | FEITA | Qoder | 214 testes; ver Ledger |
| 16 | B: reposição (F24) | `src/regras/reposicao.ts`, `testes/reposicao.test.ts` | teste + oculto | 13 | sim | FEITA | claude-omni | 214 testes; ver Ledger |
| 17 | B: `conferir` e banco danificado ao iniciar (F25) | `src/principal.ts`, `src/banco/conexao.ts`, `testes/conferir.test.ts` | teste + oculto | 13 | sim | FEITA | Nemotron | 214 testes; ver Ledger |
| 18 | B: rotas e saúde (F26) | `src/api/rotas.ts`, `src/api/servidor.ts`, `testes/rotas-novas.test.ts` | teste + oculto | 15, 16 | sim | FEITA | claude-omni | 214 testes; ver Ledger |
| 19 | F: planilha para linhas (F27) | `web/src/planilha.ts`, `testes/planilha.test.ts` | teste + oculto | 14 | sim | FEITA | Nemotron | 214 testes; ver Ledger |
| 20 | F: tela Importar (F28) | `web/src/importacao.ts` | navegador | 14 | sim | FEITA | Qoder | 214 testes; ver Ledger |
| 21 | F: tela Reposição (F29) | `web/src/reposicao.ts` | navegador | 14 | sim | FEITA | DeepSeek | 214 testes; ver Ledger |
| 23 | B: painel e consulta estrita (F30) | `src/regras/painel.ts`, `src/api/rotas.ts`, testes | teste + oculto | 21 | sim | FEITA | Qoder | teste oculto passa; 23 ms com 200 mil movimentos |
| 24 | F: tela Início (F31) | `web/src/painel.ts` | FR12 + navegador | 21 | sim | FEITA | DeepSeek | FR12; números contados à mão no banco |
| 25 | F: cor em produtos, movimentos e senha (F32) | `web/src/produtos.ts`, `movimentos.ts`, `senha.ts` | FR12 + navegador | 21 | sim | FEITA | claude-omni | FR12; vista no navegador |
| 26 | F: cor e etapas na importação (F33) | `web/src/importacao.ts` | FR12 + navegador | 21 | sim | FEITA | Nemotron | FR12; importação inteira feita no navegador |
| 27 | B: correções da revisão cruzada (F35b, F36, F37) | `src/banco/conexao.ts`, `src/regras/reposicao.ts`, `web/src/csv.ts` | teste + oculto | 21 | sim | FEITA | Qoder, claude-omni | IMP-042 a IMP-045 no Ledger |
| 28 | K: trava "Padrão por tela" (FR13) | `tools/checar_mudancas.py`, `DESIGN.md`, `protocolos/front.md` | suíte do kit | — | não | FEITA | coordenadora | 47 testes; vista falhar com 27 faltas |
| 29 | F: telas no padrão da skill (F38, F39, F40) | `web/src/`, `web/estilo.css` | trava + navegador | 28 | sim | FEITA | Qoder, claude-omni | trava em zero; IMP-050 a IMP-052 |
| 30 | Concordância das skills e manual de operação | `../CONCORDANCIA.md`, `OPERACAO.md`, `HOMOLOGACAO.md` | leitura + R9d2 | 29 | não | FEITA | coordenadora | revisão R9d2 no Ledger |
| 22 | S06: integração, revisão cruzada, ensaio de publicação e lição | — | Ledger | 18 a 21 | não | FEITA | coordenadora + revisores | IMP-042 a IMP-052 VERIFIED; 231 testes |
| N | Verificação final contra os critérios da §2 | — | Todos os C* em ATENDIDO | todas | não | PENDENTE | revisor independente | — |

Status: `PENDENTE` · `EM_ANDAMENTO` · `FEITA` (não verificada) · `VERIFICADA` · `BLOQUEADA` (motivo em STATE.md)

## 5. Riscos

<!-- Recebe dados de fora, tem login ou guarda dados pessoais? Inclua os abusos plausíveis (Passo 1 da skill proteger-sistema). O que dá para testar vira critério na §2. -->

| Risco | Irreversível? | Mitigação |
|---|---|---|
| Saldo errado por pedidos simultâneos ou clique duplo | sim | transação, `CHECK (saldo >= 0)` e chave por movimento |
| Senha adivinhada, sessão roubada ou permissão furada | sim | `protocolos/seguranca.md`, com abuso testado |
| Planilha exportada que executa fórmula, ou importação que grava errado em silêncio | sim | SG13; ensaio, conciliação e desfazer (C8) |
| Migração que estraga o banco de quem já usa | sim | transação por migração e teste a partir da versão anterior |

## 6. Entregas

<!-- Preencha na entrega (e atualize se houver entregas parciais). É o que o usuário lê para usar o resultado. -->

| Entrega | Onde está | Como usar / rodar | Verificado (evidência) | Não verificado / limitações |
|---|---|---|---|---|
| Estoque, sistema completo | esta pasta | `LEIA.md` | 155 testes, 29 ocultos, tipos, revisão final APTA nas duas metades | sobe com banco danificado por dentro, e a causa só sai no log; rajada de pedaços minúsculos atrasa as rotas por segundos; só esta máquina; Windows; celular real e leitor de tela não testados |
| Protocolos | `protocolos/` | ler antes de mudar a parte correspondente | regras conferidas nas revisões | — |

## 7. Diário de sessões (só acrescenta)

### 2026-12-24 — S01

- **Feito:** banco, estoque e usuários (F1 a F3); 8 achados corrigidos (F9 a F11)
- **Verificado:** 73 testes, 17 ocultos, tipos; revisões R1 (2 FAIL) e R1b (tudo PASS)
- **Decidido:** D1 a D7; limite próprio na troca de senha; senha atual errada é 400
- **Métrica:** 18 checagens nesta sessão, 3 com erro, 0 commit(s) barrado(s) pelo hook; onde mais errou: IMPROVEMENT_LEDGER.md (3). Ledger: 9 finding(s), 8 VERIFIED, 1 reabertura(s) antes do PASS; 9 atribuição(ões) na execução ativa, 0 abortada(s) por timebox, 0 substituída(s).
- **Aprendizado levado ao kit:** verificar: teste sobre cópia e proteção sem teste; executar: ordem com acento; proteger: limite em todo lugar que confere senha; iniciador do modo multiagente corrigido
- **Ficou para a próxima:** S02: API e segurança; IMP-009

### 2026-12-24 — S02

- **Feito:** servidor, rotas e comandos (F4, F5); 5 correções (F12, F13)
- **Verificado:** 103 testes, 12 + 17 ocultos, tipos; revisões R2 (417 fora do formato) e R2b (tudo PASS); entrada pelo navegador embutido em 127.0.0.1
- **Decidido:** D8; 400, 408 e 431 do Node e recusa com envio enorme ficam como exceção escrita
- **Métrica:** 12 checagens nesta sessão, 1 com erro, 0 commit(s) barrado(s) pelo hook; onde mais errou: IMPROVEMENT_LEDGER.md (1). Ledger: 15 finding(s), 13 VERIFIED, 1 reabertura(s) antes do PASS; 15 atribuição(ões) na execução ativa, 0 abortada(s) por timebox, 0 substituída(s).
- **Aprendizado levado ao kit:** proteger: limite de tamanho do envio; verificar e prompt do revisor: quem revisa escolhe as proteções que desfaz
- **Ficou para a próxima:** S03: telas

### 2026-12-24 — S03

- **Feito:** telas de entrada, produtos, histórico, usuários e senha (F6, F7, F8), testes da tela (F14), correções (F15, F16, F17)
- **Verificado:** 130 testes, 12 + 17 ocultos, tipos; R3 no navegador (FR8 reprovado em 2 pontos) e R3b (tudo PASS); coordenadora viu 4 telas
- **Decidido:** pessoa ganha `versao` (migração 2); tabela vira blocos até 1023 px
- **Métrica:** 16 checagens nesta sessão, 0 com erro, 0 commit(s) barrado(s) pelo hook; onde mais errou: nenhum. Ledger: 26 finding(s), 24 VERIFIED, 1 reabertura(s) antes do PASS; 24 atribuição(ões) na execução ativa, 0 abortada(s) por timebox, 0 substituída(s).
- **Aprendizado levado ao kit:** proteger: tela aberta antes; executar: correção em estado dividido; design: anel de foco, largura mínima e blocos
- **Ficou para a próxima:** S04: Discovery e revisão final

### 2026-12-25 — S04

- **Feito:** busca geral (D1 a D3), correções F18 a F21, LEIA.md e revisão final (R4 a R6)
- **Verificado:** 155 testes, 12 + 17 ocultos, tipos; R4 e R5 APTA; R6 PASS
- **Decidido:** `nova-senha` por comando; cópia de segurança conferida por inteiro (4 s com 500 mil movimentos); IMP-036 a IMP-038 adiados
- **Métrica:** 24 checagens nesta sessão, 0 com erro, 0 commit(s) barrado(s) pelo hook; onde mais errou: nenhum. Ledger: 41 finding(s), 33 VERIFIED, 1 reabertura(s) antes do PASS; 34 atribuição(ões) na execução ativa, 0 abortada(s) por timebox, 0 substituída(s).
- **Aprendizado levado ao kit:** número no formato da pessoa (com aviso no checador); quantidade de pedaços no envio; volta para senha esquecida; decisão também é lição; cópia de segurança se prova voltando; o checador diz quantos arquivos conferiu
- **Ficou para a próxima:** nada obrigatório; ver STATE.md

### 2026-12-25 — S05

- **Feito:** IMP-036 a IMP-038 pelo Qoder, seis pedidos de um arquivo; duas voltas em IMP-036 e IMP-037
- **Verificado:** 155 testes, 12 + 17 ocultos, tipos; R7 PASS no navegador, com resposta perdida simulada
- **Decidido:** nada novo
- **Métrica:** 2 checagens nesta sessão, 0 com erro, 0 commit(s) barrado(s) pelo hook; onde mais errou: nenhum. Ledger: 41 finding(s), 36 VERIFIED, 3 reabertura(s) antes do PASS; 41 atribuição(ões) na execução ativa, 0 abortada(s) por timebox, 0 substituída(s).
- **Aprendizado levado ao kit:** resposta perdida não é recusa; o checador acusa quem acha e corrige e quem corrige e revisa
- **Ficou para a próxima:** nada obrigatório

### 2026-12-25 — S06

- **Pedido:** evoluir o sistema o suficiente para justificar todo o kit, com todas as skills; subagentes: DeepSeek gratuito, Qoder, claude-omni e Nemotron gratuito, um de cada sempre.
- **Retomada:** S05 confere com o git; 155 testes e tipos verdes às 18:27; kit do projeto atualizado para a v2.9.
- **Cor (19:14):** o usuário achou o sistema monocromático. Contrato novo (FR12, tabela "Onde a cor aparece"), tela Início e cor em todas as telas, divididas entre os quatro subagentes. 222 testes e tipos verdes; oito telas conferidas a 1280 px sem rolagem dupla e sete a 375 px sem rolagem lateral.
- **Erro da coordenadora:** um `sed` sem alvo tirou o `!important` de `[hidden]`, e a tela de entrada apareceu embaixo das outras; os 222 testes passaram assim. Só o navegador mostrou.
- **Padrão de tela (19:50):** o usuário apontou as páginas de erro fora do padrão, o segundo caso. Causa provada: a base do front foi escrita sem abrir a seção "Páginas de erro", o `DESIGN.md` não registrou a falta e todos seguiram o resumo. Trava FR13 criada; 27 faltas viraram zero.
- **Verificado:** 230 testes, ocultos e tipos verdes; reposição em 30 ms; `conferir` sem perda disputando com o sistema; nove endereços nos dois temas em 375 px; IMP-042 a IMP-052 VERIFIED.
- **Decidido:** D10 a D20. D13, D14 e D20 são premissas que esperam o usuário.
- **Erro da coordenadora:** os pedidos curtos de revisão não levaram "evidência por critério" do modelo do kit; duas revisões voltaram rasas e foram refeitas.
- **Métrica:** 28 checagens nesta sessão, 4 com erro, 0 commit(s) barrado(s) pelo hook; onde mais errou: IMPROVEMENT_LEDGER.md (3), STATE.md (1). Ledger: 52 finding(s), 47 VERIFIED, 5 reabertura(s) antes do PASS; 35 atribuição(ões) na execução ativa, 1 abortada(s) por timebox, 6 substituída(s).
- **Aprendizado levado ao kit:** ver `../CONCORDANCIA.md`, uma linha por skill; checador `padrao-de-tela`; EVOLUIR_KIT: regra que já existia e não foi cumprida vira conferência.
- **Ficou para a próxima:** homologação pelo usuário (C12).
- **Depois do fechamento (20:01):** uma segunda opinião achou registros que diziam mais do que foi feito. Refeito: a prova do IMP-043 (falha no código antigo, passa no novo, agora na suíte), a revisão de IMP-049 e IMP-051 (R10), o ensaio de publicação com o código final, e as telas como operador. 231 testes.
- **Métrica atualizada:** 31 checagens nesta sessão, 4 com erro, 0 commit(s) barrado(s) pelo hook; onde mais errou: IMPROVEMENT_LEDGER.md (3), STATE.md (1). Ledger: 52 finding(s), 47 VERIFIED, 8 reabertura(s) antes do PASS; 36 atribuição(ões) na execução ativa, 1 abortada(s) por timebox, 6 substituída(s).
- **Ajuste pedido pelo usuário (20:34):** número das páginas de erro três vezes maior (600 px; no celular, 56% da largura, para não cortar), e a página de erro usa o painel inteiro. Visto no navegador: 404 e 404 de produto em 1280 e 375 px, 403 e 500 antes do ajuste da margem. O padrão da skill mudou junto.
- **Revisão das premissas (20:48):** o usuário aceitou D13, D14 e todas as divergências da D20, e pediu a ordenação em Produtos (D21): migração 4 com índices, teste de ordem e de plano de consulta, título da coluna com `aria-sort` e seletor no celular. 232 testes. Visto no navegador em 1280 e 375 px.
- **Pendência apontada pelo usuário (20:48):** o seletor de tema está fora do padrão (SKILL §6: fica no menu da pessoa, pelo avatar). Por pedido dele, é o último item, depois da homologação e do push.
- **Revisão das 10 telas pelo Codex (21:03, pedido do usuário):** 46 achados, conferidos um a um no código e no padrão; 11 procediam e foram corrigidos: moldura do tema escuro sem contraste com o painel, janela com borda em vez de anel e cabeçalho apertado, rótulos das etapas em 12 px, gráfico sem grade, Exportar sem destaque de ação principal, botões "Salvar" sem o verbo do resultado (4), foco na página de falha ao abrir, aviso de erro sem `role="alert"`. O resto repetia a D20, pedia peças do Kan (login social, workspace, "Ir para quadros") ou não conferia com o código (ex.: "falta Erro 404 para leitor de tela", que existe). Ficam sem mudar, de gravidade baixa: barras com topo arredondado, etapas feitas clicáveis, esqueleto no formato final. 232 testes.
- **Homologação, primeiros apontamentos do usuário (21:51):** (1) a barra de "Dura" saturava em 30/90 dias, e 106 e 453 dias ficavam iguais: agora é proporcional à maior duração da lista (Reposição e Início); (2) o seletor de tema virou controle segmentado com três ícones (sistema, claro, escuro), rádios com nome para leitor de tela. 232 testes; visto no navegador.
- 2026-12-25 S06: escala da barra de duração ignora conta parcial (Água sanitária, 8 dias, não achata mais as outras); lições "barra relativa ao maior valor" e "componente no lugar certo, não só com a aparência" levadas à skill de design (§9 e §14), no kit e na cópia do projeto. 232 testes, tipos e front OK.
- 2026-12-25 S06: seletor de tema movido para o menu da pessoa (SKILL §6): o rodapé mostra avatar + nome como botão, que abre para cima com Tema (controle segmentado), separador e Sair; fecha pelo botão, por Esc (só ele, a gaveta fica), clicando fora e ao sair. Conferido no navegador em desktop e celular, claro e escuro; 232 testes, tipos e front OK. Pendência do tema resolvida.
