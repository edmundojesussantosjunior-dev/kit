# PLAN — Gastos: controle de gastos pessoais

- **Criado em:** 2026-12-24
- **Atualizado em:** 2026-12-24

> As seções são atualizadas no lugar, exceto o **Diário**, que só recebe acréscimos (a entrada mais recente fica no fim).
> Critérios e decisões registrados aqui não mudam em silêncio: mudar exige registro em "Decisões" com o motivo.

## 1. Pedido e objetivo

- **Pedido literal:** Na pasta simples crie um sistema pequeno no modo simples, em TypeScript. Ciclo: passa pelo kit, desenvolve e corrige, auto aprende e vai pra próxima Sprint.
- **Objetivo por trás:** medir o kit num projeto pequeno e ter um controle de gastos que funciona no terminal
- **Definição de pronto:** um comando de terminal que lança, lista, resume, corrige e exporta gastos, com os dados num arquivo só do usuário
- **Restrições:** TypeScript; em produção só o Node 24 (sem dependência); nada fora desta pasta; sem commit
- **Fora de escopo:** tela, banco, várias pessoas, várias moedas (o sistema robusto fica em `2 multi`)

## 2. Critérios de aceitação

<!-- Observáveis e verificáveis. "Funcionar" não é critério; "o teste X passa" é. -->
<!-- Critérios desta entrega. O mínimo que vale para toda mudança fica em CONSTRAINTS.md; não o repita aqui. -->

| ID | Critério | Como verificar | Status | Evidência |
|---|---|---|---|---|
| C1 | S01: lançar um gasto guarda valor em centavos, categoria, descrição e data; valor ou data inválidos são recusados com mensagem que diz o que fazer, sem gravar nada | `npm test` + uso no terminal | ATENDIDO | 19 testes; terminal: 12,50, 1.234,56, negativo, data inexistente |
| C2 | S01: listar mostra os gastos por data, com total, e filtra por mês | `npm test` + uso no terminal | ATENDIDO | testes de listagem e mês; terminal |
| C3 | S01: arquivo de dados estragado nunca é sobrescrito; gravação interrompida não perde o anterior | `npm test` | ATENDIDO | testes de arquivo estragado, trava e corrida (150 de 150); contraprova sem a trava falha 3 de 3 |
| C4 | Tipos sem erro e testes verdes em toda sprint | `npm run tipos` e `npm test` | ATENDIDO | 34 testes e tsc sem erro no fim das três sprints |
| C5 | S02: resumo do mês por categoria, do maior para o menor, com participação que soma 100% e total igual ao da listagem | `npm test` + terminal | ATENDIDO | testes de resumo; 200 mil sorteios de participação sem erro |
| C6 | S02: limite mensal por categoria; ao lançar ou resumir, avisa quando passa de 80% e quando estoura, sem impedir o lançamento | `npm test` + terminal | ATENDIDO | testes de limite; mutações de 80%, > e mês morrem |
| C7 | S02: arquivo gravado na S01 abre na S02 sem perder nada | `npm test` com arquivo da S01 | ATENDIDO | teste com arquivo da S01; mutação "sem compatibilidade" morre |
| C8 | S03: corrigir muda só o campo pedido; apagar tira o gasto e o número dele não é reusado; número que não existe é recusado | `npm test` + terminal | ATENDIDO | testes de mudar |
| C9 | S03: exportar gera CSV que abre certo na planilha em português (separador, acento, aspas), não executa fórmula escrita na descrição e não sobrescreve arquivo existente | `npm test` + leitura do arquivo | ATENDIDO | testes de CSV: BOM, aspas, fórmula, não sobrescreve |
| C10 | LEIA.md: quem baixa a pasta instala, testa e usa só com o que está escrito | seguir o LEIA numa cópia limpa | ATENDIDO | cópia limpa: npm ci e tipos OK; comandos do LEIA rodados no PowerShell, por node e por npm |

Status: `PENDENTE` · `ATENDIDO` (verificado, com evidência) · `FALHOU`

No modo multiagente, `ATENDIDO` exige o `PASS` de um **revisor independente** (§6 do protocolo). A verificação da coordenadora ou do executor vale como evidência, mas o status fica `PENDENTE` até a revisão. Escreva na coluna Evidência: "conferido pela coordenadora; falta revisão independente".

## 3. Decisões e premissas

| ID | Decisão ou premissa | Por quê | Quem decidiu | Data | Reversível? |
|---|---|---|---|---|---|
| D1 | Modo SIMPLES | pedido do usuário | usuário | 2026-12-24 | não |
| D2 | O sistema é um controle de gastos pessoais no terminal | o usuário deixou o assunto livre; é pequeno, tem regra de negócio e não repete o que já existe | sessão | 2026-12-24 | sim |
| D3 | Dinheiro em centavos inteiros; valor escrito com vírgula ("12,50" ou "1.234,56"); "12.50" é recusado com explicação | ponto é separador de milhar em português: adivinhar gravaria valor errado | sessão | 2026-12-24 | sim |
| D4 | Dados em `gastos.json` na pasta de quem chama, ou no caminho de `GASTOS_ARQUIVO` | um arquivo legível, sem banco | sessão | 2026-12-24 | sim |
| D5 | Uma sprint = uma sessão S<NN>, para a métrica sair separada | medição | sessão | 2026-12-24 | sim |
| D6 | Kit de origem: `kit-proposta/kit/` | cópia feita da `v2.5` | sessão | 2026-12-24 | não |

## 4. Etapas (micro-tarefas)

<!-- Cada etapa = uma micro-tarefa: UM resultado verificável, 1 a 3 arquivos permitidos, cabe num prompt de Execução e numa revisão. Mais de 3 arquivos ou duas checagens diferentes → divida.
     Ordene por dependência; "Paralelo?" = sim só se não depende de outra e não divide arquivos com ela. No modo multiagente, cada etapa vira uma frente F<n> no Ledger. A última etapa é sempre a verificação final. -->

<!-- Projeto com interface: agrupe as etapas em trilhas — B (backend: dados, regras, contrato da API, testes) antes de F (front). A trilha F começa por "Direção de arte → PRODUCT.md e DESIGN.md (tokens + catálogo de componentes)", e cada etapa de tela cita os componentes do DESIGN.md que usa. Na coluna Etapa, prefixe "B:" ou "F:". -->

| # | Etapa | Arquivos permitidos | Verificar | Depende de | Paralelo? | Status | Responsável | Evidência / onde |
|---|---|---|---|---|---|---|---|---|
| 1 | S01: valor em centavos e datas (testes, depois código) | `src/dinheiro.ts`, `src/datas.ts`, `testes/base.test.ts` | npm test | — | não | VERIFICADA | sessão | testes base |
| 2 | S01: guardar e ler o arquivo com segurança | `src/arquivo.ts`, `testes/arquivo.test.ts` | npm test | 1 | não | VERIFICADA | sessão | testes arquivo e corrida |
| 3 | S01: comandos adicionar e listar | `src/gastos.ts`, `src/cli.ts`, `testes/cli.test.ts` | npm test + terminal | 2 | não | VERIFICADA | sessão | testes cli + terminal |
| 4 | S01: tentar quebrar, corrigir e levar a lição ao kit | os acima + kit | checadores | 3 | não | VERIFICADA | sessão | 5 defeitos achados e corrigidos; kit atualizado |
| 5 | S02: resumo por categoria | `src/resumo.ts`, `src/cli.ts`, `testes/resumo.test.ts` | npm test | 3 | não | VERIFICADA | sessão | testes resumo |
| 6 | S02: limites e avisos, com arquivo da S01 ainda válido | `src/arquivo.ts`, `src/resumo.ts`, `src/cli.ts`, testes | npm test | 5 | não | VERIFICADA | sessão | testes resumo e arquivo |
| 7 | S02: tentar quebrar, corrigir e levar a lição ao kit | os acima + kit | checadores | 6 | não | VERIFICADA | sessão | 6 mutações mortas; defeito com 200 mil gastos corrigido; kit atualizado |
| 8 | S03: corrigir e apagar | `src/gastos.ts`, `src/cli.ts`, `testes/mudar.test.ts` | npm test | 6 | não | VERIFICADA | sessão | testes mudar |
| 9 | S03: exportar CSV | `src/csv.ts`, `src/cli.ts`, `testes/csv.test.ts` | npm test | 6 | não | VERIFICADA | sessão | testes csv |
| 10 | S03: LEIA.md, tentar quebrar, corrigir e levar a lição ao kit | `LEIA.md`, os acima, kit | cópia limpa + checadores | 9 | não | VERIFICADA | sessão | nenhum defeito novo no ataque; kit atualizado |
| N | Verificação final contra os critérios da §2 | — | Todos os C* em ATENDIDO | todas | não | VERIFICADA | sessão | C1 a C10 conferidos pela sessão, sem revisor independente (modo simples) |

Status: `PENDENTE` · `EM_ANDAMENTO` · `FEITA` (não verificada) · `VERIFICADA` · `BLOQUEADA` (motivo em STATE.md)

## 5. Riscos

<!-- Recebe dados de fora, tem login ou guarda dados pessoais? Inclua os abusos plausíveis (Passo 1 da skill proteger-sistema). O que dá para testar vira critério na §2. -->

| Risco | Irreversível? | Mitigação |
|---|---|---|
| Perder o arquivo de gastos numa gravação interrompida | sim | gravar em arquivo temporário e trocar pelo definitivo; recusar arquivo que não entende |

## 6. Entregas

<!-- Preencha na entrega (e atualize se houver entregas parciais). É o que o usuário lê para usar o resultado. -->

| Entrega | Onde está | Como usar / rodar | Verificado (evidência) | Não verificado / limitações |
|---|---|---|---|---|
| Sistema de gastos | `src/`, uso em `LEIA.md` | `node src/cli.ts` | 34 testes, tipos, mutações, corrida e 200 mil gastos; PowerShell | planilha não aberta de fato (CSV conferido byte a byte); só testado no Windows; sem revisor independente |

## 7. Diário de sessões (só acrescenta)

### 2026-12-24 — S01

- **Feito:** projeto iniciado com `tools/iniciar_projeto.py`; adicionar e listar.
- **Verificado:** C1 a C3; 19 testes; tipos limpos; checar_mudancas OK contra a base.
- **Defeitos achados tentando quebrar (testes verdes não viam):** gasto perdido em lançamentos simultâneos; quebra de linha forjando a listagem; categoria repetida por forma do acento; descrição com "-5" recusada; `id` repetido vindo do arquivo.
- **Decidido:** D1 a D6.
- **Métrica:** 1 checagens nesta sessão, 0 com erro, 0 commit(s) barrado(s) pelo hook; onde mais errou: nenhum.
- **Aprendizado levado ao kit:** o checador acusava o próprio kit recém-copiado (corrigido, 3 testes); verificar-e-entregar: corrida se prova repetindo e com contraprova; proteger-sistema: texto de fora em terminal e log; depurar-falha: nada novo; padrao-design-sistemas: não tocou tela.
- **Ficou para a próxima:** resumo e limites (S02).

### 2026-12-24 — S02

- **Feito:** resumo por categoria e limites com aviso; apoio comum dos testes.
- **Verificado:** C5 a C7; 26 testes; tipos limpos; checar_mudancas OK contra a S01.
- **Defeito achado:** com 200 mil gastos nenhum comando rodava (`Math.max(...lista)` estoura a pilha). A regra "medir com base grande" de executar-tarefa levou até ele.
- **Desvio:** teste e código da S02 foram escritos juntos, sem ver o vermelho; compensado com 6 mutações, todas acusadas.
- **Métrica:** 1 checagens nesta sessão, 0 com erro, 0 commit(s) barrado(s) pelo hook; onde mais errou: nenhum.
- **Aprendizado levado ao kit:** verificar-e-entregar: teste escrito junto com o código se prova por mutação; depurar-falha, proteger-sistema: nada novo; padrao-design-sistemas: não tocou tela.
- **Ficou para a próxima:** corrigir, apagar e exportar (S03).

### 2026-12-24 — S03

- **Feito:** corrigir, apagar, exportar CSV e LEIA.md.
- **Verificado:** C1 a C10; testes da sprint vistos falhar (8) antes do código; 34 verdes; tipos limpos.
- **Defeitos achados no ataque:** nenhum. Suspeita descartada: a vírgula de `12,50` no PowerShell chega certa, por node e por npm.
- **Métrica:** 1 checagens nesta sessão, 0 com erro, 0 commit(s) barrado(s) pelo hook; onde mais errou: nenhum.
- **Aprendizado levado ao kit:** proteger-sistema: fórmula em CSV exportado (controle que o kit não citava); depurar-falha: nada novo; padrao-design-sistemas: não tocou tela.
- **Ficou para a próxima:** nada pedido.
