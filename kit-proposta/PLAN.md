# PLAN — Padrão de design de sistemas: cobrir as telas que faltam

- **Criado em:** 2026-12-24
- **Atualizado em:** 2026-12-25

> As seções são atualizadas no lugar, exceto o **Diário**, que só recebe acréscimos (a entrada mais recente fica no fim).
> Critérios e decisões registrados aqui não mudam em silêncio: mudar exige registro em "Decisões" com o motivo.

## 1. Pedido e objetivo

- **Pedido literal:** padronizar "todos, nessa ordem" (login e alerta em banner; tabela de dados; erros 404/500/sem permissão) na skill `padrao-design-sistemas`, acionando o kit-proposta, e citar, referenciar e melhorar o controle e a rodada de aprendizado e evolução das skills com essas criações.
- **Objetivo por trás:** a skill de padrão deve cobrir toda tela comum de sistema e crescer a cada desenvolvimento, dentro do ciclo do kit (planejar → executar → verificar → evoluir).
- **Definição de pronto:** `padrao-design-sistemas/SKILL.md` com regras concretas (classes, medidas, claro e escuro) para as três telas, catálogo §15 atualizado; `validacao-tema.html` mostrando as três telas nos dois temas; kit (AGENTS.md e skills de planejar/verificar) acionando a skill de padrão e incluindo-a na rodada de evolução.
- **Restrições:** sem instalar nada; mudança mínima; edições pontuais nos arquivos do kit; valores só das escalas já definidas na skill.
- **Fora de escopo:** dashboard, upload, wizard e notificações (seguem "a definir"); levar ao kit de origem `C:\Prompts` (aguarda o usuário, ver D3).

## 2. Critérios de aceitação

| ID | Critério | Como verificar | Status | Evidência |
|---|---|---|---|---|
| C1 | Login, cadastro e recuperar senha + alerta em banner com regras concretas (claro e escuro) e status "coberta" na §15 | leitura da SKILL.md §7/§9/§15 | ATENDIDO | SKILL.md §7 Autenticação, §9 Alerta em linha, §15 "coberta (derivada)" |
| C2 | Tabela de dados (ordenar, filtrar, paginar, seleção em massa, vazio, carregando) com regras e status "coberta" | leitura da SKILL.md | ATENDIDO | SKILL.md §7 Tabela de dados; §15 |
| C3 | Telas de erro 404/500/sem permissão com regras e status "coberta" | leitura da SKILL.md | ATENDIDO | SKILL.md §7 Páginas de erro; §15 |
| C4 | `validacao-tema.html` mostra as três telas nos dois temas, sem erro no console, e o celular continua funcionando | navegador: claro, escuro, 375 px; console | ATENDIDO | navegador S01: capturas claro e escuro, console sem erros, seleção da tabela mostra barra em massa, gaveta abre e fecha em 375 px sem rolagem horizontal |
| C6 | Painel inicial com indicadores: regras concretas, status "coberta", gráfico com hover e tabela equivalente na tela de validação, cor validada nos dois temas | leitura + navegador + validador de paleta | ATENDIDO | SKILL.md §7 Painel inicial; validate_palette PASS (indigo-600 claro, indigo-400 escuro); hover e "Ver como tabela" testados; 375 px sem rolagem lateral |
| C7 | Tudo o que existe no C:\Prompts e falta no kit-proposta (versão 2.0) está trazido ou justificado | comparação por arquivo e por linha | ATENDIDO | só `.gitattributes` e `.gitignore` faltavam (trazidos; `.gitignore` sem PLAN/STATE, que no projeto são versionados); as demais linhas exclusivas do Prompts são versões antigas já reescritas no kit (retomada movida para AGENTS.md; exemplos de CLI tirados de propósito por não preferir modelo) |
| C8 | Upload de arquivo: regras concretas, status "coberta", zona de soltar com estados na tela de validação, tipo e tamanho conferidos, nome exibido como texto | leitura + navegador | ATENDIDO | SKILL.md §9 Upload; navegador: arquivo grande e tipo errado recusados com motivo, nome com HTML exibido como texto (nenhum `img` criado), claro e escuro, console limpo |
| C9 | Kit exige versionar os arquivos de controle e o checador confere | AGENTS.md + teste_checar_estado | ATENDIDO | AGENTS.md (Regra de ouro e Fim da sessão); checar_estado: ERRO se ignorado, AVISO se fora do git; 2 testes novos, 8/8 OK |
| C10 | Assistente em etapas e lista de notificações com regras e status "coberta", mostrados na tela | leitura + navegador | ATENDIDO | SKILL.md §7 e §9; navegador claro/escuro, 1280 px (etapas) e 686 px ("Etapa 2 de 4"), console limpo |
| C11 | Setas dos indicadores: queda com seta para baixo vermelha; 0% com traço, sem seta | navegador | ATENDIDO | pedido do usuário; tela e SKILL.md §7 Painel |
| C12 | Regras "derivadas" de login, erros, tabela, banner, upload e wizard confrontadas com o código do Kan (GitHub kanbn/kan) | leitura + navegador | ATENDIDO | SKILL.md §7/§9/§15 marcam "conferida com o Kan"; tela claro/escuro, console limpo |
| C13 | Nenhum texto funcional abaixo de 11 px | grep + hook | ATENDIDO | SKILL.md §2 piso; tela sem 10px/.75rem; hook de design caiu de 34 para 2 avisos (justificados) |
| C14 | Status com ponto de cor e código do erro como fundo centralizado | navegador | ATENDIDO | pedido do usuário; SKILL.md §7/tabela; claro e escuro |
| C15 | Button e Input conferidos com o código do Kan; tela sem botão vermelho | leitura + navegador | ATENDIDO | SKILL.md §8/§9 "conferido com o Kan"; `.dan` removido |
| C16 | Nenhuma parte do kit solta: a skill de padrão fica em `.claude/skills/` com plugin.json e é citada no CLAUDE.md, no protocolo (revisão de tela), no pedido de delegação e em executar-tarefa | leitura + grep | ATENDIDO | grep de referências; teste_checar_estado OK |
| C17 | Formulário de página inteira com regra e exemplo (seções, largura, rodapé fixo, erros, alterações não salvas) | leitura + navegador | ATENDIDO | SKILL.md §7 e §15 "coberta (derivada)"; tela claro/escuro, 686 px sem rolagem lateral |
| C18 | Calendário do Kan coberto: alternador de visão e grade do mês (cabeçalho, dias, hoje, itens, +N, celular) | leitura + navegador | ATENDIDO | SKILL.md §7 e §15 "coberta (Kan)"; tela claro/escuro, navegação de mês; 375 px sem rolagem lateral |
| C19 | Pedido só de leitura ou pergunta segue um modo leve, sem a rotina completa | leitura do AGENTS.md | ATENDIDO | AGENTS.md "Modo leve" em Contexto barato; título do Início ajustado |
| C20 | O checador acusa arquivo citado em "Arquivos do projeto" que não existe | teste_checar_estado | ATENDIDO | 2 testes novos; no próprio projeto acusou o `validacao-tema.html` movido |
| C21 | Arquivos do kit têm teto de tamanho conferido pelo checador | teste_checar_estado | ATENDIDO | ORCAMENTO em checar_estado.py (AGENTS 24k, protocolo 35k, delegação 22k, SKILL 15k, padrão 50k); 2 testes; 12/12 OK |
| C22 | `checar_estado` confere "tudo commitado" e "enviado" do STATE contra o git, trecho a trecho | teste_checar_estado | ATENDIDO | 6 testes novos; acusou o STATE real |
| C23 | Pacote em `kit/` funciona sozinho; oficina e exemplo fora dele | cópia de `kit/` numa pasta vazia; testes; checadores | ATENDIDO | prova no scratchpad: testes OK, checar_mudancas OK; checadores acham a oficina (2 testes) |
| C24 | AGENTS.md enxuto (teto 20 mil) e protocolo com consulta rápida no topo, sem regra perdida | contagem + mapa regra → destino | ATENDIDO | AGENTS 23,0k → 19,2k; evolução em `kit/EVOLUIR_KIT.md`; micro-tarefas no planejar-tarefa; protocolo 34,2k |
| C25 | Modo curto com critério objetivo, sem contradizer o modo leve | leitura do AGENTS.md | ATENDIDO | "Modo curto" em Contexto barato |
| C26 | Exemplo ponta a ponta e tabela "garante / não garante" dos checadores | rodar o exemplo + leitura do README | ATENDIDO | `exemplo/`: 5 testes, checar_estado OK; README da raiz |
| C27 | Hook de pre-commit barra commit com ERRO nos checadores e deixa passar o certo; não substitui hook alheio | teste_checar_estado | ATENDIDO | 2 testes; Python do instalador fixado no hook (o `python3` da loja do Windows não roda) |
| C28 | Texto corrompido por codificação (`Ã£`, `â€`) acusado nos arquivos de controle e do kit, com exemplo entre crases permitido | teste_checar_estado + oficina | ATENDIDO | 2 testes; checagem antiga (só controle, sem crases) unificada; kit atual sem ocorrência |
| C29 | Cada checagem registrada em `.checkpoint/historico.csv` e resumida no `--resumo` | teste_checar_estado | ATENDIDO | 1 teste; EVOLUIR_KIT começa pela métrica |
| C30 | README: aviso da 1.0 no topo, quando não usar o kit, o que é o plugin.json, hook e codificação na tabela | leitura | ATENDIDO | README da raiz |
| C31 | `iniciar_projeto.py` cria STATE, PLAN e CONSTRAINTS preenchidos, que passam no checador, e nunca sobrescreve | teste_checar_estado | ATENDIDO | 2 testes; prova numa cópia do pacote sem marcador sobrando |
| C32 | Conselheiro e Discovery em somente leitura por meio técnico, com reserva por snapshot | leitura do protocolo | ATENDIDO | protocolo §4 "Subagentes externos e conselheiro" |
| C33 | `--metrica` inclui o Ledger: findings, reaberturas antes do PASS, atribuições abortadas e substituídas | teste_checar_estado | ATENDIDO | 1 teste; 30/30 |
| C34 | Skill de design em núcleo + `references/`, sem linha perdida; teto 30 mil no núcleo e 20 mil por referência | script: toda linha antiga presente nos três arquivos; checar_estado | ATENDIDO | 0 linhas faltando; núcleo 29,1k, telas 14,0k, componentes 5,2k |
| C35 | AGENTS.md só com o núcleo, detalhe nas skills e no protocolo, sem regra perdida | contagem + revisão independente regra a regra | ATENDIDO | 20,0k → 11,0k; revisor sem item sumido; 3 mudanças de sentido e 1 regra de volta ao núcleo corrigidas; protocolo dentro do teto (35k) |
| C36 | CI de exemplo roda os checadores e os testes em PR e push | teste + simulação dos passos numa cópia | ATENDIDO | `kit/templates/ci-github.yml`; checagem de push pulada no CI (sem upstream); 2 testes; simulação OK |
| C37 | `instalar_skills.py` copia as skills para as pastas de cada ferramenta, sem sobrescrever pasta alheia, e acusa cópia velha | teste_checar_estado | ATENDIDO | pastas conferidas nas documentações de Codex, Gemini CLI, Cursor e opencode; 3 testes; 35/35 |
| C38 | O checador avisa regra duplicada entre arquivos do kit que o mesmo leitor lê junto, sem reprovar | teste_checar_estado + duplicata plantada no kit real | ATENDIDO | 5 testes; 40/40; a duplicata plantada no EVOLUIR_KIT foi apontada com arquivo e linha; kit sem avisos |
| C39 | O CI roda no GitHub Actions de verdade, passa no que está certo e reprova o que está errado | execução no GitHub + passos do workflow num clone com erro plantado | ATENDIDO | execução 51668808674 verde em 11 s (commit 4e4e980); no clone, teste pulado reprova em push, PR e push sem commit anterior; STATE quebrado e teste falhando também reprovam |
| C40 | As três lições do CI e do enxugamento estão no kit, cada uma no arquivo lido na hora em que serve | leitura + checar_estado (teto e regra duplicada) | ATENDIDO | verificar-e-entregar ("Teste o teste"), proteger-sistema (tabela e prática, 8 de 10 linhas), EVOLUIR_KIT ("Encurtou, juntou ou moveu regras?") |
| C41 | `medição/1 simples`: sistema pequeno em TypeScript feito no modo simples, em sprints, com testes e tipos conferidos | testes + tsc + uso real pela linha de comando | ATENDIDO | 3 sprints (19:52 a 20:03); 34 testes e tipos OK; cópia limpa abre; ver `medição/LEIA.md` |
| C42 | `medição/2 multi`: sistema com SQLite, API e front em TypeScript, no modo multiagente, com protocolos de backend, banco, API, front e segurança | testes + tsc + navegador + Ledger com revisão independente | ATENDIDO | 4 sprints; 155 testes, 29 ocultos, tipos; Ledger com 41 findings (33 VERIFIED, 3 DEFERRED, 5 REJECTED); revisão final APTA nas duas metades |
| C43 | Cada sprint fecha o ciclo kit → desenvolve e corrige → aprende, com defeitos e lição registrados | leitura de `medição/LEIA.md` | ATENDIDO | `medição/LEIA.md`: 7 sprints, com defeitos, quem achou e lição |
| C44 | As lições das sprints estão em `kit/`, com checadores e testes OK | checar_estado + checar_mudancas + as duas suítes | ATENDIDO | suítes 42 e 45 OK e os dois checadores OK em 25/12; lições em executar, verificar, proteger, design, EVOLUIR_KIT, delegation-prompts e nos checadores |
| C5 | AGENTS.md e as skills planejar-tarefa e verificar-e-entregar acionam `padrao-design-sistemas`; a rodada de evolução do fim de sessão a confere | leitura + `python tools/checar_estado.py` OK | ATENDIDO | AGENTS.md (tabela de situações + fim de sessão), planejar-tarefa (trilha F), verificar-e-entregar (tela de sistema), templates/plan.md (linha do Diário) |
| C45 | Skill `testar-sistema` criada sem perder regra da `verificar-e-entregar` | comparação frase a frase com a versão do git; suítes; instalação numa cópia | ATENDIDO | 163 trechos conferidos: nenhuma regra perdida, 2 redações mudadas de propósito; suítes e checadores OK; 7 skills instaladas na cópia |
| C46 | Cinco modelos de protocolo no kit, sem perder regra dos originais nem levar regra do Estoque | comparação por ID e leitura; suítes; projeto novo numa cópia | ATENDIDO | 47 regras, nenhuma faltando e todas com "Como verificar"; só BE5 perdeu a parte própria daquele projeto; suítes e checadores OK |
| C47 | Três skills novas no kit, ligadas ao fluxo, com toda referência a skill e passo existente | script de referências; suítes; instalação numa cópia | ATENDIDO | 10 skills instaladas; 17 citações de passo conferidas, nenhuma quebrada; suítes e checadores OK. Eficácia não medida |
| C48 | As 10 skills usadas num sistema só, com a concordância levantada e cada choque resolvido no texto | `medição/CONCORDANCIA.md` + suítes + ensaio de publicação | ATENDIDO | 5 skills ajustadas, 1 (design) refeita na forma de cobrar; suítes 46 e 47 OK |

## 3. Decisões e premissas

| ID | Decisão ou premissa | Por quê | Quem decidiu | Data | Reversível? |
|---|---|---|---|---|---|
| D1 | Modo SIMPLES (sem delegação) | o usuário não pediu multiagente | sessão | 2026-12-24 | sim |
| D2 | A skill fica em `padrao-design-sistemas/` (não é movida para `.claude/skills/`); o kit a referencia por esse caminho | mudança mínima; mover é decisão do usuário | sessão | 2026-12-24 | sim |
| D3 | Kit de origem = `C:\Prompts` (o kit-proposta é uma proposta dentro dele); levar as mudanças para lá só com pedido do usuário | regra "perguntar uma vez" do fim de sessão | sessão (pergunta aberta) | 2026-12-24 | sim |
| D5 | Commit no branch `kit-proposta-padrao-design` com o autor dos commits anteriores; PLAN/STATE/CONSTRAINTS ficam fora | regra de não commitar no branch padrão; a raiz do repositório também não versiona o estado | sessão (usuário pediu commit) | 2026-12-24 | sim |
| D6 | O kit-proposta é a versão 2.0 do C:\Prompts: o que falta vem do Prompts para o kit-proposta, e não o contrário | pedido do usuário | usuário | 2026-12-24 | não |
| D7 | D5 corrigida: a raiz NÃO ignora PLAN/STATE (li a listagem de `.checkpoint/` como se fosse o `.gitignore`). Os arquivos de controle do kit-proposta passam a ser commitados | pilar do controle multiagente (usuário) | usuário | 2026-12-24 | não |
| D8 | Substitui D3: `C:\Prompts` é a versão 1.0 e não recebe mudanças; o kit-proposta é a versão 2.0 e é o único kit evoluído. No fim de sessão, a evolução do kit para no kit-proposta | usuário | usuário | 2026-12-24 | não |
| D9 | O pacote copiável fica em `kit/`; a raiz do kit-proposta é a oficina (regras curtas, STATE/PLAN/CONSTRAINTS do kit) e `exemplo/` mostra um uso real. Os checadores acham a oficina sozinhos | avaliação do Codex (ponto 3): quem copiava a pasta levava a memória do kit | usuário (pediu a implementação) | 2026-12-24 | sim |
| D10 | O hook de pre-commit é instalado por comando (`instalar_hook.py`) e só com o sim do usuário; não substitui hook alheio; `--no-verify` é decisão do usuário | é configuração persistente do repositório | sessão (premissa) | 2026-12-24 | sim |
| D11 | Teto do AGENTS.md sobe de 20 mil para 24 mil caracteres | estava em 19.997; subir o teto é decisão do usuário | usuário | 2026-12-24 | sim |
| D12 | Pastas `medição/1 simples` e `medição/2 multi`, com os nomes do usuário, cada uma com sua cópia de `kit/`; "multi" = modo MULTIAGENTE | pedido do usuário; é o uso real do kit | usuário (modo: leitura da sessão) | 2026-12-24 | sim |
| D13 | Sem commit (não foi pedido) e sem repositório git dentro de `medição/`: entre sprints, fotos num git temporário fora do projeto servem de base ao checador | repositório dentro de repositório não entra no commit do usuário | sessão | 2026-12-24 | sim |
| D14 | TypeScript e tipos do Node como dependência de desenvolvimento, do cache local do npm, sem baixar nada; em produção, só o Node | o usuário pediu TypeScript | sessão | 2026-12-24 | sim |
| D15 | A medição não tem grupo de controle: relata o que o kit pegou, deixou passar e custou, não que ele "melhora" o resultado | honestidade da medida | sessão | 2026-12-24 | sim |
| D16 | Levantamento do custo da medição entra na fila, depois de fechar; Qoder, claude-omni e opencode são os candidatos para as próximas delegações. As duas revisões já começadas terminam nas mesmas instâncias | o limite de 5 horas acabou antes do esperado; retomar aproveita o que já foi lido | usuário (a fila e os modelos); sessão (terminar as duas) | 2026-12-25 | sim |
| D4 | Telas sem modelo no Kan (tabela, erros, banner) são derivadas das regras existentes da skill, sem estilo novo | §16 da skill | sessão | 2026-12-24 | sim |
| D17 | QA vira skill própria, `testar-sistema`: decide o que testar no plano e prova o teste na execução; `verificar-e-entregar` fica com a conferência final, inclusive do que não é sistema | as regras de teste estavam espalhadas e só eram lidas no fim | usuário | 2026-12-25 | sim |
| D18 | Protocolos por área entram como modelos em `templates/protocolos/`, copiados só quando o projeto tem a área; não são skill nem vêm prontos no início | projeto pequeno não paga por eles, e os valores são de cada sistema | usuário (pedido) / sessão (forma) | 2026-12-25 | sim |
| D19 | Três skills novas: `levantar-requisitos`, `tratar-dados` e `publicar-e-operar`. Arquitetura, desempenho, acessibilidade e documentação não viram skill | critério: momento próprio e ações novas; as demais só repetiriam o que já existe. Substitui o plano de adiar a de publicar | usuário (pediu a primeira e as que tivessem relevância) / sessão (quais) | 2026-12-25 | sim |
| D20 | O padrão de design passa a ser cobrado por máquina: cada seção de `references/` lista suas **peças**, o `DESIGN.md` diz onde está cada uma e `checar_mudancas.py` acusa a que falta | a regra "siga a skill" já existia em três lugares e não foi cumprida duas vezes; reforçar o texto não resolve | usuário | 2026-12-25 | sim |

## 4. Etapas (micro-tarefas)

| # | Etapa | Arquivos permitidos | Verificar | Depende de | Paralelo? | Status | Responsável | Evidência / onde |
|---|---|---|---|---|---|---|---|---|
| 1 | F: login/cadastro/recuperar + alerta em banner | padrao-design-sistemas/SKILL.md, validacao-tema.html | C1 + tela | — | não | VERIFICADA | sessão | C1, C4 |
| 2 | F: tabela de dados | idem | C2 + tela | 1 | não | VERIFICADA | sessão | C2, C4 (corrigido conflito `.sel`) |
| 3 | F: erros 404/500/sem permissão | idem | C3 + tela | 2 | não | VERIFICADA | sessão | C3, C4 |
| 4 | Kit aciona a skill de padrão e a inclui na evolução | AGENTS.md, planejar-tarefa/SKILL.md, verificar-e-entregar/SKILL.md | C5 | — | não | VERIFICADA | sessão | C5; também templates/plan.md |
| 6 | F: painel inicial com indicadores | padrao-design-sistemas/SKILL.md, validacao-tema.html | C6 + tela | 3 | não | VERIFICADA | sessão | C6 (corrigido contorno herdado no gráfico) |
| 7 | Trazer do C:\Prompts o que falta no kit-proposta | kit-proposta/.gitattributes, kit-proposta/.gitignore | C7 | — | não | VERIFICADA | sessão | C7 |
| 8 | F: upload de arquivo | padrao-design-sistemas/SKILL.md, validacao-tema.html | C8 + tela | 6 | não | VERIFICADA | sessão | C8 |
| 9 | Regra + checador: arquivos de controle no git | AGENTS.md, tools/checar_estado.py, tools/teste_checar_estado.py | C9 | — | não | VERIFICADA | sessão | C9 |
| 10 | F: assistente em etapas e notificações | padrao-design-sistemas/SKILL.md, validacao-tema.html | C10 | 8 | não | VERIFICADA | sessão | C10 |
| 11 | F: setas dos indicadores | idem | C11 | 6 | não | VERIFICADA | sessão | C11 |
| 12 | F: confronto com o código do Kan | idem | C12 | — | não | VERIFICADA | sessão | C12 |
| 13 | F: piso de 11 px | idem | C13 | — | não | VERIFICADA | sessão | C13 |
| 14 | F: status com cor e código do erro como fundo (pedido do usuário) | idem | C14 | — | não | VERIFICADA | sessão | C14 |
| 15 | F: Button e Input confrontados com o Kan | idem | C15 | — | não | VERIFICADA | sessão | C15 |
| 16 | Kit: skill de padrão empacotada e ligada ao fluxo | AGENTS.md, CLAUDE.md, protocolo, delegation-prompts, executar-tarefa | C16 | — | não | VERIFICADA | sessão | C16 |
| 17 | F: formulário de página inteira | skill e tela | C17 | — | não | VERIFICADA | sessão | C17 |
| 18 | F: alternador Listas/Calendário e calendário do mês | skill e tela | C18 | — | não | VERIFICADA | sessão | C18 |
| 5 | Verificação final contra os critérios da §2 | — | Todos os C* em ATENDIDO | todas | não | VERIFICADA | sessão | C1–C5 ATENDIDO; checar_mudancas OK |

## 5. Riscos

| Risco | Irreversível? | Mitigação |
|---|---|---|
| Regra inventada que diverge do Kan | não | marcar como derivada (D4) e usar só escalas existentes |
| Tela de login de exemplo confundida com real | não | dados fictícios, sem envio de formulário |

## 6. Entregas

| Entrega | Onde está | Como usar / rodar | Verificado (evidência) | Não verificado / limitações |
|---|---|---|---|---|
| Skill de padrão ampliada | `padrao-design-sistemas/SKILL.md` §7, §9, §15, §16 | lida pelo agente em toda tela (AGENTS.md) | C1–C3 | regras "derivadas" ainda não confrontadas com o Kan |
| Tela de validação | `padrao-design-sistemas/validacao-tema.html` | abrir no navegador; tema no menu do usuário | C4 | sem internet a fonte não carrega; abas não viram select no celular |
| Kit acionando a skill | `AGENTS.md`, planejar-tarefa, verificar-e-entregar, `templates/plan.md` | automático nas próximas sessões | C5 | não levado ao kit de origem (D3) |

## 7. Diário de sessões (só acrescenta)

### 2026-12-24 — S01

- **Feito:** projeto iniciado; PLAN, STATE e CONSTRAINTS criados a partir dos templates.
- **Verificado:** —
- **Decidido:** D1, D2, D3, D4
- **Aprendizado levado ao kit (só no encerramento):** depurar-falha: (pendente); proteger-sistema: (pendente)
- **Ficou para a próxima:** —

### 2026-12-24 — S01 (fechamento)

- **Feito:** padronizadas na skill login/cadastro/recuperar senha, alerta em banner, tabela de dados e páginas de erro (§7, §9, catálogo §15); tela de validação com as quatro; kit passou a acionar a skill (AGENTS.md, planejar-tarefa, verificar-e-entregar, templates/plan.md).
- **Verificado:** C1–C5 (navegador claro/escuro/375 px, console limpo; checar_mudancas e checar_estado OK).
- **Decidido:** D1–D4.
- **Aprendizado levado ao kit (só no encerramento):** depurar-falha: nada novo (o defeito `.sel` foi achado medindo posições, que a skill já pede); proteger-sistema: nada novo (login de exemplo segue as regras já existentes: mensagem única de credencial e de recuperação); padrao-design-sistemas: 4 telas "coberta (derivada)", ícone âmbar de aviso, 2 linhas em "O que a prática mostrou"; verificar-e-entregar: inspecionar posição, não só captura.
- **Ficou para a próxima:** levar ao kit de origem `C:\Prompts` (D3, aguarda o usuário); telas ainda "a definir": dashboard, upload, wizard, notificações.

### 2026-12-24 — S01 (dashboard)

- **Feito:** commit 383a425 no branch `kit-proposta-padrao-design` (PLAN/STATE/CONSTRAINTS fora do commit, como o resto do repositório faz); painel inicial com indicadores padronizado na skill e na tela de validação.
- **Verificado:** C6 (navegador claro/escuro/375 px, hover, tabela equivalente, console limpo; validador de paleta PASS).
- **Decidido:** D5 (commit num branch novo, não no main; mesmo autor dos commits anteriores).
- **Aprendizado levado ao kit (só no encerramento):** depurar-falha: nada novo (achado olhando a captura e o CSS herdado); proteger-sistema: nada novo; padrao-design-sistemas: painel "coberta (derivada)", linha de prática sobre seletor genérico generalizada (classe repetida e regra global), linha nova sobre cor de gráfico; verificar-e-entregar: a checagem de seletor vazado cita também regra global.
- **Ficou para a próxima:** D3 (levar ao `C:\Prompts`); telas "a definir": upload, wizard, notificações.

### 2026-12-24 — S01 (Prompts → kit 2.0, upload, merge)

- **Feito:** comparado C:\Prompts com o kit-proposta (D6); trazidos `.gitattributes` e `.gitignore`; upload de arquivo padronizado na skill e na tela de validação; merge do branch no main pedido pelo usuário.
- **Verificado:** C7, C8.
- **Decidido:** D6; D3 respondida pelo usuário (o sentido é Prompts → kit-proposta).
- **Aprendizado levado ao kit (só no encerramento):** depurar-falha: nada novo; proteger-sistema: nada novo (upload seguiu a regra existente de validar no navegador e no servidor; testado nome com HTML); padrao-design-sistemas: upload "coberta (derivada)" com a ligação explícita à proteger-sistema.
- **Ficou para a próxima:** telas "a definir": assistente em etapas e lista de notificações.

### 2026-12-24 — S01 (controle no git, wizard, notificações)

- **Feito:** regra "arquivos de controle vão para o git" no AGENTS.md e no checador (com testes); assistente em etapas e lista de notificações na skill e na tela; setas dos indicadores corrigidas a pedido do usuário; commit incluindo PLAN/STATE/CONSTRAINTS; branch integrado apagado.
- **Verificado:** C9, C10, C11; teste_checar_estado 8/8 e teste_checar_mudancas OK.
- **Decidido:** D7 (corrige D5).
- **Aprendizado levado ao kit (só no encerramento):** depurar-falha: nada novo; proteger-sistema: nada novo; padrao-design-sistemas: wizard e notificações "coberta (derivada)" — catálogo sem telas "a definir"; regra e linha de prática das setas; kit: arquivos de controle versionados (regra + checador). Lição da sessão: conferir a origem de uma saída antes de concluir (a listagem de outra pasta foi lida como `.gitignore`).
- **Ficou para a próxima:** confrontar as regras "derivadas" com o Kan; decidir se o piso de texto sobe para 11 px.

### S01 (confronto com o Kan e piso de 11 px) — 2026-12-24 15:20
- **Feito:** li no GitHub o código do Kan (auth, 404, ApiUnavailableBanner, members, AttachmentUpload, ImportBoardsForm) e alinhei a skill e a tela: login com coluna de 320 px e erro abaixo do campo, 404 à esquerda e sem ícone, tabela sem caixa, banner de sistema vermelho fixo, anexo simples por clipe, wizard de 2 etapas sem indicador; erro de texto `red-600`/`red-400`. Piso de 11 px para texto funcional.
- **Verificado:** C12, C13 no navegador (claro e escuro), console limpo.
- **Decidido:** a fonte de verdade é o código do Kan no GitHub, não o container (pedido do usuário).
- **Ficou para a próxima:** conferir no Kan os componentes Button e Input e o painel inicial (sem modelo no Kan).

### S01 (status, erros, Button/Input e fechamento) — 2026-12-24 15:46
- **Feito:** status da tabela com ponto de cor e código do erro como fundo centralizado (pedidos do usuário, marcados como decisão diferente do Kan); Button e Input lidos no código do Kan e registrados na skill; botão vermelho removido da tela (contradizia a skill). Commits fe1690a e b46059e.
- **Verificado:** navegador claro/escuro, console limpo; checar_estado e checar_mudancas OK.
- **Decidido:** onde a skill vai além do Kan (erro com ring, desabilitado esmaecido, olho da senha no Tab), a regra diz "regra nossa".
- **Aprendizado levado ao kit:** padrao-design-sistemas: duas linhas em "O que a prática mostrou" (procurar na tela o que a skill proíbe; registrar decisão do usuário diferente da referência). depurar-falha: nada novo (nenhuma falha de causa oculta). proteger-sistema: nada novo (a única brecha vista, olho da senha fora do Tab, é de acessibilidade e entrou na skill de padrão). Kit: nada novo além do que já entrou nesta sessão.
- **Ficou para a próxima:** levar o kit-proposta ao kit de origem `C:\Prompts` (D3, aguarda o usuário); formulário de página inteira segue "parcial" no catálogo; painel, notificações, 500/403 e extras da tabela seguem derivados (sem modelo no Kan); push do main.

### S01 (auditoria do kit e formulário longo) — 2026-12-24 16:00
- **Feito:** auditoria do kit-proposta. Desconexos achados e corrigidos: (1) a skill de padrão ficava fora de `.claude/skills/` e sem `plugin.json` (não instalável como as outras) — movida para `.claude/skills/6-Padrao de design/`; (2) CLAUDE.md não a listava; (3) o protocolo mandava revisar tela só contra `DESIGN.md`; (4) o prompt de delegação de tela não levava as regras da skill ao subagente; (5) executar-tarefa não citava a skill; (6) a skill ainda apontava o container como referência (o usuário trocou pelo código no GitHub). Formulário de página inteira passou de "parcial" a "coberta (derivada)".
- **Verificado:** C16, C17; checar_estado e teste_checar_estado OK; navegador claro/escuro.
- **Sem lacuna:** `IMPROVEMENT_LEDGER.md` só nasce no modo multiagente; `PRODUCT.md`/`DESIGN.md` nascem no planejamento de projeto com tela (planejar-tarefa).
- **Ficou para a próxima:** catálogo sem itens "parcial" ou "a definir"; próximas telas só quando um projeto pedir.

### S01 (calendário do Kan) — 2026-12-24 16:07
- **Feito:** a skill só tratava a visão de listas; li `ViewToggle.tsx` e `CalendarView.tsx` do Kan e registrei o alternador Listas/Calendário (visão no endereço) e o calendário do mês (sem semana; só itens com data; até 3 por dia + "+N mais"; arrastar muda a data; celular com pontos e lista do dia). Regras nossas além do Kan: `aria-pressed`, "+N mais" como botão, mudar data pelo menu (arraste não funciona por teclado). Na tela de validação, corrigi duas causas antigas de rolagem lateral em 375 px (texto oculto escapando do quadro; abas de configurações).
- **Verificado:** C18 no navegador (claro, escuro, mês seguinte e "Hoje"; 375 px sem rolagem lateral, medido por script).
- **Não verificado:** a tela mostra a grade compacta do celular, mas não o painel da lista do dia; a captura em 375 px saiu cinza (limitação da prévia), conferi por medidas.

### S01 (lista do dia no calendário) — 2026-12-24 16:11
- **Feito:** abaixo de 1024 px o calendário da tela de validação agora tem dia selecionável (clique, Enter ou Espaço), um ponto por item e o painel da lista do dia (data por extenso, "Adicionar", itens ou "Nenhum item nesta data"). Achado no caminho: o quadro da visão de listas aparecia junto com o calendário porque `display:flex` vencia o atributo `hidden` — corrigido com `[hidden]{display:none!important}`.
- **Verificado:** navegador claro/escuro em 686 px; seleção de dia com e sem itens; 375 px sem rolagem lateral; em 1280 px o painel some e os itens voltam para dentro do dia.
- **Aprendizado levado ao kit:** padrao-design-sistemas: a linha de CSS à mão passou a citar `hidden` vencido por `display` e `sr-only` escapando de área rolável (as duas causas desta rodada); depurar-falha e proteger-sistema: nada novo.

### 2026-12-24 — S02 (modo leve, caminhos citados, orçamento)
- **Feito:** a pedido do usuário, as três mudanças de maior retorno da avaliação do kit: modo leve para pedidos só de leitura (AGENTS.md); checador acusa arquivo citado em "Arquivos do projeto" que não existe; orçamento de tamanho dos arquivos do kit conferido pelo checador.
- **Verificado:** C19, C20, C21; teste_checar_estado 12/12; checar_estado OK.
- **Decidido:** tetos com folga sobre o tamanho de hoje; subir o teto é decisão do usuário.
- **Ficou para a próxima:** levar ao kit de origem `C:\Prompts`; commit e push aguardam o usuário.
- **Versões (16:52):** a pedido do usuário, tags no GitHub: `v1.0` no commit a6f78bf (raiz de `C:\Prompts`, intocada desde então, congelada por D8) e `v2.0` no kit-proposta. Nada vai mais ao kit de origem.

### 2026-12-24 — S02 (avaliação do Codex)
- **Feito:** os cinco itens priorizados da avaliação do Codex: checagem de commit/push declarados; pacote em `kit/` separado da oficina e do `exemplo/`; AGENTS.md enxuto, evolução do kit em `kit/EVOLUIR_KIT.md` e consulta rápida no protocolo; modo curto; exemplo e tabela dos checadores no README.
- **Verificado:** C22–C26; teste_checar_estado 19/19, teste_checar_mudancas 40/40; pacote provado numa pasta vazia.
- **Decidido:** D9; tetos do AGENTS (20 mil) e do EVOLUIR_KIT (5 mil).
- **Não verificado:** plugins instalados a partir do caminho antigo `kit-proposta/.claude/skills` (a leitura da pasta de plugins foi bloqueada).
- **Ficou para a próxima:** commit, push e tag `v2.1` (a `v2.0` aponta para o layout antigo) aguardam o usuário.

### 2026-12-24 — S02 (segunda revisão: imposição)
- **Feito:** hook de pre-commit (`kit/tools/instalar_hook.py`, `--pre-commit` no checar_estado); detecção de texto corrompido unificada; histórico das checagens com resumo; README e AGENTS atualizados.
- **Verificado:** C27–C30; teste_checar_estado 24/24; teste_checar_mudancas 40/40.
- **Decidido:** D10.
- **Achado no caminho:** no Windows, `python3` pode ser o atalho da loja, que não executa nada; o hook agora usa o Python que o instalou e testa os outros antes de usar.
- **Ficou para a próxima:** instalar o hook na oficina, commit e push aguardam o usuário.
- **Fechamento:** hook instalado na oficina a pedido do usuário; commit, push e tag `v2.2`.
- **Log no fechamento:** `--metrica` no checar_estado, linha no Diário pedida pelo AGENTS e pelo template, aviso se a sessão fechar sem ela (3 testes; 27/27).
- **Métrica:** 7 checagens nesta sessão, 3 com erro, 0 commit(s) barrado(s) pelo hook; onde mais errou: PLAN.md (2), STATE.md (1).

### 2026-12-24 — S02 (terceira revisão)
- **Feito:** `kit/tools/iniciar_projeto.py` (sem perguntas interativas); conselheiro e Discovery em somente leitura por meio técnico; métrica do Ledger no `--metrica`; AGENTS e README atualizados.
- **Verificado:** C31–C33; teste_checar_estado 30/30.
- **Não adotado da revisão:** checkpoint semiautomático pelo hook (a próxima ação não sai do diff, e o checador confere mas não escreve); checador de contratos (depende da linguagem); painel HTML (o `--resumo` cobre).
- **Atenção:** AGENTS.md com 19.997 de 20.000 caracteres; a próxima regra exige juntar ou tirar outra.
- **Ficou para a próxima:** commit e push aguardam o usuário.
- **Teto:** o usuário autorizou subir o orçamento do AGENTS.md para 24 mil (D11).

### 2026-12-24 — S02 (quarta revisão: mercado)
- **Feito:** skill de design dividida em núcleo e `references/`; AGENTS.md enxuto (detalhe para planejar, executar, verificar e protocolo §0.1/§3); `templates/ci-github.yml`; `tools/instalar_skills.py`; README, EVOLUIR_KIT e delegação atualizados.
- **Verificado:** C34–C37; teste_checar_estado 35/35, teste_checar_mudancas 40/40; revisão independente do enxugamento (subagente novo, só leitura).
- **Achados no caminho:** checagem de push dava ERRO falso no CI (sem upstream); `instalar_skills.py` escrevia em cp1252 no Windows (pego pelo teste).
- **Não adotado da revisão:** checador que escreve o estado (julgamento, não automação); instalador `npx`/marketplace e tradução (fora do público atual).
- **Ficou para a próxima:** medir o efeito real num projeto (trabalho à parte); checador de regra duplicada entre arquivos do kit; conferir os plugins instalados do caminho antigo; commit e push aguardam o usuário.

### 2026-12-24 — S02 (checador de regra duplicada)
- **Feito:** aviso de regra duplicada no `checar_estado.py`; EVOLUIR_KIT e README citam a checagem; repetição no topo das duas referências de design removida.
- **Verificado:** C38; teste_checar_estado 40/40, teste_checar_mudancas 40/40.
- **Decidido:** compara só o que se lê junto (núcleo entre si; cada skill com as suas referências), porque skills e prompts de delegação repetem regras de propósito; é AVISO e só pega frase parecida, não a mesma regra com outras palavras.
- **Ficou para a próxima:** medir o efeito real num projeto (trabalho à parte); conferir os plugins instalados do caminho antigo (leitura bloqueada); rodar o CI de exemplo no GitHub Actions de verdade.
- **Métrica:** 31 checagens nesta sessão, 15 com erro, 0 commit(s) barrado(s) pelo hook; onde mais errou: STATE.md (13), PLAN.md (2).

### 2026-12-24 — S02 (CI ligado e v2.4)
- **Feito:** CI ligado neste repositório (`.github/workflows/kit.yml`, a pedido do usuário); modelo com permissão só de leitura, nome de branch passado por variável e ações na v7; README aponta para a `v2.4`.
- **Verificado:** C39. O caminho de PR foi provado no clone, não com um PR aberto no GitHub.
- **Achado no caminho:** a primeira versão da prova reprovava até o caso limpo (o extrator não gerava os passos); prova de reprovação precisa também do caso que passa.
- **Ficou para a próxima:** medir o efeito real num projeto (trabalho à parte); conferir os plugins instalados do caminho antigo (leitura bloqueada).
- **Métrica:** 35 checagens nesta sessão, 15 com erro, 0 commit(s) barrado(s) pelo hook; onde mais errou: STATE.md (13), PLAN.md (2).

### 2026-12-24 — S02 (três lições levadas ao kit)
- **Feito:** a pedido do usuário, três lições desta sessão entraram no kit; memória do agente atualizada com a versão e o que está em aberto.
- **verificar-e-entregar:** toda checagem se prova com o caso limpo passando e o ruim falhando.
- **proteger-sistema:** texto de fora não entra direto em script de CI.
- **EVOLUIR_KIT:** regra encurtada ou movida é comparada uma a uma por quem não participou.
- **depurar-falha e padrao-design-sistemas:** nada novo; nenhum defeito de sistema nem tela nesta rodada.
- **Verificado:** C40.
- **Ficou para a próxima:** medir o efeito real num projeto (trabalho à parte); instalar na conta do usuário as 3 skills que faltam; testar o CI com um PR aberto; commit aguarda o usuário.
- **Métrica:** 38 checagens nesta sessão, 15 com erro, 0 commit(s) barrado(s) pelo hook; onde mais errou: STATE.md (13), PLAN.md (2).
- **Depois:** o usuário pediu commit e push das três lições; sem tag nova.
- **Versão:** o usuário pediu a `v2.5`, com as três lições; o README passou a apontar para ela. CI verde no `66040b7` (execução 51680200189).

### 2026-12-24 — S02 (medição: dois sistemas feitos com o kit)
- **Pedido:** pasta `medição` com "1 simples" (sistema pequeno, modo simples) e "2 multi" (mais robusto, SQLite, protocolos de backend, banco, API, front e segurança), ambos em TypeScript; em sprints, sempre kit → desenvolve e corrige → aprende → próxima.
- **Decidido:** D12 a D15.

### 2026-12-25 — S02 (medição encerrada)
- **Feito:** quatro sprints de `medição/2 multi`; conclusões e custo em `medição/LEIA.md`.
- **Verificado:** C41 a C44.
- **Kit:** aviso de campo numérico e contagem de arquivos conferidos em `checar_mudancas.py`; lições de número em português, envio em pedaços, senha esquecida, cópia de segurança, decisão como lição e custo fixo por instância.
- **Decidido:** D16.
- **Ficou para a próxima:** comparar outros modelos na execução; as 3 skills que faltam na conta; CI com PR aberto; commit aguarda o usuário.
- **Métrica:** 59 checagens nesta sessão, 15 com erro, 0 commit(s) barrado(s) pelo hook; onde mais errou: STATE.md (13), PLAN.md (2).

### 2026-12-25 — S02 (pendências da medição)
- **Feito:** a pedido do usuário, commit local da medição (`c035869`); o checador acusa Autor igual a Executor e Executor igual a Revisor; IMP-036 a IMP-038 pelo Qoder; CI provado com PR real; 16 pastas de teste apagadas do Temp.
- **Verificado:** suíte do checador com casos ruins falhando e limpos passando; R7 PASS no navegador; no GitHub, o PR 1 foi barrado com um teste pulado (execução 51738214029) e passou sem ele (51738303519), depois fechado sem mesclar e com o ramo apagado.
- **Kit:** lição "resposta perdida não é recusa" em executar-tarefa.
- **Ficou para a próxima:** as 3 skills que faltam na conta (o usuário deixou de fora); push aguarda o usuário.
- **Métrica:** 64 checagens nesta sessão, 15 com erro, 0 commit(s) barrado(s) pelo hook; onde mais errou: STATE.md (13), PLAN.md (2).
- **Depois:** o usuário pediu o segundo commit (`fe54bcd`) e o push dos dois; CI verde no `fe54bcd` (execução 51787653989).
- **Versão:** o usuário pediu a `v2.6`, com o que a medição ensinou e o checador de papéis; o README passou a apontar para ela.
- **Depois da `v2.6`:** a pedido do usuário, `delegation-prompts.md` passou a pedir os casos de falha em cada delegação (dois dos três ajustes do Qoder voltaram por casos que faltavam no pedido). O usuário pediu commit e push, sem tag nova.
- **Versão:** o usuário pediu a `v2.7`, com a lição dos casos de falha; o README passou a apontar para ela. CI verde no `9070671` (execução 51788764584).

### 2026-12-25 — S02 (skill de QA)
- **Pedido:** ver que área da esteira o kit não cobria; depois, criar a skill `testar-sistema`.
- **Feito:** skill nova com risco, casos, tipo de teste, prova, execução, tela e quando parar; 18 lições vieram da `verificar-e-entregar`, que caiu de 14.081 para 7.868 caracteres. Ligada em AGENTS, CLAUDE, EVOLUIR_KIT, modelos, planejar e executar.
- **Decidido:** D17.
- **Verificado:** C45. A comparação foi feita por quem moveu as regras, não por outro agente.
- **Ficou para a próxima:** usar a skill num projeto; publicar e operar; protocolos por área como modelos. O usuário pediu commit e push, sem tag.
- **Métrica:** 72 checagens nesta sessão, 15 com erro, 0 commit(s) barrado(s) pelo hook; onde mais errou: STATE.md (13), PLAN.md (2).

### 2026-12-25 — S02 (protocolos por área)
- **Feito:** a pedido do usuário, `templates/protocolos/` com backend, banco, API, front e segurança, tirados da medição; ligados em AGENTS, planejar, executar, verificar e no prompt de Execução. O de front ganhou a lição da resposta perdida.
- **Decidido:** D18.
- **Verificado:** C46.
- **Ficou para a próxima:** usar os modelos num projeto, de preferência com outro banco; publicar e operar. O usuário pediu commit e push, sem tag.
- **Métrica:** 75 checagens nesta sessão, 15 com erro, 0 commit(s) barrado(s) pelo hook; onde mais errou: STATE.md (13), PLAN.md (2).
- **Versão:** o usuário pediu a `v2.8`, com a skill `testar-sistema` e os protocolos por área; o README passou a apontar para ela. CI verde no `f941159` (execução 51847570641).

### 2026-12-25 — S02 (requisitos, dados e publicação)
- **Pedido:** criar `levantar-requisitos` e as outras que tivessem relevância real.
- **Feito:** as três skills, ligadas em AGENTS, CLAUDE, EVOLUIR_KIT, planejar, verificar, modelo de plano e README.
- **Por quê:** requisitos e dados têm caso em projeto real (importação entendida como lote quando era registro a registro; arquivo em outra codificação; desfazer carga). Publicar não tem caso nosso: foi escrita por conhecimento geral.
- **Decidido:** D19.
- **Verificado:** C47.
- **Ficou para a próxima:** usar as três num projeto. O usuário pediu commit e push, sem tag.
- **Métrica:** 79 checagens nesta sessão, 15 com erro, 0 commit(s) barrado(s) pelo hook; onde mais errou: STATE.md (13), PLAN.md (2).
- **Versão:** o usuário pediu a `v2.9`, com as três skills novas; o README passou a apontar para ela. CI verde no `4edc51f` (execução 51849218381).
### 2026-12-25 — S03
- **Pedido:** evoluir o sistema do modo multiagente o bastante para usar as 10 skills e levantar a concordância; no caminho, o usuário apontou falta de cor e páginas de erro fora do padrão, e pediu análise mais assertiva do não uso.
- **Feito:** S06 do Estoque; `medição/CONCORDANCIA.md`; regra `padrao-de-tela` no checador; peças em `telas.md` e `componentes.md`; ajustes em planejar, executar, verificar, testar, dados, requisitos, publicar, protocolo, prompts de delegação, modelo de front e EVOLUIR_KIT.
- **Decidido:** D20.
- **Verificado:** C48.
- **Skills no fechamento:** depurar-falha e proteger-sistema, nada novo (nenhuma brecha; a causa provada desta sessão virou checador). Design, testar, dados, requisitos e publicar: ver CONCORDANCIA.
- **Ficou para a próxima:** homologação do Estoque pelo usuário; usar a trava num projeto novo. Sem commit: não foi pedido.
- **Métrica:** 83 checagens nesta sessão, 15 com erro, 0 commit(s) barrado(s) pelo hook; onde mais errou: STATE.md (13), PLAN.md (2).
- **Correção da métrica:** a linha acima foi tirada antes de abrir a S03 e soma a S02. A da S03, até aqui: 1 checagens nesta sessão, 0 com erro, 0 commit(s) barrado(s) pelo hook; onde mais errou: nenhum.
- **Depois:** a trava deixava passar `DESIGN.md` que não cita a skill (corrigido, com teste) e as listas de peças tinham sete esquecidas, achadas pelo Qoder (corrigido).
- **Ajuste pedido pelo usuário (20:34):** `telas.md` e o exemplo da skill de design com o número das páginas de erro três vezes maior.
- 2026-12-25 S03: skill padrao-design-sistemas ganha regra de barra de medida relativa (§9) e dois itens no checklist (§14: lugar do componente, larguras distintas), vindos da homologação do Estoque.
