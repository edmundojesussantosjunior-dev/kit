# IMPROVEMENT_LEDGER

> Escrito **apenas pela coordenadora**. Subagentes devolvem relatórios; a coordenadora transcreve.
> Só se acrescenta: nunca apague nem resuma execuções ou findings anteriores.
> Exceção: o bloco **Resumo** abaixo é um índice e é reescrito a cada checkpoint, para que a retomada não precise ler o arquivo inteiro.

## Resumo (reescrito a cada checkpoint)

- **Atualizado em:** 2026-12-25 03:25
- **Execução ativa:** RUN-20261224-estoque
- **Fase / iteração:** encerrada; iteração 1
- **Próximo ID de finding livre:** IMP-042

| Status | Findings |
|---|---|
| IDENTIFIED | — |
| APPROVED | — |
| IN_PROGRESS | — |
| REVIEW_PENDING | — |
| REOPENED | — |
| VERIFIED | IMP-001, IMP-002, IMP-003, IMP-004, IMP-005, IMP-006, IMP-007, IMP-008, IMP-009, IMP-011, IMP-013, IMP-014, IMP-015, IMP-016, IMP-017, IMP-018, IMP-019, IMP-020, IMP-021, IMP-022, IMP-023, IMP-024, IMP-025, IMP-026, IMP-027, IMP-028, IMP-029, IMP-030, IMP-031, IMP-032, IMP-033, IMP-036, IMP-037, IMP-038, IMP-039, IMP-040 |
| DEFERRED | — |
| REJECTED | IMP-010, IMP-012, IMP-034, IMP-035, IMP-041 |

| Execução | Estado | Início | Fim |
|---|---|---|---|
| RUN-20261224-estoque | CONCLUÍDA | 2026-12-24 | 2026-12-25 03:25 |

---

<!-- ===================== MODELO DE EXECUÇÃO: copie a partir daqui ===================== -->

## RUN-20261224-estoque

- **Estado:** CONCLUÍDA
- **Início:** 2026-12-24 20:05 · **Fim:** 2026-12-25 02:09
- **Sessões que trabalharam nesta execução:** S01, S02, S03, S04, S05
- **Tarefa-alvo:** Na pasta 2 crie um sistema mais robusto com backend em SQLite, em TypeScript. Precisa ter protocolos para backend, banco, api, front e segurança. Ciclo: passa pelo kit, desenvolve e corrige, auto aprende e vai pra próxima Sprint.
- **Objetivo e definição de pronto:** ver `PLAN.md` §1
- **Critérios gerais de aceitação:** ver `PLAN.md` §2 (C1…Cn). Critérios específicos desta execução:
  - nenhum além dos protocolos em `protocolos/`
- **Orçamento:** 3 iterações após a entrega inicial 
- **Iteração atual:** 0 (entrega inicial)

### Mecanismos de delegação verificados

<!-- Preencha com o que existe DE FATO nesta sessão. Refaça a verificação a cada sessão nova. -->

| Sessão | Ferramenta | Tipos de agente | Isolamento (worktree)? | Observações |
|---|---|---|---|---|
| S01 | Agent | general-purpose (executores, revisores), Explore (só leitura) | não usado: um executor por arquivo | teste oculto e fotos ficam fora do projeto; modelo padrão do harness |
| S02 | Agent | general-purpose (executores, revisores), Explore (só leitura) | não usado: um executor por arquivo | teste oculto e fotos ficam fora do projeto; modelo padrão do harness |
| S03 | Agent | general-purpose (executores, revisores), Explore (só leitura) | não usado: um executor por arquivo | teste oculto e fotos ficam fora do projeto; modelo padrão do harness |
| S04 | Agent | general-purpose (executores, revisores), Explore (só leitura) | não usado: um executor por arquivo | teste oculto e fotos ficam fora do projeto; modelo padrão do harness |
| S05 | Agent | general-purpose (executores, revisores), Explore (só leitura) | não usado: um executor por arquivo | teste oculto e fotos ficam fora do projeto; modelo padrão do harness |

### Premissas desta execução

| ID | Premissa | Motivo | Data |
|---|---|---|---|
| — | — | — | — |

### Atribuições (Fase A e frentes)

| Frente | Escopo / arquivos | Tipo de agente | ID da instância | Sessão | Isolamento | Estado | Data |
|---|---|---|---|---|---|---|---|
| F1 | src/banco/conexao.ts, src/banco/migracoes.ts, testes/banco.test.ts | general-purpose | a451b6b5e57506cad | S01 | — | ENTREGUE | 2026-12-24 20:08; timebox 15 min; 20:17, 18 testes |
| F2 | src/regras/produtos.ts, src/regras/movimentos.ts, testes/estoque.test.ts | general-purpose | a65284752f0e1c925 | S01 | — | ENTREGUE | 2026-12-24 20:12; timebox 15 min; 20:18, 18 testes; 8 mutações pegas |
| F3 | src/regras/usuarios.ts, testes/usuarios.test.ts | general-purpose | add84bcae79861610 | S01 | — | ENTREGUE | 2026-12-24 20:12; timebox 15 min; 20:18, 20 testes; 7 mutações pegas |
| F9 | correção de IMP-001 e IMP-002: src/banco/, src/regras/produtos.ts, testes/banco.test.ts, testes/estoque.test.ts | general-purpose | af817fae4d81148e4 | S01 | — | ENTREGUE | 2026-12-24 20:18; timebox 15 min; 20:23 |
| F10 | correção de IMP-003 e IMP-004: src/regras/usuarios.ts, testes/usuarios.test.ts | general-purpose | a726c1e3aa17cf020 | S01 | — | ENTREGUE | 2026-12-24 20:19; timebox 15 min; 20:22, 5 testes vistos falhar antes |
| R1 | revisão independente da sprint 1 (somente leitura) | general-purpose | a782941d232fe88e5 | S01 | — | CONCLUÍDA | 2026-12-24 20:24; timebox 15 min; 20:30; 2 FAIL, 5 findings, 18 mutações |
| F11 | correção de IMP-001, IMP-005 a IMP-008: src/regras/, testes/ | general-purpose | aee92a58d0807646b | S01 | — | ENTREGUE | 2026-12-24 20:32; timebox 15 min; 20:44; 3 testes vistos falhar antes |
| R1b | confirmação das correções da sprint 1 (somente leitura) | general-purpose | a9c03ad9d30156ac6 | S01 | — | CONCLUÍDA | 2026-12-24 20:45; timebox 15 min; 20:51; 5 PASS, estabilidade 10 em 10 |
| F4 | src/api/http.ts, src/api/servidor.ts, src/api/rotas.ts, testes/api.test.ts | general-purpose | a360cdd13e788ee68 | S02 | — | ENTREGUE | 2026-12-24 20:51; timebox 15 min; 21:00, 15 testes; 27 mutações pegas |
| F5 | src/api/rotas.ts, src/principal.ts, testes/rotas.test.ts, teste de BD8 | general-purpose | a830893cd5fc8968b | S02 | — | ENTREGUE | 2026-12-24 21:01; timebox 15 min; 21:14, 10 testes; 22 trocas de papel pegas |
| F12 | correção de IMP-011: src/api/http.ts, testes/api.test.ts | general-purpose | aad3fb6035d81b39d | S02 | — | ENTREGUE | 2026-12-24 21:15; timebox 15 min; 21:25; 80 em 80 |
| R2 | revisão independente da sprint 2 (somente leitura) | general-purpose | ae5dbdd92c1157c8e | S02 | — | CONCLUÍDA | 2026-12-24 21:26; timebox 15 min; 21:35; 2 FAIL pelo mesmo ponto, 5 findings, 9 mutações |
| F13 | correção de IMP-013 a IMP-015: src/api/servidor.ts, src/principal.ts, testes/api.test.ts, testes/rotas.test.ts | general-purpose | a08c7d8268ece8db3 | S02 | — | ENTREGUE | 2026-12-24 21:36; timebox 15 min; 21:41; 2 testes vistos falhar antes |
| R2b | confirmação das correções da sprint 2 (somente leitura) | general-purpose | a9b25fc203f417dbc | S02 | — | CONCLUÍDA | 2026-12-24 21:43; timebox 15 min; 21:47; 3 PASS, estabilidade 20 em 20 |
| F6 | DESIGN.md, web/, script `tipos` de package.json | general-purpose | a044dd036f286b449 | S03 | — | ENTREGUE | 2026-12-24 21:47; timebox 15 min; 21:57; base conferida pela coordenadora no navegador: entrada, menu por papel, aviso de conta trocada |
| F7 | web/src/produtos.ts, web/src/movimentos.ts | general-purpose | aec6d00f0ce36abf9 | S03 | — | PARCIAL | 2026-12-24 21:59; timebox 15 min; 22:05; telas completas e conferidas, menos o último ajuste visual do histórico, que passa à F16 |
| F8 | web/src/usuarios.ts, web/src/senha.ts | general-purpose | ac7d3daf1512df479 | S03 | — | ENTREGUE | 2026-12-24 21:59; timebox 15 min; 22:05; 3 findings, um deles P1 |
| F14 | testes/tela.test.ts | general-purpose | a497385b722ebdb76 | S03 | — | ENTREGUE | 2026-12-24 21:59; timebox 15 min; 22:02; 13 testes novos, 38 de 38 mutações derrubadas |
| F15 | IMP-016 e IMP-017: src/tipos.ts, src/banco/migracoes.ts, src/regras/usuarios.ts, web/src/api.ts, web/src/usuarios.ts, testes/ | general-purpose | ac633ac4b77bd0001 | S03 | — | ENTREGUE | 2026-12-24 22:07; timebox 15 min; 22:14; 128 testes, 5 mutações derrubadas, corrida de dois processos com versão final certa |
| F16 | IMP-018 a IMP-021, histórico e teclado: web/estilo.css, DESIGN.md, web/src/ principal, base, senha, movimentos, produtos | general-purpose | aaa402ebb76015eeb | S03 | — | ENTREGUE | 2026-12-24 22:07; timebox 15 min; 22:13; IMP-019, 020 e 021 prontos; IMP-018 espera web/src/usuarios.ts, que está com a F15; 22:16; continuação com IMP-018, 022 e 023; 129 testes |
| R3 | revisão das telas no navegador (somente leitura) | general-purpose | af26e0969c1a3ad0d | S03 | — | CONCLUÍDA | 2026-12-24 22:17; timebox 15 min; 22:26; 8 correções PASS; FR8 FAIL em 2 pontos; 3 findings |
| F17 | IMP-024 a IMP-026: web/src/api.ts, web/src/base.ts, web/estilo.css, testes/tela.test.ts | general-purpose | aefd21e501489dcf5 | S03 | — | ENTREGUE | 2026-12-24 22:27; timebox 15 min; 22:34; 130 testes; teste das duas abas visto falhar antes |
| R3b | confirmação das correções das telas (somente leitura) | general-purpose | a9bb8cd5608d7b0c2 | S03 | — | CONCLUÍDA | 2026-12-24 22:34; timebox 15 min; 22:40; 3 PASS, nenhum finding; evento `close` atrasado não é problema |
| D1 | Discovery de dados e regras (somente leitura) | general-purpose | a16d909b4efac50bd | S04 | — | CONCLUÍDA | 2026-12-24 22:41; timebox 15 min; 22:46; 2 findings; queda, cópia, volta e volume sem defeito |
| D2 | Discovery de segurança (somente leitura) | general-purpose | af9f4ba6f9781ad7d | S04 | — | CONCLUÍDA | 2026-12-24 22:41; timebox 15 min; 22:47; 1 finding; papel, origem, caminho, limites e log sem brecha |
| D3 | Discovery de operação e testes (somente leitura) | general-purpose | a727c33e869fa8927 | S04 | — | CONCLUÍDA | 2026-12-24 22:41; timebox 15 min; 22:48; 3 findings; 12 de 12 proteções seguras por teste |
| F18 | IMP-027 e IMP-028: web/src/ numero, base, movimentos, produtos; src/regras/validar.ts; testes/ | general-purpose | ada18eb16182f8ee3 | S04 | — | VERIFICADA | 2026-12-24 22:48; timebox 15 min; 22:54; continua com o IMP-033; 22:56; IMP-033 pronto |
| F19 | IMP-029 a IMP-031: src/principal.ts, src/banco/conexao.ts, src/regras/usuarios.ts, package.json, LEIA.md, testes/operacao.test.ts | general-purpose | a90459e28c1b76978 | S04 | — | VERIFICADA | 2026-12-24 22:48; timebox 15 min; 22:56; 11 testes novos, 10 vistos falhar antes; 151 no total |
| F20 | IMP-032: src/api/http.ts, testes/carga.test.ts | general-purpose | adb5d9f16b50b7aa5 | S04 | — | VERIFICADA | 2026-12-24 22:49; timebox 15 min; 22:57; pico de 2.155 para 92 MB; rajada ainda atrasa as outras rotas |
| R4 | revisão final: critérios, operação, segurança e régua (somente leitura) | general-purpose | a93d2d7b7f1edab90 | S04 | — | CONCLUÍDA | 2026-12-24 22:59; timebox 15 min; APTA, com ressalva em BD10 (banco cortado); parou no limite de uso e foi retomada das 01:52 às 01:57 de 25/12 |
| R5 | revisão final: uso pela tela e integração (somente leitura) | general-purpose | afedbcb6b7056b2c4 | S04 | — | CONCLUÍDA | 2026-12-24 22:59; timebox 15 min; APTA na parte da tela; parou no limite de uso às 23:05 e foi retomada das 01:52 às 01:57 de 25/12 |
| F21 | IMP-039: `src/principal.ts`, `testes/operacao.test.ts` | general-purpose | a6194a69d7120fdfb | S04 | — | VERIFICADA | 2026-12-25 01:58; timebox 15 min; 02:00; dois testes vistos falhar; 153 no total; 02:06; IMP-040 pronto; 155 testes |
| R6 | revisão do IMP-039 (somente leitura) | general-purpose | a3b53fdf973d54512 | S04 | — | CONCLUÍDA | 2026-12-25 02:00; timebox 15 min; 02:02; PASS e um achado novo; 02:08; IMP-040 PASS |
| Q1 | IMP-036: `web/src/movimentos.ts` | Qoder CLI | qoder-q1-20261225 | S05 | — | ENTREGUE | 2026-12-25 03:16; timebox 15 min; aplicado sem mudar uma linha |
| Q2 | IMP-037: `web/src/principal.ts` | Qoder CLI | qoder-q2-20261225 | S05 | — | ENTREGUE | 2026-12-25 03:16; timebox 15 min; aplicado sem mudar uma linha |
| Q3 | IMP-038: `src/regras/produtos.ts` | Qoder CLI | qoder-q3-20261225 | S05 | — | ENTREGUE | 2026-12-25 03:16; timebox 15 min; aplicado sem mudar uma linha |
| Q4 | IMP-038: `src/regras/usuarios.ts` | Qoder CLI | qoder-q4-20261225 | S05 | — | ENTREGUE | 2026-12-25 03:16; timebox 15 min; aplicado sem mudar uma linha |
| R7 | revisão de IMP-036 a IMP-038 no navegador (somente leitura) | general-purpose | R7 | S05 | — | ENTREGUE | 2026-12-25 03:16; timebox 15 min; IMP-038 PASS; IMP-036 e IMP-037 FAIL |
| Q5 | IMP-036, segunda volta: `web/src/movimentos.ts` | Qoder CLI | qoder-q5-20261225 | S05 | — | ENTREGUE | 2026-12-25 03:22; timebox 15 min; aplicado sem mudar uma linha; 20 s |
| Q6 | IMP-037, segunda volta: `web/src/usuarios.ts` | Qoder CLI | qoder-q6-20261225 | S05 | — | ENTREGUE | 2026-12-25 03:22; timebox 15 min; aplicado sem mudar uma linha; 12 s |
| R8 | reteste de IMP-036 e IMP-037 (somente leitura) | general-purpose | R7 (abeca262905767473) | S05 | — | ENTREGUE | 2026-12-25 03:22; timebox 15 min; PASS nos dois |

### Log de iterações

| Iteração | Início | Discovery (instâncias) | Findings novos | Aprovados | Deferidos | Rejeitados | Fim |
|---|---|---|---|---|---|---|---|

### Perguntas ao usuário (uma por iteração)

| Data | Iteração | Itens | Pergunta | Resposta (citação) | Data da resposta |
|---|---|---|---|---|---|
| — | — | — | — | — | — |

### Findings

<!-- Um bloco por finding (modelo no fim deste arquivo). Ordem: por ID. -->

#### IMP-001 — Lista por nome põe letra acentuada no fim

- **Status:** VERIFIED
- **Priority:** P2
- **Execução / iteração:** RUN-20261224-estoque / 0
- **Origem:** relatório da F1
- **Autor:** F1 (a451b6b5e57506cad)
- **Executor:** general-purpose aee92a58d0807646b (S01)
- **Revisor:** R1b (a9c03ad9d30156ac6)
- **Local:** `src/banco/migracoes.ts` (produtos.nome) e `src/regras/produtos.ts` (ordenação)
- **Problema:** `NOCASE` só trata letra sem acento: a ordem sai "abraço, Zinco, Água"
- **Motivo / impacto:** em português, produto com inicial acentuada some para a última página
- **Resultado verificável esperado:** "Água" antes de "Zinco", ainda até 100 ms com 50 mil produtos
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] teste com nomes acentuados na ordem certa, visto falhar antes
  - [x] lista e estoque baixo até 100 ms com 50 mil produtos, sem ordenação em memória no plano
- **Evidência declarada pelo executor:** BD8 explica o SQL capturado; `+busca` derruba
- **Resultado da revisão:** PASS
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 20:17 | — → IDENTIFIED | coordenadora | registrado a partir de relatório da F1 |
| 2026-12-24 20:17 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-24 20:18 | APPROVED → IN_PROGRESS | coordenadora | delegado à F9 |
| 2026-12-24 20:23 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F9 entregou |
| 2026-12-24 20:31 | REVIEW_PENDING → REOPENED | coordenadora | R1: o teste de BD8 explica uma cópia do SQL; com `ORDER BY +busca` a última página vai a 172,8 ms e a suíte passa |
| 2026-12-24 20:32 | REOPENED → IN_PROGRESS | coordenadora | delegado à F11 |
| 2026-12-24 20:44 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F11 entregou |
| 2026-12-24 20:51 | REVIEW_PENDING → VERIFIED | coordenadora | R1b: PASS, com a mutação derrubando o teste |

#### IMP-002 — Primeira abertura simultânea falha com banco travado

- **Status:** VERIFIED
- **Priority:** P3
- **Execução / iteração:** RUN-20261224-estoque / 0
- **Origem:** relatório da F1
- **Autor:** F1 (a451b6b5e57506cad)
- **Executor:** general-purpose af817fae4d81148e4 (S01)
- **Revisor:** R1 (a782941d232fe88e5)
- **Local:** `src/banco/conexao.ts` (troca para WAL)
- **Problema:** vários processos criando o mesmo arquivo: a troca para WAL não espera o `busy_timeout` (1 de 80 na reprodução da coordenadora; 18 de 60 na da F1)
- **Motivo / impacto:** `iniciar` e `criar-admin` juntos na primeira vez podem dar erro
- **Resultado verificável esperado:** 0 falhas em 60 aberturas iniciais simultâneas
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] script com 15 rodadas de 4 processos: 0 falhas
  - [x] teste na suíte, visto falhar sem a correção
- **Evidência declarada pelo executor:** antes 31 de 60 falhas; depois 0 em 60 e 0 em 240
- **Resultado da revisão:** PASS — 0 falhas em 60; sem a correção, 18 em 60
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 20:17 | — → IDENTIFIED | coordenadora | registrado a partir de relatório da F1 |
| 2026-12-24 20:17 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-24 20:18 | APPROVED → IN_PROGRESS | coordenadora | delegado à F9 |
| 2026-12-24 20:23 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F9 entregou |
| 2026-12-24 20:31 | REVIEW_PENDING → VERIFIED | coordenadora | R1: PASS |

#### IMP-003 — Trocar a senha não limita tentativas da senha atual

- **Status:** VERIFIED
- **Priority:** P2
- **Execução / iteração:** RUN-20261224-estoque / 0
- **Origem:** relatório da F3 e leitura da coordenadora
- **Autor:** F3 (add84bcae79861610)
- **Executor:** general-purpose a726c1e3aa17cf020 (S01)
- **Revisor:** R1 (a782941d232fe88e5)
- **Local:** `src/regras/usuarios.ts`, `trocarSenha`
- **Problema:** a SG2 cobria só a entrada
- **Motivo / impacto:** sessão roubada vira senha descoberta, e cada tentativa ocupa o servidor com `scrypt`
- **Resultado verificável esperado:** SG2 como está em `protocolos/seguranca.md`
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] 40 trocas simultâneas com senha atual errada: no máximo 10 cálculos, o resto `muitas-tentativas` com `esperar`
  - [x] o limite não impede a pessoa de entrar, e a troca certa o limpa
- **Evidência declarada pelo executor:** 40 trocas: 10 cálculos, 30 `muitas-tentativas`; limite separado da entrada
- **Resultado da revisão:** PASS — 10 cálculos em 40 trocas; mutações pegas
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 20:19 | — → IDENTIFIED | coordenadora | registrado a partir de relatório da F3 e leitura da coordenadora |
| 2026-12-24 20:19 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-24 20:19 | APPROVED → IN_PROGRESS | coordenadora | delegado à F10 |
| 2026-12-24 20:23 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F10 entregou |
| 2026-12-24 20:31 | REVIEW_PENDING → VERIFIED | coordenadora | R1: PASS |

#### IMP-004 — Sessão vencida nunca é apagada; pessoas com acento no fim da lista

- **Status:** VERIFIED
- **Priority:** P3
- **Execução / iteração:** RUN-20261224-estoque / 0
- **Origem:** relatório da F3 e leitura da coordenadora
- **Autor:** coordenadora
- **Executor:** general-purpose a726c1e3aa17cf020 (S01)
- **Revisor:** R1 (a782941d232fe88e5)
- **Local:** `src/regras/usuarios.ts`, `entrar` e `listarUsuarios`
- **Problema:** linhas vencidas ficam para sempre; `NOCASE` não trata acento
- **Motivo / impacto:** tabela cresce sem fim; pessoa fora do lugar na lista
- **Resultado verificável esperado:** SG4 e "Listas" dos protocolos
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] entrar apaga as sessões vencidas de todos e nenhuma válida
  - [x] "Água, Zeca" nessa ordem em `listarUsuarios`
- **Evidência declarada pelo executor:** sessões vencidas saem ao entrar; Ágata, agora, Água, bob, Bob, Zeca
- **Resultado da revisão:** PASS — 3 mutações pegas
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 20:19 | — → IDENTIFIED | coordenadora | registrado a partir de relatório da F3 e leitura da coordenadora |
| 2026-12-24 20:19 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-24 20:19 | APPROVED → IN_PROGRESS | coordenadora | delegado à F10 |
| 2026-12-24 20:23 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F10 entregou |
| 2026-12-24 20:31 | REVIEW_PENDING → VERIFIED | coordenadora | R1: PASS |

#### IMP-005 — Troca de senha não confere se a sessão venceu durante o cálculo

- **Status:** VERIFIED
- **Priority:** P3
- **Execução / iteração:** RUN-20261224-estoque / 0
- **Origem:** relatório da F10
- **Autor:** F10 (a726c1e3aa17cf020)
- **Executor:** general-purpose aee92a58d0807646b (S01)
- **Revisor:** R1b (a9c03ad9d30156ac6)
- **Local:** `src/regras/usuarios.ts`, transação final de `trocarSenha`
- **Problema:** confere que a sessão existe, mas não que ainda vale
- **Motivo / impacto:** sessão vencida no meio do cálculo ainda troca a senha
- **Resultado verificável esperado:** sessão vencida recebe `sem-sessao`
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] teste com sessão vencida: `sem-sessao` e senha intacta
- **Evidência declarada pelo executor:** sessão vencida: `sem-sessao`
- **Resultado da revisão:** PASS
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 20:23 | — → IDENTIFIED | coordenadora | registrado a partir de relatório da F10 |
| 2026-12-24 20:23 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-24 20:32 | APPROVED → IN_PROGRESS | coordenadora | delegado à F11 |
| 2026-12-24 20:44 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F11 entregou |
| 2026-12-24 20:51 | REVIEW_PENDING → VERIFIED | coordenadora | R1b: PASS, com a mutação derrubando o teste |

#### IMP-006 — Repetir a chave falha com texto cortado no meio de um emoji

- **Status:** VERIFIED
- **Priority:** P3
- **Execução / iteração:** RUN-20261224-estoque / 0
- **Origem:** revisão R1
- **Autor:** R1 (a782941d232fe88e5)
- **Executor:** general-purpose aee92a58d0807646b (S01)
- **Revisor:** R1b (a9c03ad9d30156ac6)
- **Local:** `src/regras/validar.ts:17`
- **Problema:** `texto()` aceita surrogate solto; o banco guarda outro caractere e a comparação falha
- **Motivo / impacto:** reenvio depois de falha de rede vira `chave-repetida`
- **Resultado verificável esperado:** a segunda chamada devolve `repetido: true`
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] teste com o motivo "ok \ud83d" visto falhar antes
- **Evidência declarada pelo executor:** repetição devolve `repetido: true`
- **Resultado da revisão:** PASS
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 20:31 | — → IDENTIFIED | coordenadora | registrado a partir de revisão R1 |
| 2026-12-24 20:31 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-24 20:32 | APPROVED → IN_PROGRESS | coordenadora | delegado à F11 |
| 2026-12-24 20:44 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F11 entregou |
| 2026-12-24 20:51 | REVIEW_PENDING → VERIFIED | coordenadora | R1b: PASS, com a mutação derrubando o teste |

#### IMP-007 — Proteções que nenhum teste segura

- **Status:** VERIFIED
- **Priority:** P2
- **Execução / iteração:** RUN-20261224-estoque / 0
- **Origem:** revisão R1
- **Autor:** R1 (a782941d232fe88e5)
- **Executor:** general-purpose aee92a58d0807646b (S01)
- **Revisor:** R1b (a9c03ad9d30156ac6)
- **Local:** `src/banco/conexao.ts:54` (versão relida com a trava), `src/regras/usuarios.ts:165` (dono da sessão) e o teste de abertura simultânea
- **Problema:** o código está certo, mas tirar a linha não derruba teste; a abertura simultânea roda uma vez só e escapa em 1 de 6
- **Motivo / impacto:** a proteção pode sumir sem aviso
- **Resultado verificável esperado:** tirar cada linha derruba um teste
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] as três mutações derrubam teste, sempre
- **Evidência declarada pelo executor:** cada linha tirada derruba teste 40 em 40
- **Resultado da revisão:** PASS
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 20:31 | — → IDENTIFIED | coordenadora | registrado a partir de revisão R1 |
| 2026-12-24 20:31 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-24 20:32 | APPROVED → IN_PROGRESS | coordenadora | delegado à F11 |
| 2026-12-24 20:44 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F11 entregou |
| 2026-12-24 20:51 | REVIEW_PENDING → VERIFIED | coordenadora | R1b: PASS, com a mutação derrubando o teste |

#### IMP-008 — Estorno em produto arquivado responde outro código

- **Status:** VERIFIED
- **Priority:** P3
- **Execução / iteração:** RUN-20261224-estoque / 0
- **Origem:** revisão R1
- **Autor:** R1 (a782941d232fe88e5)
- **Executor:** general-purpose aee92a58d0807646b (S01)
- **Revisor:** R1b (a9c03ad9d30156ac6)
- **Local:** `src/regras/movimentos.ts:47`
- **Problema:** confere dono e situação antes do produto
- **Motivo / impacto:** código e mensagem diferentes do protocolo
- **Resultado verificável esperado:** `nao-encontrado` nos três casos
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] teste dos três casos visto falhar antes
- **Evidência declarada pelo executor:** os três casos dão `nao-encontrado`
- **Resultado da revisão:** PASS
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 20:31 | — → IDENTIFIED | coordenadora | registrado a partir de revisão R1 |
| 2026-12-24 20:31 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-24 20:32 | APPROVED → IN_PROGRESS | coordenadora | delegado à F11 |
| 2026-12-24 20:44 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F11 entregou |
| 2026-12-24 20:51 | REVIEW_PENDING → VERIFIED | coordenadora | R1b: PASS, com a mutação derrubando o teste |

#### IMP-009 — Teste de BD8 explica consulta de tentativas que o sistema não executa

- **Status:** VERIFIED
- **Priority:** P3
- **Execução / iteração:** RUN-20261224-estoque / 0
- **Origem:** relatório da F11
- **Autor:** F11 (aee92a58d0807646b)
- **Executor:** general-purpose a830893cd5fc8968b (S02)
- **Revisor:** R2 (ae5dbdd92c1157c8e)
- **Local:** `testes/banco.test.ts`, BD8
- **Problema:** SQL copiado, como no IMP-001
- **Motivo / impacto:** lentidão no limite de tentativas passaria sem aviso
- **Resultado verificável esperado:** o teste explica o SQL capturado de `entrar`
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] tirar o índice de tentativas numa cópia derruba o teste
- **Evidência declarada pelo executor:** sem o índice, o BD8 falha
- **Resultado da revisão:** PASS
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 20:44 | — → IDENTIFIED | coordenadora | registrado a partir de relatório da F11 |
| 2026-12-24 20:44 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-24 21:01 | APPROVED → IN_PROGRESS | coordenadora | delegado à F5 |
| 2026-12-24 21:15 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F5 entregou |
| 2026-12-24 21:36 | REVIEW_PENDING → VERIFIED | coordenadora | R2: PASS |

#### IMP-010 — Pedido HTTP malformado recebe a resposta do Node, sem o nosso formato

- **Status:** REJECTED
- **Priority:** P3
- **Execução / iteração:** RUN-20261224-estoque / 0
- **Origem:** relatório da F4
- **Autor:** F4 (a360cdd13e788ee68)
- **Executor:** —
- **Revisor:** —
- **Local:** `src/api/servidor.ts`
- **Problema:** 400 e 431 automáticos sem os cabeçalhos do SG8
- **Motivo / impacto:** baixo: resposta sem conteúdo
- **Resultado verificável esperado:** exceção escrita em `protocolos/seguranca.md`, SG8
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [ ] exceção registrada
- **Evidência declarada pelo executor:** —
- **Resultado da revisão:** —
- **Justificativa (REJECTED/DEFERRED):** resposta sem conteúdo nem dado; tratar exigiria código próprio para um caso que navegador não produz. Exceção escrita no SG8

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 21:01 | — → IDENTIFIED | coordenadora | registrado a partir de relatório da F4 |
| 2026-12-24 21:01 | IDENTIFIED → REJECTED | coordenadora | triagem |

#### IMP-011 — Recusa 413 às vezes derruba a conexão antes da resposta

- **Status:** VERIFIED
- **Priority:** P2
- **Execução / iteração:** RUN-20261224-estoque / 0
- **Origem:** relatório da F5
- **Autor:** F5 (a830893cd5fc8968b)
- **Executor:** general-purpose aad3fb6035d81b39d (S02)
- **Revisor:** R2 (ae5dbdd92c1157c8e)
- **Local:** `src/api/http.ts`, `lerBytes`
- **Problema:** responde com o envio em curso; 13 `ECONNRESET` em 80
- **Motivo / impacto:** a pessoa perde a mensagem e a suíte oscila
- **Resultado verificável esperado:** 413 só no fim do envio
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] AP3 passa 80 em 80, e a versão antiga falha
  - [x] memória guardada não passa do limite
  - [x] 5 suítes seguidas verdes
- **Evidência declarada pelo executor:** antiga 10 falhas em 80, nova 0 em 80; 5 suítes verdes
- **Resultado da revisão:** PASS — 80 em 80, em sequência e em paralelo; 408 aos 300 s
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 21:15 | — → IDENTIFIED | coordenadora | registrado a partir de relatório da F5 |
| 2026-12-24 21:15 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-24 21:15 | APPROVED → IN_PROGRESS | coordenadora | delegado à F12 |
| 2026-12-24 21:26 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F12 entregou |
| 2026-12-24 21:36 | REVIEW_PENDING → VERIFIED | coordenadora | R2: PASS; o prazo sem teste virou IMP-015 |

#### IMP-012 — Recusa antes de ler o corpo perde a resposta com envio enorme

- **Status:** REJECTED
- **Priority:** P3
- **Execução / iteração:** RUN-20261224-estoque / 0
- **Origem:** relatório da F12
- **Autor:** F12 (aad3fb6035d81b39d)
- **Executor:** —
- **Revisor:** —
- **Local:** `src/api/servidor.ts` e `lerCorpo`
- **Problema:** 401, 404 e 415 com corpo de 3 MB fecham a conexão; com 64 KB, nenhuma falha
- **Motivo / impacto:** só cliente que não é a tela
- **Resultado verificável esperado:** limite escrito em `protocolos/api.md`, AP3
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [ ] limite registrado
- **Evidência declarada pelo executor:** —
- **Resultado da revisão:** —
- **Justificativa (REJECTED/DEFERRED):** a tela nunca envia corpo desse tamanho, e ler o envio de quem não tem acesso gastaria o servidor à toa. Limite escrito no AP3

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 21:26 | — → IDENTIFIED | coordenadora | registrado a partir de relatório da F12 |
| 2026-12-24 21:26 | IDENTIFIED → REJECTED | coordenadora | triagem |

#### IMP-013 — Pedido com `Expect` desconhecido é respondido pelo Node

- **Status:** VERIFIED
- **Priority:** P3
- **Execução / iteração:** RUN-20261224-estoque / 0
- **Origem:** revisão R2
- **Autor:** R2 (ae5dbdd92c1157c8e)
- **Executor:** general-purpose a08c7d8268ece8db3 (S02)
- **Revisor:** R2b (a9b25fc203f417dbc)
- **Local:** `src/api/servidor.ts`
- **Problema:** 417 sem cabeçalhos do SG8 nem formato do AP2
- **Motivo / impacto:** contraria "toda resposta do sistema"
- **Resultado verificável esperado:** resposta passa pelo nosso tratamento
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] `Expect: xpto` traz os cabeçalhos e o formato; teste visto falhar antes
- **Evidência declarada pelo executor:** 417 virou 401 no nosso formato
- **Resultado da revisão:** PASS
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 21:36 | — → IDENTIFIED | coordenadora | registrado a partir de revisão R2 |
| 2026-12-24 21:36 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-24 21:36 | APPROVED → IN_PROGRESS | coordenadora | delegado à F13 |
| 2026-12-24 21:42 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F13 entregou |
| 2026-12-24 21:47 | REVIEW_PENDING → VERIFIED | coordenadora | R2b: PASS |

#### IMP-014 — Criação de admin recusada deixa um banco vazio

- **Status:** VERIFIED
- **Priority:** P3
- **Execução / iteração:** RUN-20261224-estoque / 0
- **Origem:** revisão R2
- **Autor:** R2 (ae5dbdd92c1157c8e)
- **Executor:** general-purpose a08c7d8268ece8db3 (S02)
- **Revisor:** R2b (a9b25fc203f417dbc)
- **Local:** `src/principal.ts`
- **Problema:** nome inválido cria `estoque.db`, e depois `copia` copia o vazio como certo
- **Motivo / impacto:** cópia de segurança vazia com cara de boa
- **Resultado verificável esperado:** pasta limpa continua limpa
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] nome inválido em pasta limpa não deixa arquivo; banco que já existia fica intacto
- **Evidência declarada pelo executor:** pasta limpa continua limpa; dados conferidos antes de abrir o banco
- **Resultado da revisão:** PASS
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 21:36 | — → IDENTIFIED | coordenadora | registrado a partir de revisão R2 |
| 2026-12-24 21:36 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-24 21:36 | APPROVED → IN_PROGRESS | coordenadora | delegado à F13 |
| 2026-12-24 21:42 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F13 entregou |
| 2026-12-24 21:47 | REVIEW_PENDING → VERIFIED | coordenadora | R2b: PASS |

#### IMP-015 — Três proteções da API sem teste

- **Status:** VERIFIED
- **Priority:** P2
- **Execução / iteração:** RUN-20261224-estoque / 0
- **Origem:** revisão R2
- **Autor:** R2 (ae5dbdd92c1157c8e)
- **Executor:** general-purpose a08c7d8268ece8db3 (S02)
- **Revisor:** R2b (a9b25fc203f417dbc)
- **Local:** `src/api/http.ts` (descarte do excesso), `src/api/servidor.ts` (origem em PUT e DELETE; prazo do envio)
- **Problema:** o código está certo, mas tirar cada uma não derruba teste
- **Motivo / impacto:** sem o descarte, um envio de 300 MB sem sessão ocupa 300 MB
- **Resultado verificável esperado:** tirar cada uma derruba um teste
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] as três mutações derrubam teste, sempre
- **Evidência declarada pelo executor:** as três mutações derrubam teste
- **Resultado da revisão:** PASS
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 21:36 | — → IDENTIFIED | coordenadora | registrado a partir de revisão R2 |
| 2026-12-24 21:36 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-24 21:36 | APPROVED → IN_PROGRESS | coordenadora | delegado à F13 |
| 2026-12-24 21:42 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F13 entregou |
| 2026-12-24 21:47 | REVIEW_PENDING → VERIFIED | coordenadora | R2b: PASS |

#### IMP-016 — Com o armazenamento do navegador cheio, a tela recusa todo envio

- **Status:** VERIFIED
- **Priority:** P2
- **Execução / iteração:** RUN-20261224-estoque / 0
- **Origem:** frente F14
- **Autor:** F14 (a497385b722ebdb76)
- **Executor:** general-purpose ac633ac4b77bd0001 (F15, S03)
- **Revisor:** R3 (af26e0969c1a3ad0d)
- **Local:** `web/src/api.ts` (`assumirConta`, `contaMudouEmOutraAba`)
- **Problema:** se `setItem` falha e `getItem` funciona, a marca lida nunca bate com a conta
- **Motivo / impacto:** a pessoa entra e não grava nem sai, com a mensagem falsa de que a conta mudou
- **Resultado verificável esperado:** sem marca gravada, a comparação não vale
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] com `setItem` lançando e `getItem` devolvendo `null` ou marca antiga, os envios chegam ao `fetch`; teste visto falhar antes
  - [x] a troca real de conta em outra aba continua barrada
- **Evidência declarada pelo executor:** com `setItem` lançando, todas as funções enviam; troca real continua barrada
- **Resultado da revisão:** PASS
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 22:03 | — → IDENTIFIED | coordenadora | registrado a partir de frente F14 |
| 2026-12-24 22:03 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-24 22:06 | APPROVED → IN_PROGRESS | coordenadora | delegada à F15 |
| 2026-12-24 22:14 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F15 entregou |
| 2026-12-24 22:27 | REVIEW_PENDING → VERIFIED | coordenadora | R3: PASS |

#### IMP-017 — Acesso inativado volta sozinho ao salvar uma tela aberta antes

- **Status:** VERIFIED
- **Priority:** P1
- **Execução / iteração:** RUN-20261224-estoque / 0
- **Origem:** frente F8
- **Autor:** F8 (ac7d3daf1512df479)
- **Executor:** general-purpose ac633ac4b77bd0001 (F15, S03)
- **Revisor:** R3 (af26e0969c1a3ad0d)
- **Local:** `src/regras/usuarios.ts` (`mudarUsuario`), `PUT /api/usuarios/:id`
- **Problema:** grava nome, papel e ativo juntos, sem conferir versão; defeito do contrato escrito pela coordenadora
- **Motivo / impacto:** um acesso cortado, ou um papel tirado, volta sem ninguém perceber
- **Resultado verificável esperado:** salvar a partir de dados antigos é recusado com `versao-antiga`, como em produto
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] editar com versão antiga dá 409 `versao-antiga` e não muda nada; teste visto falhar antes
  - [x] banco na versão 1 com dados migra para a 2 sem perder nada
  - [x] na tela: janela aberta, outra pessoa inativa, salvar mostra o aviso e o digitado fica
- **Evidência declarada pelo executor:** 409 `versao-antiga` nas regras e na API; dois PUT juntos dão 200 e 409; banco na versão 1 migra inteiro; roteiro na tela
- **Resultado da revisão:** PASS
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 22:06 | — → IDENTIFIED | coordenadora | registrado a partir de frente F8 |
| 2026-12-24 22:06 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-24 22:06 | APPROVED → IN_PROGRESS | coordenadora | delegada à F15 |
| 2026-12-24 22:14 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F15 entregou |
| 2026-12-24 22:27 | REVIEW_PENDING → VERIFIED | coordenadora | R3: PASS |

#### IMP-018 — Quem muda o próprio nome continua vendo o antigo no menu

- **Status:** VERIFIED
- **Priority:** P3
- **Execução / iteração:** RUN-20261224-estoque / 0
- **Origem:** frente F8
- **Autor:** F8 (ac7d3daf1512df479)
- **Executor:** general-purpose aaa402ebb76015eeb (F16, S03)
- **Revisor:** R3 (af26e0969c1a3ad0d)
- **Local:** `web/src/principal.ts` (`conferirSessao`)
- **Problema:** só compara id e papel
- **Motivo / impacto:** parece que não salvou
- **Resultado verificável esperado:** o menu mostra o nome novo sem recarregar
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] mudar o próprio nome atualiza o menu na hora, sem redesenhar a tela
- **Evidência declarada pelo executor:** menu muda em menos de 1 s, sem redesenhar a tela
- **Resultado da revisão:** PASS
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 22:06 | — → IDENTIFIED | coordenadora | registrado a partir de frente F8 |
| 2026-12-24 22:06 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-24 22:06 | APPROVED → IN_PROGRESS | coordenadora | delegada à F16 |
| 2026-12-24 22:17 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F16 entregou |
| 2026-12-24 22:27 | REVIEW_PENDING → VERIFIED | coordenadora | R3: PASS |

#### IMP-019 — Formulário fora de janela ocupa a largura inteira

- **Status:** VERIFIED
- **Priority:** P3
- **Execução / iteração:** RUN-20261224-estoque / 0
- **Origem:** frente F8
- **Autor:** F8 (ac7d3daf1512df479)
- **Executor:** general-purpose aaa402ebb76015eeb (F16, S03)
- **Revisor:** R3 (af26e0969c1a3ad0d)
- **Local:** `web/estilo.css`, `web/src/senha.ts`
- **Problema:** campos de 844 px em 1280
- **Motivo / impacto:** aparência ruim, sem perda de função
- **Resultado verificável esperado:** largura próxima à das janelas
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] tela de senha com campos de até 440 px em 1280 e largura toda em 375
- **Evidência declarada pelo executor:** 440 px em 1280 e 1024; 343 em 375
- **Resultado da revisão:** PASS
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 22:06 | — → IDENTIFIED | coordenadora | registrado a partir de frente F8 |
| 2026-12-24 22:06 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-24 22:06 | APPROVED → IN_PROGRESS | coordenadora | delegada à F16 |
| 2026-12-24 22:14 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F16 entregou |
| 2026-12-24 22:27 | REVIEW_PENDING → VERIFIED | coordenadora | R3: PASS |

#### IMP-020 — Palavras curtas partidas ao meio nas tabelas

- **Status:** VERIFIED
- **Priority:** P3
- **Execução / iteração:** RUN-20261224-estoque / 0
- **Origem:** frente F7
- **Autor:** F7 (aec6d00f0ce36abf9)
- **Executor:** general-purpose aaa402ebb76015eeb (F16, S03)
- **Revisor:** R3 (af26e0969c1a3ad0d)
- **Local:** `web/estilo.css` (`.tabela td`)
- **Problema:** `overflow-wrap: anywhere` deixa a coluna encolher até partir "Operador"
- **Motivo / impacto:** entre 768 e 1024 px a tabela fica difícil de ler
- **Resultado verificável esperado:** palavra curta inteira, nome comprido quebrando, sem rolagem lateral
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] em 375, 768, 1024 e 1280 px, nas três tabelas, nenhuma palavra curta partida e rolagem lateral 0
- **Evidência declarada pelo executor:** nenhuma palavra de até 12 letras partida e rolagem 0 em quatro larguras, medido por retângulo
- **Resultado da revisão:** PASS
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 22:06 | — → IDENTIFIED | coordenadora | registrado a partir de frente F7 |
| 2026-12-24 22:06 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-24 22:06 | APPROVED → IN_PROGRESS | coordenadora | delegada à F16 |
| 2026-12-24 22:14 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F16 entregou |
| 2026-12-24 22:27 | REVIEW_PENDING → VERIFIED | coordenadora | R3: PASS |

#### IMP-021 — Tabela não esmaece ao buscar de novo quando segue o exemplo do DESIGN.md

- **Status:** VERIFIED
- **Priority:** P4
- **Execução / iteração:** RUN-20261224-estoque / 0
- **Origem:** frente F7
- **Autor:** F7 (aec6d00f0ce36abf9)
- **Executor:** general-purpose aaa402ebb76015eeb (F16, S03)
- **Revisor:** R3 (af26e0969c1a3ad0d)
- **Local:** `DESIGN.md`, `web/estilo.css`
- **Problema:** a regra só vale para filha direta; o exemplo usa um `div`
- **Motivo / impacto:** sem sinal de que a lista está sendo atualizada
- **Resultado verificável esperado:** o exemplo e a regra combinam
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] com a busca atrasada, a tabela esmaece nas três listas
- **Evidência declarada pelo executor:** opacidade 1 → 0,6 → 1 nas três listas
- **Resultado da revisão:** PASS
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 22:06 | — → IDENTIFIED | coordenadora | registrado a partir de frente F7 |
| 2026-12-24 22:06 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-24 22:06 | APPROVED → IN_PROGRESS | coordenadora | delegada à F16 |
| 2026-12-24 22:14 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F16 entregou |
| 2026-12-24 22:27 | REVIEW_PENDING → VERIFIED | coordenadora | R3: PASS |

#### IMP-022 — Aviso de versão antiga repetido em duas telas

- **Status:** VERIFIED
- **Priority:** P4
- **Execução / iteração:** RUN-20261224-estoque / 0
- **Origem:** frente F15
- **Autor:** F15 (ac633ac4b77bd0001)
- **Executor:** general-purpose aaa402ebb76015eeb (S03)
- **Revisor:** R3 (af26e0969c1a3ad0d)
- **Local:** `web/src/produtos.ts`, `web/src/usuarios.ts`
- **Problema:** mesma estrutura de 25 linhas nas duas
- **Motivo / impacto:** mudar uma e esquecer a outra
- **Resultado verificável esperado:** parte comum em `base.ts`
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] as duas telas se comportam como antes
- **Evidência declarada pelo executor:** mesmo roteiro nas duas telas, com o mesmo resultado
- **Resultado da revisão:** PASS; foco no IMP-024
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 22:14 | — → IDENTIFIED | coordenadora | registrado a partir de frente F15 |
| 2026-12-24 22:14 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-24 22:14 | APPROVED → IN_PROGRESS | coordenadora | delegada à F16 (continuação) |
| 2026-12-24 22:17 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F16 entregou |
| 2026-12-24 22:27 | REVIEW_PENDING → VERIFIED | coordenadora | R3: PASS; foco no IMP-024 |

#### IMP-023 — Marca de conta antiga fica quando a gravação falha

- **Status:** VERIFIED
- **Priority:** P3
- **Execução / iteração:** RUN-20261224-estoque / 0
- **Origem:** frente F15
- **Autor:** F15 (ac633ac4b77bd0001)
- **Executor:** general-purpose aaa402ebb76015eeb (S03)
- **Revisor:** R3 (af26e0969c1a3ad0d)
- **Local:** `web/src/api.ts` (`assumirConta`)
- **Problema:** outra aba, na conta anterior, vê a marca igual à sua
- **Motivo / impacto:** com o armazenamento cheio, ela envia com o cookie de outra pessoa
- **Resultado verificável esperado:** gravação que falha apaga a marca
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] com `setItem` lançando, a marca antiga some; teste visto falhar antes
- **Evidência declarada pelo executor:** teste visto falhar antes (`2` em vez de `null`)
- **Resultado da revisão:** PASS; o laço que a correção criou virou IMP-025
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 22:14 | — → IDENTIFIED | coordenadora | registrado a partir de frente F15 |
| 2026-12-24 22:14 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-24 22:14 | APPROVED → IN_PROGRESS | coordenadora | delegada à F16 (continuação) |
| 2026-12-24 22:17 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F16 entregou |
| 2026-12-24 22:27 | REVIEW_PENDING → VERIFIED | coordenadora | R3: PASS; o laço que a correção criou virou IMP-025 |

#### IMP-024 — Depois de Recarregar e Salvar, o foco vai para o título

- **Status:** VERIFIED
- **Priority:** P3
- **Execução / iteração:** RUN-20261224-estoque / 0
- **Origem:** frente F16
- **Autor:** F16 (aaa402ebb76015eeb)
- **Executor:** general-purpose aefd21e501489dcf5 (F17, S03)
- **Revisor:** R3b (a9bb8cd5608d7b0c2)
- **Local:** `web/src/base.ts` (`abrirJanela`)
- **Problema:** a lista é redesenhada com a segunda janela aberta, e o botão guardado deixa de existir
- **Motivo / impacto:** quem usa teclado perde o lugar na lista (FR8)
- **Resultado verificável esperado:** o foco volta ao botão Editar da linha
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] em produtos e usuários, depois de Recarregar e Salvar, o foco está no botão de id `editar-N`
- **Evidência declarada pelo executor:** foco em `editar-N` com Esc, Cancelar e Salvar nas duas telas
- **Resultado da revisão:** PASS
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 22:17 | — → IDENTIFIED | coordenadora | registrado a partir de frente F16 |
| 2026-12-24 22:17 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-24 22:27 | APPROVED → IN_PROGRESS | coordenadora | delegada à F17 |
| 2026-12-24 22:34 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F17 entregou |
| 2026-12-24 22:41 | REVIEW_PENDING → VERIFIED | coordenadora | R3b: PASS |

#### IMP-025 — Duas abas entram em laço quando só uma não consegue gravar a marca

- **Status:** VERIFIED
- **Priority:** P3
- **Execução / iteração:** RUN-20261224-estoque / 0
- **Origem:** revisão R3
- **Autor:** R3 (af26e0969c1a3ad0d)
- **Executor:** general-purpose aefd21e501489dcf5 (F17, S03)
- **Revisor:** R3b (a9bb8cd5608d7b0c2)
- **Local:** `web/src/api.ts` (`assumirConta`)
- **Problema:** uma grava a marca, a outra apaga, e cada evento dispara nova conferência; criado pela correção do IMP-023
- **Motivo / impacto:** 638 pedidos em 3 s, e a aba saudável recusa envios sem a conta ter mudado
- **Resultado verificável esperado:** na mesma conta, nada é apagado nem regravado
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] teste com duas abas simuladas, uma com `setItem` lançando: número de gravações e conferências limitado, envio da saudável aceito; visto falhar antes
  - [x] a marca de outra conta continua sendo apagada (IMP-023)
- **Evidência declarada pelo executor:** teste com duas abas: avisos param e o envio da saudável é aceito
- **Resultado da revisão:** PASS
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 22:27 | — → IDENTIFIED | coordenadora | registrado a partir de revisão R3 |
| 2026-12-24 22:27 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-24 22:27 | APPROVED → IN_PROGRESS | coordenadora | delegada à F17 |
| 2026-12-24 22:34 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F17 entregou |
| 2026-12-24 22:41 | REVIEW_PENDING → VERIFIED | coordenadora | R3b: PASS |

#### IMP-026 — Anel de foco cortado no menu do computador

- **Status:** VERIFIED
- **Priority:** P3
- **Execução / iteração:** RUN-20261224-estoque / 0
- **Origem:** revisão R3
- **Autor:** R3 (af26e0969c1a3ad0d)
- **Executor:** general-purpose aefd21e501489dcf5 (F17, S03)
- **Revisor:** R3b (a9bb8cd5608d7b0c2)
- **Local:** `web/estilo.css` (`.menu`)
- **Problema:** `overflow-y: auto` sem folga corta o anel de 4 px em Sair, à esquerda e embaixo
- **Motivo / impacto:** foco visível só em parte
- **Resultado verificável esperado:** os quatro lados aparecem
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] em 1280, claro e escuro, nenhum item do menu com anel cortado; visto em captura
- **Evidência declarada pelo executor:** anel inteiro em 1280, claro e escuro
- **Resultado da revisão:** PASS
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 22:27 | — → IDENTIFIED | coordenadora | registrado a partir de revisão R3 |
| 2026-12-24 22:27 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-24 22:27 | APPROVED → IN_PROGRESS | coordenadora | delegada à F17 |
| 2026-12-24 22:34 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F17 entregou |
| 2026-12-24 22:41 | REVIEW_PENDING → VERIFIED | coordenadora | R3b: PASS |

#### IMP-027 — Quantidade "1.000" é gravada como 1, sem aviso

- **Status:** VERIFIED
- **Priority:** P1
- **Execução / iteração:** RUN-20261224-estoque / 1
- **Origem:** Discovery D1
- **Autor:** D1 (a16d909b4efac50bd)
- **Executor:** general-purpose ada18eb16182f8ee3 (F18, S04)
- **Revisor:** general-purpose afedbcb6b7056b2c4 (S04)
- **Local:** `web/src/movimentos.ts`, `web/src/produtos.ts`, campo comum em `web/src/base.ts`
- **Problema:** `type="number"` com `Number()`: em português "1.000" é mil, e o navegador entrega 1
- **Motivo / impacto:** saldo, histórico e estoque mínimo errados numa ação comum; a própria tela mostra os números com ponto
- **Resultado verificável esperado:** o que a pessoa vê é o que grava, ou é recusado junto do campo
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] `1.000` grava 1000 em quantidade e mínimo (criar e editar); `1.500`, `12.000`, `1.000.000` idem
  - [x] `1,5`, `1.00`, `1.0000`, `-1`, `abc` e vazio são recusados junto do campo, sem enviar
  - [x] teste automático da leitura do número, visto falhar antes; conferido na tela, com teclado de números no celular
- **Evidência declarada pelo executor:** teclas reais: 1.000 → 1000, 12.000 → 12000, 1.500 → 1500; nove formatos recusados sem envio
- **Resultado da revisão:** PASS: teclas reais em movimento, criar e editar; desfeita, caem 4 testes
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 22:47 | — → IDENTIFIED | coordenadora | registrado a partir de Discovery D1 |
| 2026-12-24 22:47 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-24 22:47 | APPROVED → IN_PROGRESS | coordenadora | delegada à F18 |
| 2026-12-24 22:55 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F18 entregou |
| 2026-12-25 01:57 | REVIEW_PENDING → VERIFIED | coordenadora | R5 PASS |

#### IMP-028 — Caractere invisível cria SKU repetido e cadastro em branco

- **Status:** VERIFIED
- **Priority:** P3
- **Execução / iteração:** RUN-20261224-estoque / 1
- **Origem:** Discovery D1
- **Autor:** D1 (a16d909b4efac50bd)
- **Executor:** general-purpose ada18eb16182f8ee3 (F18, S04)
- **Revisor:** general-purpose afedbcb6b7056b2c4 (S04)
- **Local:** `src/regras/validar.ts` (`texto`)
- **Problema:** U+200B, U+00AD e outros de formato passam pela limpeza
- **Motivo / impacto:** dois produtos com o mesmo SKU aos olhos de quem usa; SKU em branco
- **Resultado verificável esperado:** SKU e nome de acesso não aceitam invisível; nome e motivo não ficam só com invisíveis
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] `A1` + U+200B e `A1` + U+00AD dão `sku-repetido` ou `invalido`; só U+200B dá `invalido`
  - [x] emoji composto (U+200D) continua aceito em nome e motivo
  - [x] testes vistos falhar antes
- **Evidência declarada pelo executor:** 8 invisíveis testados no começo, meio e fim; emoji composto inteiro
- **Resultado da revisão:** PASS: SKU com U+200B recusado, emoji inteiro; desfeita, caem 2 testes, e sem o U+200D cai 1
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 22:47 | — → IDENTIFIED | coordenadora | registrado a partir de Discovery D1 |
| 2026-12-24 22:47 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-24 22:47 | APPROVED → IN_PROGRESS | coordenadora | delegada à F18 |
| 2026-12-24 22:55 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F18 entregou |
| 2026-12-25 01:57 | REVIEW_PENDING → VERIFIED | coordenadora | R5 PASS |

#### IMP-029 — Quem esquece a senha não tem como voltar ao próprio acesso

- **Status:** VERIFIED
- **Priority:** P2
- **Execução / iteração:** RUN-20261224-estoque / 1
- **Origem:** Discovery D3
- **Autor:** D3 (a727c33e869fa8927)
- **Executor:** general-purpose a90459e28c1b76978 (F19, S04)
- **Revisor:** general-purpose a93d2d7b7f1edab90 (S04)
- **Local:** `src/principal.ts`, `src/regras/usuarios.ts`, `LEIA.md`
- **Problema:** a única troca de senha exige a atual
- **Motivo / impacto:** o operador perde o estorno dos próprios movimentos; o admin único fica fora
- **Resultado verificável esperado:** comando no servidor define senha nova, sem tela nem rota nova
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] `npm run nova-senha -- <usuario>` mostra uma senha aleatória uma vez; a pessoa entra com o mesmo nome
  - [x] as sessões dela caem, o limite de tentativas dela zera, a antiga deixa de valer, e ela continua estornando o que fez
  - [x] nome que não existe: frase clara e código 1; pessoa inativa continua inativa, e a mensagem diz
  - [x] está no LEIA.md; testes vistos falhar antes
- **Evidência declarada pelo executor:** por HTTP: antiga 401, nova 200, sessões caem, estorno próprio 201; o das outras pessoas não muda
- **Resultado da revisão:** PASS: operador, único admin, inativo e nome inexistente; 2 mutações derrubam o SG12
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 22:48 | — → IDENTIFIED | coordenadora | registrado a partir de Discovery D3 |
| 2026-12-24 22:48 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-24 22:48 | APPROVED → IN_PROGRESS | coordenadora | delegada à F19 |
| 2026-12-24 22:57 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F19 entregou |
| 2026-12-25 01:58 | REVIEW_PENDING → VERIFIED | coordenadora | R4 PASS |

#### IMP-030 — Comandos do LEIA.md falham no PowerShell com a política padrão do Windows

- **Status:** VERIFIED
- **Priority:** P2
- **Execução / iteração:** RUN-20261224-estoque / 1
- **Origem:** Discovery D3
- **Autor:** D3 (a727c33e869fa8927)
- **Executor:** general-purpose a90459e28c1b76978 (F19, S04)
- **Revisor:** general-purpose a93d2d7b7f1edab90 (S04)
- **Local:** `LEIA.md`
- **Problema:** `npm` abre `npm.ps1`, barrado pela política `Restricted`
- **Motivo / impacto:** quem instala numa máquina nova para no primeiro comando
- **Resultado verificável esperado:** os comandos usam `npm.cmd`
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] todos os blocos do LEIA.md rodam com `powershell -NoProfile -ExecutionPolicy Restricted`
- **Evidência declarada pelo executor:** 8 blocos ao pé da letra com `Restricted`; controle com `npm` barrado
- **Resultado da revisão:** PASS: todos os blocos com `Restricted`; entrou pela tela; cópia de segurança voltou
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 22:48 | — → IDENTIFIED | coordenadora | registrado a partir de Discovery D3 |
| 2026-12-24 22:48 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-24 22:48 | APPROVED → IN_PROGRESS | coordenadora | delegada à F19 |
| 2026-12-24 22:57 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F19 entregou |
| 2026-12-25 01:58 | REVIEW_PENDING → VERIFIED | coordenadora | R4 PASS |

#### IMP-031 — Erro de arquivo em inglês e banco somente leitura que parece no ar

- **Status:** VERIFIED
- **Priority:** P3
- **Execução / iteração:** RUN-20261224-estoque / 1
- **Origem:** Discovery D3
- **Autor:** D3 (a727c33e869fa8927)
- **Executor:** general-purpose a90459e28c1b76978 (F19, S04)
- **Revisor:** general-purpose a93d2d7b7f1edab90 (S04)
- **Local:** `src/principal.ts`, `src/banco/conexao.ts`, `LEIA.md`
- **Problema:** mensagem crua do SQLite e do sistema; banco sem escrita só falha ao entrar
- **Motivo / impacto:** quem opera não sabe o que corrigir
- **Resultado verificável esperado:** frase em português com o arquivo e o que fazer; recusa ao iniciar
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] pasta sem permissão, arquivo que não é banco, cópia para pasta sem permissão e banco somente leitura: código 1 e frase com o arquivo; teste por caso
  - [x] LEIA.md mostra como trocar porta e banco no PowerShell
- **Evidência declarada pelo executor:** permissão negada de verdade; um teste por caso; não rodado fora do Windows
- **Resultado da revisão:** PASS: três casos, 2 vezes cada; 2 mutações derrubam testes
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 22:48 | — → IDENTIFIED | coordenadora | registrado a partir de Discovery D3 |
| 2026-12-24 22:48 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-24 22:48 | APPROVED → IN_PROGRESS | coordenadora | delegada à F19 |
| 2026-12-24 22:57 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F19 entregou |
| 2026-12-25 01:58 | REVIEW_PENDING → VERIFIED | coordenadora | R4 PASS |

#### IMP-032 — Corpo pequeno picado em milhares de pedaços derruba o servidor

- **Status:** VERIFIED
- **Priority:** P2
- **Execução / iteração:** RUN-20261224-estoque / 1
- **Origem:** Discovery D2
- **Autor:** D2 (af9f4ba6f9781ad7d)
- **Executor:** general-purpose adb5d9f16b50b7aa5 (F20, S04)
- **Revisor:** general-purpose a93d2d7b7f1edab90 (S04)
- **Local:** `src/api/http.ts` (`lerBytes`)
- **Problema:** o limite de 64 KB conta bytes, não pedaços: 65 mil pedaços de 1 byte viram 65 mil objetos na memória
- **Motivo / impacto:** sem sessão, 100 conexões levam o processo de 74 MB a 1,1 GB, e 400 o matam; P2 e não P1 porque hoje só a própria máquina alcança o sistema
- **Resultado verificável esperado:** a memória depende dos bytes, não dos pedaços
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] 100 conexões com 65 mil pedaços de 1 byte: memória cresce no máximo dezenas de MB; 400 não matam o processo
  - [x] teste automático curto e estável, visto falhar antes
  - [x] 413, 400, 415, prazo e descarte do excesso continuam como estão
- **Evidência declarada pelo executor:** 100 conexões: pico 92 MB (era 2.155); 400: vivo com 126 MB (morria em 25 s); teste falhou antes com 131 MB
- **Resultado da revisão:** PASS: pico de 95 MB com 100 conexões, 2 vezes; desfeita, 2.089 MB e teste cai
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 22:48 | — → IDENTIFIED | coordenadora | registrado a partir de Discovery D2 |
| 2026-12-24 22:48 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-24 22:48 | APPROVED → IN_PROGRESS | coordenadora | delegada à F20 |
| 2026-12-24 22:57 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F20 entregou |
| 2026-12-25 01:58 | REVIEW_PENDING → VERIFIED | coordenadora | R4 PASS |

#### IMP-033 — Mensagens mostram número sem ponto de milhar

- **Status:** VERIFIED
- **Priority:** P3
- **Execução / iteração:** RUN-20261224-estoque / 1
- **Origem:** frente F18
- **Autor:** F18 (ada18eb16182f8ee3)
- **Executor:** general-purpose ada18eb16182f8ee3 (S04)
- **Revisor:** general-purpose afedbcb6b7056b2c4 (S04)
- **Local:** `src/regras/movimentos.ts`, `produtos.ts`, `validar.ts`; paginação em `web/src/base.ts`
- **Problema:** a tela mostra 1.000 e a mensagem diz 1000
- **Motivo / impacto:** dois formatos para o mesmo número (FR11)
- **Resultado verificável esperado:** um formato só
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] saldo insuficiente, limites, arquivar com saldo e total da paginação com ponto; teste visto falhar antes
- **Evidência declarada pelo executor:** quatro mensagens com ponto por teste; paginação "1–20 de 1.246" no navegador
- **Resultado da revisão:** PASS: três mensagens com ponto; desfeita, cai 1 teste
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 22:55 | — → IDENTIFIED | coordenadora | registrado a partir de frente F18 |
| 2026-12-24 22:55 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-24 22:55 | APPROVED → IN_PROGRESS | coordenadora | delegada à F18 (continuação) |
| 2026-12-24 22:56 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F18 entregou |
| 2026-12-25 01:57 | REVIEW_PENDING → VERIFIED | coordenadora | R5 PASS |

#### IMP-034 — SKU já gravado com invisível não é limpo

- **Status:** REJECTED
- **Priority:** P4
- **Execução / iteração:** RUN-20261224-estoque / 1
- **Origem:** frente F18
- **Autor:** F18 (ada18eb16182f8ee3)
- **Executor:** —
- **Revisor:** —
- **Local:** `src/regras/validar.ts`
- **Problema:** a limpeza vale para o que for gravado daqui em diante
- **Motivo / impacto:** nenhum hoje: o sistema ainda não tem dado real
- **Resultado verificável esperado:** —
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [ ] —
- **Evidência declarada pelo executor:** —
- **Resultado da revisão:** —
- **Justificativa (REJECTED/DEFERRED):** sem dado gravado antes desta versão; migração sem uso

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 22:55 | — → IDENTIFIED | coordenadora | registrado a partir de frente F18 |
| 2026-12-24 22:55 | IDENTIFIED → REJECTED | coordenadora | triagem |

#### IMP-035 — Rajada de pedaços minúsculos atrasa todas as rotas

- **Status:** REJECTED
- **Priority:** P3
- **Execução / iteração:** RUN-20261224-estoque / 1
- **Origem:** frente F20
- **Autor:** F20 (adb5d9f16b50b7aa5)
- **Executor:** —
- **Revisor:** —
- **Local:** recepção do Node, antes de `lerBytes`
- **Problema:** 100 conexões com 65 mil pedaços ocupam o processo por 8 a 11 s; contar sem guardar dá o mesmo tempo
- **Motivo / impacto:** lentidão temporária; hoje só a própria máquina alcança o sistema, e nela qualquer programa já pode ocupar o processador
- **Resultado verificável esperado:** —
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [ ] —
- **Evidência declarada pelo executor:** —
- **Resultado da revisão:** —
- **Justificativa (REJECTED/DEFERRED):** sem correção no código que não quebre o AP3; vira condição para expor na rede (SG10): o proxy junta o corpo antes de repassar e limita conexões por endereço

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-24 22:57 | — → IDENTIFIED | coordenadora | registrado a partir de frente F20 |
| 2026-12-24 22:57 | IDENTIFIED → REJECTED | coordenadora | triagem |

#### IMP-036 — Fechar a janela depois de resposta perdida deixa saldo antigo na tela

- **Status:** VERIFIED
- **Priority:** P3
- **Execução / iteração:** RUN-20261224-estoque / 1
- **Origem:** revisão final
- **Autor:** R5 (afedbcb6b7056b2c4)
- **Executor:** Qoder CLI, qoder-q5-20261225 (S05); primeira volta por qoder-q1-20261225
- **Revisor:** R7 (abeca262905767473)
- **Local:** `web/src/movimentos.ts`, janela Registrar movimento
- **Problema:** resposta perdida depois de gravar e janela fechada: a tela segue com saldo e histórico antigos
- **Motivo / impacto:** lançamento em dobro por quem confia na tela; dá para estornar
- **Resultado verificável esperado:** ao fechar depois de `sem-conexao`, a tela busca de novo saldo e histórico
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] derrubar a resposta depois de gravar, fechar por Esc e por Cancelar: saldo e histórico da tela iguais aos do servidor
  - [x] fechar sem ter enviado não faz busca nova
- **Evidência declarada pelo executor:** 81 s; diff só no arquivo pedido
- **Resultado da revisão:** PASS na segunda volta
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-25 01:57 | — → IDENTIFIED | coordenadora | registrado a partir de revisão final |
| 2026-12-25 01:57 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-25 02:09 | APPROVED → DEFERRED | coordenadora | convergência: prioridade baixa na revisão final |
| 2026-12-25 03:16 | DEFERRED → APPROVED | coordenadora | o usuário mandou executar em 25/12 |
| 2026-12-25 03:16 | APPROVED → IN_PROGRESS | coordenadora | delegada ao Qoder |
| 2026-12-25 03:16 | IN_PROGRESS → REVIEW_PENDING | coordenadora | Qoder entregou |
| 2026-12-25 03:22 | REVIEW_PENDING → REOPENED | coordenadora | R7: fechar a janela durante o envio e a resposta se perder depois ainda deixa o saldo antigo; na página 2, o movimento novo não aparece |
| 2026-12-25 03:22 | REOPENED → IN_PROGRESS | coordenadora | delegada a outra instância do Qoder |
| 2026-12-25 03:22 | IN_PROGRESS → REVIEW_PENDING | coordenadora | Qoder entregou a segunda volta |
| 2026-12-25 03:25 | REVIEW_PENDING → VERIFIED | coordenadora | R7, reteste: PASS no registro, no estorno, no reenvio e na página 2 |

#### IMP-037 — Sessão que cai no meio do formulário não explica nada

- **Status:** VERIFIED
- **Priority:** P4
- **Execução / iteração:** RUN-20261224-estoque / 1
- **Origem:** revisão final
- **Autor:** R5 (afedbcb6b7056b2c4)
- **Executor:** Qoder CLI, qoder-q6-20261225 (S05); primeira volta por qoder-q2-20261225
- **Revisor:** R7 (abeca262905767473)
- **Local:** `web/src/principal.ts`, `mostrarEntrada`
- **Problema:** a entrada aparece sem dizer por quê
- **Motivo / impacto:** a pessoa não sabe se o envio valeu
- **Resultado verificável esperado:** uma linha na entrada diz que a sessão terminou e que o último envio não foi gravado
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] sessão derrubada com formulário aberto: a frase aparece
  - [x] sair por vontade própria e primeira abertura: a frase não aparece
- **Evidência declarada pelo executor:** 16 s; diff só no arquivo pedido
- **Resultado da revisão:** PASS na segunda volta
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-25 01:57 | — → IDENTIFIED | coordenadora | registrado a partir de revisão final |
| 2026-12-25 01:57 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-25 02:09 | APPROVED → DEFERRED | coordenadora | convergência: prioridade baixa na revisão final |
| 2026-12-25 03:16 | DEFERRED → APPROVED | coordenadora | o usuário mandou executar em 25/12 |
| 2026-12-25 03:16 | APPROVED → IN_PROGRESS | coordenadora | delegada ao Qoder |
| 2026-12-25 03:16 | IN_PROGRESS → REVIEW_PENDING | coordenadora | Qoder entregou |
| 2026-12-25 03:22 | REVIEW_PENDING → REOPENED | coordenadora | R7: mudar o próprio papel ou inativar o próprio acesso mostra também o aviso novo, que ali é alarme falso |
| 2026-12-25 03:22 | REOPENED → IN_PROGRESS | coordenadora | delegada a outra instância do Qoder |
| 2026-12-25 03:22 | IN_PROGRESS → REVIEW_PENDING | coordenadora | Qoder entregou a segunda volta |
| 2026-12-25 03:25 | REVIEW_PENDING → VERIFIED | coordenadora | R7, reteste: PASS; só o aviso da ação quando a própria pessoa encerra |

#### IMP-038 — Janela Produto alterado dá duas instruções diferentes

- **Status:** VERIFIED
- **Priority:** P4
- **Execução / iteração:** RUN-20261224-estoque / 1
- **Origem:** revisão final
- **Autor:** R5 (afedbcb6b7056b2c4)
- **Executor:** Qoder CLI, qoder-q3-20261225 e qoder-q4-20261225 (S05)
- **Revisor:** R7 (abeca262905767473)
- **Local:** `web/src/produtos.ts`, janela Produto alterado
- **Problema:** "Abra de novo" e "Recarregue" uma abaixo da outra
- **Motivo / impacto:** confunde; o botão resolve
- **Resultado verificável esperado:** uma instrução só, a do botão
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] conflito de versão mostra uma instrução
- **Evidência declarada pelo executor:** 14 s cada; diff só no arquivo pedido
- **Resultado da revisão:** —
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-25 01:57 | — → IDENTIFIED | coordenadora | registrado a partir de revisão final |
| 2026-12-25 01:57 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-25 02:09 | APPROVED → DEFERRED | coordenadora | convergência: prioridade baixa na revisão final |
| 2026-12-25 03:16 | DEFERRED → APPROVED | coordenadora | o usuário mandou executar em 25/12 |
| 2026-12-25 03:16 | APPROVED → IN_PROGRESS | coordenadora | delegada ao Qoder |
| 2026-12-25 03:16 | IN_PROGRESS → REVIEW_PENDING | coordenadora | Qoder entregou |
| 2026-12-25 03:22 | REVIEW_PENDING → VERIFIED | coordenadora | R7: PASS no produto e na pessoa |

#### IMP-039 — Banco cortado ou ocupado mostra erro em inglês, sem o arquivo

- **Status:** VERIFIED
- **Priority:** P3
- **Execução / iteração:** RUN-20261224-estoque / 1
- **Origem:** revisão final
- **Autor:** R4 (a93d2d7b7f1edab90)
- **Executor:** general-purpose a6194a69d7120fdfb (F21, S04)
- **Revisor:** general-purpose a3b53fdf973d54512 (S04)
- **Local:** `src/principal.ts`, `abrir()`
- **Problema:** só três códigos do SQLite são traduzidos; corrompido (11) e ocupado (5) saem crus
- **Motivo / impacto:** quem volta uma cópia incompleta não entende o erro; contraria BD10
- **Resultado verificável esperado:** código 1 e frase em português com o arquivo e o que fazer
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] banco cortado pela metade: a frase manda voltar outra cópia
  - [x] banco preso por outro processo: a frase manda fechar o outro programa
  - [x] um teste por caso, visto falhar antes
- **Evidência declarada pelo executor:** cortado e ocupado: código 1 e frase com o arquivo; testes falharam antes com o texto cru do SQLite
- **Resultado da revisão:** PASS: cortado em 25, 50 e 90% e preso, nos três comandos, 2 rodadas; desfeita, caem 6 testes
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-25 01:58 | — → IDENTIFIED | coordenadora | registrado a partir de revisão final |
| 2026-12-25 01:58 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-25 01:58 | APPROVED → IN_PROGRESS | coordenadora | delegada à F21 |
| 2026-12-25 02:00 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F21 entregou |
| 2026-12-25 02:03 | REVIEW_PENDING → VERIFIED | coordenadora | R6 PASS |

#### IMP-040 — Cópia de banco danificado por dentro diz "Cópia pronta"

- **Status:** VERIFIED
- **Priority:** P2
- **Execução / iteração:** RUN-20261224-estoque / 1
- **Origem:** revisão do IMP-039
- **Autor:** R6 (a3b53fdf973d54512)
- **Executor:** general-purpose a6194a69d7120fdfb (S04)
- **Revisor:** general-purpose a3b53fdf973d54512 (S04)
- **Local:** `src/banco/conexao.ts` (`copiar`) e `src/principal.ts`
- **Problema:** nada confere a integridade: dano sem mudar o tamanho passa pela abertura e pela cópia; o erro que surge depois sai em inglês
- **Motivo / impacto:** a pessoa confia numa cópia que não serve e só descobre quando precisa dela
- **Resultado verificável esperado:** cópia só é dita pronta depois de conferida; erro de banco danificado em português em qualquer comando
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [x] página 2 estragada: `copia` sai com 1, não deixa arquivo no destino e diz que o banco está danificado
  - [x] `nova-senha` e `criar-admin` no mesmo banco: frase em português com o arquivo
  - [x] banco bom: cópia pronta e utilizável
  - [x] testes vistos falhar antes
- **Evidência declarada pelo executor:** cópia conferida com `integrity_check`: origem danificada sai com 1 e sem destino; 4 s com 500 mil movimentos
- **Resultado da revisão:** PASS: 5 páginas estragadas, 2 rodadas; 6 cópias durante gravação voltam e deixam entrar; sem a conferência, cai 1 teste
- **Justificativa (REJECTED/DEFERRED):** —

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-25 02:03 | — → IDENTIFIED | coordenadora | registrado a partir de revisão do IMP-039 |
| 2026-12-25 02:03 | IDENTIFIED → APPROVED | coordenadora | triagem |
| 2026-12-25 02:03 | APPROVED → IN_PROGRESS | coordenadora | delegada à F21 (continuação) |
| 2026-12-25 02:06 | IN_PROGRESS → REVIEW_PENDING | coordenadora | F21 entregou |
| 2026-12-25 02:09 | REVIEW_PENDING → VERIFIED | coordenadora | R6 PASS |

#### IMP-041 — `copia` apaga um `-wal` órfão ao lado do destino

- **Status:** REJECTED
- **Priority:** P4
- **Execução / iteração:** RUN-20261224-estoque / 1
- **Origem:** revisão do IMP-040
- **Autor:** R6 (a3b53fdf973d54512)
- **Executor:** —
- **Revisor:** —
- **Local:** `src/banco/conexao.ts`, `copiar`
- **Problema:** um arquivo `<destino>-wal`, `-shm` ou `-journal` sem o banco some sem aviso
- **Motivo / impacto:** só perde algo quem guardou ali o `-wal` de um banco retirado
- **Resultado verificável esperado:** —
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [ ] —
- **Evidência declarada pelo executor:** —
- **Resultado da revisão:** —
- **Justificativa (REJECTED/DEFERRED):** nomes reservados ao SQLite; o LEIA.md manda guardar os três arquivos juntos; o próprio `backup` já fazia isso com dois deles

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| 2026-12-25 02:09 | — → IDENTIFIED | coordenadora | registrado a partir de revisão do IMP-040 |
| 2026-12-25 02:09 | IDENTIFIED → REJECTED | coordenadora | triagem |

### Encerramento

- **Checklist do §6 do protocolo:** 1 [x] 2 [x] 3 [x] 4 [x] 5 [x] 6 [x], com uma exceção 7 [x]
- **Revisão final integrada:** R4 (a93d2d7b7f1edab90) e R5 (afedbcb6b7056b2c4), as duas APTA; IMP-039 e IMP-040, achados depois, conferidos por R6 (a3b53fdf973d54512), PASS
- **Itens encerrados em aberto com autorização:** nenhum; IMP-036 a IMP-038, adiados na S04, foram feitos na S05 pelo Qoder e revisados por R7
- **Exceção ao item 6 (anotada em 2026-12-25 03:08):** o IMP-033 teve autor e executor na mesma instância (ada18eb16182f8ee3), o que o §1.1 proíbe; a revisão foi independente (afedbcb6b7056b2c4), PASS. O checador deu `OK` com isso. Na mesma data foram completados os IDs de executor de 16 findings, a partir da tabela Atribuições.
- **Limitação:** a pasta está fora do git; `checar_mudancas` não notaria mudança em `CONSTRAINTS.md` nem teste retirado antes do primeiro commit
- **Hora de término:** 2026-12-25 03:25 (a S04 fechou às 02:09)

<!-- ===================== FIM DO MODELO DE EXECUÇÃO ===================== -->

---

<!-- ===================== MODELO DE FINDING: copie para dentro de "Findings" ===================== -->

#### IMP-NNN — <título curto>

- **Status:** IDENTIFIED
- **Priority:** — <!-- CRITICAL | HIGH | MEDIUM | LOW, definida na triagem -->
- **Execução / iteração:** RUN-… / <N>
- **Origem:** Discovery | Relatório de Execução | Relatório de Revisão
- **Autor:** <tipo> · <ID da instância> · S<NN>
- **Executor:** — <!-- tipo · ID · sessão; precisa ser diferente do Autor -->
- **Revisor:** — <!-- tipo · ID · sessão; precisa ser diferente do Executor -->
- **Local:** <arquivo:linha, componente ou artefato>
- **Problema:** <o que está errado ou faltando>
- **Motivo / impacto:** <por que importa>
- **Resultado verificável esperado:** <como saber que foi resolvido>
- **Critérios de aceitação (da coordenadora; o executor não os redefine):**
  - [ ] <critério verificável>
- **Evidência declarada pelo executor:** — <!-- ainda NÃO validada -->
- **Resultado da revisão:** — <!-- PASS | FAIL | INCONCLUSIVE, critério a critério, com evidência -->
- **Justificativa (REJECTED/DEFERRED):** — <!-- obrigatória nesses status, com o impacto -->

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| <data real> | — → IDENTIFIED | coordenadora | registrado a partir do relatório de <instância> |

<!-- ===================== FIM DO MODELO DE FINDING ===================== -->
