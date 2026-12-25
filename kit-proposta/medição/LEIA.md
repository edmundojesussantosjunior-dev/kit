# Medição do kit em dois sistemas

Dois sistemas feitos do zero com o kit, para ver o que ele pega, o que deixa passar e quanto custa. Cada pasta tem a sua cópia do kit e os seus arquivos de controle.

- **`1 simples/`**: Gastos, controle de gastos no terminal, modo simples.
- **`2 multi/`**: Estoque, com SQLite, API, telas e perfis, modo multiagente. Protocolos em `2 multi/protocolos/`.

**O que esta medição não prova:** não há grupo de controle (o mesmo sistema feito sem o kit). Ela mostra o que aconteceu com o kit, não que o resultado seria pior sem ele.

## O ciclo de cada sprint

Passa pelo kit (plano e régua) → desenvolve → tenta quebrar e corrige → checadores e métrica → leva a lição ao kit → próxima sprint, já com o kit corrigido.

## 1 simples

| Sprint | Início e fim | Defeitos achados depois dos testes verdes | O que achou | Lição levada ao kit |
|---|---|---|---|---|
| S01: registrar e listar | 19:52 a 20:00 | 5: registro perdido com comandos simultâneos; quebra de linha e código de terminal forjando a listagem; mesma categoria duas vezes por forma do acento; descrição começando com "-5" recusada; id repetido vindo do arquivo | tentar quebrar, regra da skill de verificar | prova de corrida repetida e vista falhar sem a trava; caractere de controle em terminal e log |
| S02: resumo, mudar e apagar | 20:00 a 20:02 | 1: com 200 mil gastos, todo comando caía | regra "medir com base grande" | teste escrito junto com o código se prova por mutação |
| S03: exportar CSV | 20:02 a 20:03 | 0 | — | fórmula em CSV |

**Defeito do próprio kit:** copiado para um projeto novo, ele acusava 3 `ERRO` nos seus próprios arquivos no primeiro commit. Corrigido com teste.

**Não verificado:** o CSV não foi aberto numa planilha de verdade; só rodou no Windows; não houve revisor independente (o modo simples não tem).

## 2 multi

| Sprint | Início e fim | Defeitos achados depois da entrega | O que achou | Lição levada ao kit |
|---|---|---|---|---|
| S01: banco e regras | 20:07 a 20:51 | 9: ordem alfabética com acento; banco travado na primeira abertura simultânea; troca de senha sem limite de tentativas; sessão vencida que nunca sai; sessão que vence durante a troca; motivo com meio emoji; estorno em arquivado com outro código; dois testes de desempenho e três proteções que nenhum teste segurava | 5 pelos próprios executores, ao relatar o que viram fora do seu arquivo; 4 pelo revisor independente, quase todos por desfazer proteções numa cópia | teste sobre cópia não protege o original; texto em português se ordena com acento; limite de tentativas em todo lugar que confere senha |
| S02: API e segurança | 20:52 a 21:47 | 7: consulta de tentativas copiada no teste; recusa de envio grande que derrubava a conexão; recusa anterior à leitura do corpo com envio enorme (mantida e documentada); pedido malformado respondido pelo Node (mantido e documentado); cabeçalho `Expect` respondido fora do formato; criação de admin recusada que deixava banco vazio; três proteções sem teste | 4 pelos executores; 3 pelo revisor independente | limite de envio se responde no fim e se testa pela memória; o revisor escolhe as proteções que vai desfazer, mesmo que o autor já tenha feito as dele |
| S03: telas | 21:47 a 22:41 | 11: acesso inativado que voltava ao salvar tela antiga (contrato da coordenadora); tela travada com o armazenamento cheio; marca de conta antiga; duas abas em laço (criado por uma correção); foco perdido após conflito; anel de foco cortado; palavras partidas na tabela; nome antigo no menu; campos largos; tabela sem sinal de atualização; aviso repetido em duas telas | 9 pelos executores; 2 pelo revisor | edição do registro inteiro exige versão; correção em estado dividido se testa com os dois lados, e caso raro se reproduz antes; folga para o anel de foco e largura mínima de coluna |
| S04: busca geral, correções e revisão final | 22:41 a 02:09, com pausa das 23:05 às 01:52 pelo limite de uso | 15: "1.000" gravado como 1; envio picado que esgotava a memória; senha esquecida sem volta; `npm` barrado no PowerShell; erros de arquivo em inglês; caractere invisível no código do produto; mensagens sem ponto de milhar; três recusados com justificativa (código antigo com invisível, rajada que atrasa as rotas, arquivo órfão ao lado da cópia); saldo antigo na tela após queda; sessão encerrada sem explicação; aviso com duas instruções; banco cortado com erro em inglês; cópia de segurança de banco danificado dita pronta | 6 por três instâncias que usaram o sistema inteiro; 3 pelos executores; 6 pela revisão final | número digitado se lê no formato da pessoa, com aviso no checador; limite de envio vale também para a quantidade de pedaços; todo acesso precisa de volta para senha esquecida; decisão que evitou defeito também é lição; cópia de segurança se prova voltando; o checador diz quantos arquivos conferiu |

**Defeito do próprio kit (preparação, 20:04):** `iniciar_projeto.py --modo MULTIAGENTE` criava um Ledger que o checador reprovava com 2 `ERRO`. Nenhum teste cobria esse modo. Corrigido com teste.

**Erros da coordenadora, não do kit:** na S01, o teste oculto exigia um código de erro que o contrato não dizia; a skill de verificar já avisava disso, e a regra não foi seguida. Na S03, aprovei uma correção a partir de um relato que ninguém tinha reproduzido, e ela criou o laço entre duas abas. Na S04, aceitei por um instante um `OK` do checador comparado com o repositório errado, e mandei corrigir o IMP-033 à mesma instância que o achou, o que o protocolo proíbe; a revisão foi de outra, e passou.

## O que a medição mostrou

1. **Teste verde não encerrou nenhuma sprint do multi.** Todas tiveram defeito achado depois. O que mais achou foi usar o sistema como quem trabalha nele e desfazer proteções de propósito.
2. **O pior erro para o dia a dia passou por várias revisões.** "1.000" virava 1, e quem testou usou "1.500", que era recusado e escondia o defeito. Só apareceu quando alguém usou o sistema inteiro sem lista de itens.
3. **Lição que fica só no projeto se perde.** O sistema simples já tratava o ponto como milhar. Isso ficou no plano dele, e o segundo sistema repetiu o erro. O kit agora procura lições também nas decisões.
4. **Correção também cria defeito.** Uma delas abriu o laço entre abas; a revisão independente depois de cada correção se pagou.
5. **O kit também tinha defeitos.** Quatro só apareceram por ser usado de verdade: acusava a si mesmo, criava um Ledger inválido, dizia `OK` sem ter o que comparar e contava uma delegação a mais na métrica (nos Diários de `2 multi/`, tire uma de cada total). Um quinto foi corrigido depois: o checador não percebia quando a mesma instância acha e corrige um defeito.
6. **O modo multiagente é caro.** Foram 33 delegações na execução do multi, e o limite de 5 horas acabou no meio da revisão final. Para sistema pequeno, o modo simples bastou: 3 sprints em 11 minutos.

**Não verificado:** celular de verdade, leitor de tela, Linux e macOS; uso por várias pessoas em rede (o sistema só atende a própria máquina).

## Quanto custou

Somado do uso gravado em cada chamada, de 24/12 às 19:50 até 25/12 às 02:09. Os dólares são os preços da API do Claude Opus 5.6 em 25/12/2026 e servem só para comparar as partes: quem usa plano não paga isso, e o limite de 5 horas pode ser contado de outro jeito.

| | Coordenação | Execução | Revisão | Busca geral | Total |
|---|---|---|---|---|---|
| 1 simples (3 sprints) | 3,52 | — | — | — | **3,52** |
| 2 multi, S01 com preparo | 5,87 | 8,02 | 2,71 | — | **16,59** |
| 2 multi, S02 | 2,27 | 5,35 | 2,64 | — | **10,26** |
| 2 multi, S03 | 4,68 | 12,79 | 4,43 | — | **21,90** |
| 2 multi, S04 | 7,43 | 5,83 | 8,11 | 4,89 | **26,26** |
| **Total** | **23,76** (30%) | **31,99** (41%) | **17,88** (23%) | **4,89** (6%) | **78,53** |

São 112,6 milhões de tokens, 93% deles releitura de contexto em cache, que é barata por token e mesmo assim pesa 27% do custo. Foram 33 subagentes, a 1,66 em média.

**O que explica o gasto**

1. **80 mil tokens por subagente antes de começar.** É o contexto que o harness carrega: ferramentas, conectores, skills e instruções. Soma cerca de 14,6: 19% de tudo e 27% do que os subagentes gastaram.
2. **Sessão principal longa.** Cada passo da coordenação relê de 180 a 360 mil tokens.
3. **Correções em instâncias separadas.** Das 21 execuções, 12 foram para corrigir achados, e cada uma pagou o custo fixo.

**Onde economizar**

1. Execução em outro modelo (Qoder, claude-omni, opencode): mexe em até 41% do gasto. Primeira amostra abaixo.
2. Menos conectores e plugins ligados na sessão que delega: baixa o custo fixo de todos os subagentes.
3. Juntar correções pequenas da mesma parte num pedido só.
4. Uma sessão por sprint, retomada pelo `STATE.md`, em vez de uma sessão para as quatro.
5. Modo simples para sistema pequeno.

A revisão independente é a última que eu cortaria: custou 23% e achou o que os testes não pegavam.

## Primeira amostra com outro modelo (S05 do multi, 25/12)

Os três ajustes adiados foram ao Qoder: seis pedidos, um arquivo cada, em cópia isolada, com revisão no Claude.

- **Tempo:** de 12 a 81 segundos por pedido. Todos os diffs foram aplicados sem mudar uma linha.
- **Defeitos:** dois dos três ajustes voltaram da revisão (saldo antigo ao fechar durante o envio; aviso falso ao mudar o próprio papel). Nos dois, o Qoder fez o que foi pedido: o caso faltava no pedido, escrito pela coordenadora. Os testes passavam com os dois defeitos.
- **Custo:** o Qoder usa os créditos da conta dele, não medidos aqui. A coordenação e a revisão continuaram no Claude.
- **Limite:** são ajustes pequenos. Não diz como ele se sai numa parte inteira do sistema.
