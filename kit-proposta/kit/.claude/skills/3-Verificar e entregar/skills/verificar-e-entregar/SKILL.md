---
name: "verificar-e-entregar"
description: "Verifica o trabalho e monta a resposta final. Use antes de dar uma tarefa por concluída ou de entregar código, análise, documento ou resposta com fatos e números."
---

# /verificar-e-entregar — Checar antes de entregar

Confere o trabalho e monta a resposta final. Nada é entregue sem checagem: quem produziu tende a confiar no que fez, e a verificação existe para achar o erro antes do usuário. Ela reduz erros, mas não os elimina; por isso o que não foi verificado precisa ser dito.

## Quando usar

- Antes de dizer que uma tarefa está concluída
- Antes de entregar código, análise, documento, planilha ou página
- Antes de responder com fatos, números ou contas que o usuário vai usar

**Não usar quando:**
- O trabalho ainda está em andamento → use `/executar-tarefa`
- Falta decidir ou escrever os testes de um sistema → use `/testar-sistema`
- Falta entender o pedido ou planejar → use `/planejar-tarefa`

## Passo 1 — Verificar conforme o tipo de resultado

| Tipo de resultado | Como verificar |
| --- | --- |
| Fatos e números citados | Confira contra a fonte consultada |
| Contas | Rode o cálculo de novo, em código |
| Código | Rode os testes; para um bug, primeiro o teste que o reproduz. Em sistema, confira os Passos 4 a 7 de `/testar-sistema`: o teste foi visto falhar, o fluxo inteiro foi usado e o que ficou sem teste está dito |
| Correção de defeito | A causa está explicada, e o teste novo falha sem a correção e passa com ela (`/depurar-falha`) |
| Código com dados de fora, login, dados pessoais ou segredos | Tente o abuso numa cópia de teste, conforme o Passo 3 de `/proteger-sistema` |
| Dados importados, migrados ou resumidos | A prova dos totais do Passo 5 de `/tratar-dados` |
| Sistema publicado | A conferência no ar do Passo 3 de `/publicar-e-operar` |
| Documento ou planilha | Abra o arquivo final e leia como o usuário leria |
| Página ou visual | Olhe o resultado renderizado |
| Tela de sistema (trilha F) | Abra a tela renderizada (navegador ou screenshot) e compare com a **seção da skill de design**, peça por peça, e não só com o `DESIGN.md`, que é o resumo de quem fez; abra também as telas que ninguém visita (endereço que não existe, registro que não existe, sem permissão, servidor fora). Do `DESIGN.md`: só cores e tamanhos dos tokens, a cor que o tema promete **presente** em cada tela (falta de cor também é defeito), componentes do catálogo, alvos de 44 px, foco visível e estados de carregando, vazio e erro. Meça, não só olhe: base de cada botão igual à da caixa do campo ao lado (até 1 px) e nenhum campo ou botão mais largo que o seu conteúdo pede. Com `.claude/skills/6-Padrao de design/skills/padrao-design-sistemas/SKILL.md` no projeto: rode o checklist §14 dela, nos dois temas e em 375 px, e confira se a tela de validação mostra o padrão novo com os estados lado a lado. Seletor genérico que vaza para o componente novo (classe repetida como `.sel`, regra global como `svg{stroke}`) quebra o layout em silêncio: a cada componente novo, olhe a captura **e** inspecione a posição dos elementos |

## Passo 2 — Conferir critérios e pedido

Volte aos critérios de sucesso do plano e confira um por um. Releia também o pedido original: a resposta atende ao que foi pedido, no formato pedido?

Se uma checagem falhar, volte à execução, corrija e verifique de novo. Não marque como concluído o que está parcial ou com teste falhando.

Se o projeto tiver `CONSTRAINTS.md`, confira também a régua, que vale além dos critérios:

- rode `python tools/checar_mudancas.py` (com `--base <commit do início>` se já houve commits na tarefa). `ERRO` impede a entrega; `AVISO` vai para a resposta ao usuário; "NÃO PÔDE RODAR" não é aprovação;
- rode os comandos de "Limites com número" e "Medido hoje" previstos para este momento e compare com o limite;
- procure segredos no código (senha, token, chave) com os comandos do Passo 3 de `/proteger-sistema`: o checador só acusa os de formato conhecido.

Se o projeto tiver `protocolos/`, confira cada regra das áreas tocadas pelo que a coluna "Como verificar" manda. Regra que ninguém conferiu vai para o que não foi verificado.

Em trabalho de alto risco, passe a revisão para um agente separado, que não viu a produção, quando o ambiente permitir. Assim o trabalho não avalia a si mesmo.

O que a revisão deve cobrir, segundo o que a prática mostrou:

- **Teste prático, não só leitura.** Mande o revisor exercitar o caminho real (um servidor no sandbox, requisições de verdade) e também o caminho de erro forçado, como falha de escrita, cliente que desiste no meio ou requisições simultâneas.
- **Entrega parcial.** Se o executor parou no timebox com o código pronto mas sem testar, passe a verificação que faltou para o prompt do revisor, em vez de dividir a tarefa.
- **"Pronto" é o que o teste mostra.** O relatório de quem fez (gente, subagente ou você mesmo) é uma alegação. Confira com um teste escrito a partir do pedido, de preferência antes e sem mostrar a quem executa.
- **Clone novo antes de entregar.** Baixe o projeto do git em outra pasta e siga só o que o README manda: instalar, testar, abrir. A suíte passava na pasta de trabalho e falhava no clone, porque o git trocou o fim de linha. Pega também arquivo esquecido fora do commit e caminho da sua máquina.
- **Achado de revisor é hipótese.** Uma revisão adversária (quem não participou da entrega, só leitura) acha bem, mas também lista o que o código já trata ou o que não acontece no uso real. Abra cada trecho citado e confirme antes de mandar corrigir; escreva o teste que reproduz o defeito e veja-o falhar. Numa rodada, 3 de 7 achados caíram assim.
- **Código da coordenadora também passa por revisor.** O que você escreveu na integração (rotas, junções, desfazer) não tem revisor por padrão, e é onde aparecem os erros que ninguém procura: um desfazer que apagava filhos que não eram da operação só apareceu numa revisão curta e dirigida ("revise só estas mudanças").
- **Todos os arquivos pedidos mudaram?** Antes de rodar testes, confira no `git status` da cópia que cada arquivo do pedido foi tocado. Pedido com dois arquivos (componente e CSS) volta às vezes com um só, e o teste falha por um motivo que parece outro. Se o mesmo executor repete o esquecimento, mande um arquivo por pedido: com essa regra, quatro pedidos seguidos saíram certos de primeira.
- **Revisão visual por subagente.** Mande salvar os screenshots dentro do projeto, numa pasta ignorada pelo git (ex.: `.revisao/`), porque o harness pode bloquear leitura fora das pastas da sessão. E não proíba no prompt o próprio ambiente de teste (sandbox, banco descartável) de que o revisor precisa para ver a tela.
- **Conselheiro na revisão final.** Alguém que não participou, opinando sobre a onda inteira, acha riscos que as revisões item a item não veem, como concorrência entre requisições.

Se a raiz do projeto tiver `PLAN.md` e `STATE.md`, registre o resultado antes de responder:

- em `PLAN.md`, marque cada critério como `ATENDIDO` ou `FALHOU`, com a evidência (comando e saída, ou o que foi aberto e conferido), e as etapas verificadas como `VERIFICADA`;
- acrescente uma entrada ao Diário de `PLAN.md`: o que foi feito, verificado e decidido, e o que ficou para a próxima;
- reescreva `STATE.md` com o estado (`CONCLUÍDO`, ou a próxima ação se algo falhou) e o que não foi verificado.

Se você é um subagente em um protocolo multiagente, não edite esses arquivos: devolva o resultado no relatório.

## Passo 3 — Entregar

Se houver `PLAN.md`, preencha antes o §6 Entregas: o que foi entregue, onde está, como usar ou rodar, o que foi verificado e o que não foi.

Sistema para alguém usar leva o roteiro de homologação (Passo 6 de `/levantar-requisitos`). O aceite é do usuário; sem ele, diga "homologação pendente".

A entrega começa pelo resultado, não pelo relato do esforço. Monte a resposta final nesta ordem:

1. **O resultado**: o arquivo ou a resposta, com uma linha de contexto.
2. **As suposições** feitas e o que ficou de fora.
3. **O que não foi verificado**, se houver.
4. **Um próximo passo**, só quando existe um de verdade.
5. **As fontes**, quando o trabalho se apoiou em algo que dá para consultar.

Não recapitule o passo a passo: o progresso já foi mostrado durante o trabalho. Resposta de trabalho é curta; quando fica longa, é por conteúdo útil, não por ressalvas.

## Exemplo

Tarefa: "analise este CSV de vendas e diga quais produtos estão caindo".

- **Verificar**: refaça a soma total e confira dois produtos à mão contra as linhas do CSV.
- **Entregar**: a tabela dos produtos em queda, as suposições sobre "caindo" e período, e a oferta de refazer por volume.