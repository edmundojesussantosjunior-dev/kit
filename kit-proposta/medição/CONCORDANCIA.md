# Concordância das skills

O que aconteceu quando o Estoque passou pelas 10 skills numa sessão só (S06, 25/12/2026): importação de planilha, previsão de reposição, tela Início, cor, páginas de erro e operação. "Concorda" quer dizer que a skill serviu como está escrita e não brigou com outra.

## Resultado

| Skill | Onde foi usada | Concorda? | O que falhou ou faltou | O que mudou no kit |
|---|---|---|---|---|
| `levantar-requisitos` | regras da importação e da reposição (D13, D14), roteiro de homologação | Sim | não dizia em que arquivo fica o roteiro | `HOMOLOGACAO.md`, com a situação do aceite no fim |
| `planejar-tarefa` | etapas 13 a 30, critérios C8 a C13 | Em parte | mandava resumir o padrão de design no `DESIGN.md`, e o resumo perdia telas sem avisar | tabelas "Onde a cor aparece" e "Padrão por tela" |
| `executar-tarefa` | todas as frentes | Em parte | aceitava o `DESIGN.md` no lugar da skill de design | abrir a seção da tela e cumprir cada peça |
| `tratar-dados` | importação e desfazer | Em parte | "voltar atrás" batia com a regra BD5, de histórico que não se apaga; carga grande batia com o limite da API | desfazer lança o contrário e arquiva; carga em blocos com chave própria |
| `proteger-sistema` | recusa de campo desconhecido, limites, dono do registro | Sim | nada novo | nada |
| `padrao-design-sistemas` | todas as telas | **Não** | o princípio "monocromático" apagou a cor; as páginas de erro tinham seção e ninguém a leu | cor nos pontos certos; lista de **peças** por seção; checador que cobra cada peça |
| `testar-sistema` | testes ocultos, provas das revisões | Sim | medida de tempo dentro da suíte oscila; comparar arquivos grandes estourou a memória; teste que remonta a regra do servidor repete o engano | três lições novas |
| `depurar-falha` | causa dos dois desvios de design, 11 testes caindo juntos | Sim | nada novo | nada |
| `verificar-e-entregar` | conferência no navegador | Em parte | comparava a tela com o `DESIGN.md`, que é o resumo de quem fez | comparar com a seção da skill e abrir as telas que ninguém visita |
| `publicar-e-operar` | `OPERACAO.md` e ensaio com a versão publicada | Em parte | dizia que a versão anterior ignora tabela a mais; a regra BD2 faz o programa recusar o banco mais novo | a volta inclui o banco de antes; mensagem do manual copiada do código; teste de movimento só no ensaio |

## Onde uma skill contrariava outra

1. **Publicar × protocolo de banco (BD2):** voltar só o programa não funciona. Provado no ensaio.
2. **Tratar dados × protocolo de banco (BD5):** desfazer não pode apagar histórico.
3. **Design × pedido do usuário:** "monocromático" contra um tema que tem cor.
4. **Planejar, executar e verificar × design:** as três mandavam olhar o `DESIGN.md`, e a skill de design não era lida depois do primeiro dia.

As quatro estão resolvidas no texto do kit.

## O que ficou operacional, com prova

- **Trava do padrão de tela:** acusou 27 faltas no Estoque; hoje acusa zero. Ela prova que a peça existe, não que ficou certa: com a trava em zero, a revisão ainda achou três desvios, e depois sete peças que as listas da própria skill tinham esquecido. Projeto que não segue a skill precisa dizer isso com uma decisão; só calar não passa. Sem `DESIGN.md`, ela não cobra nada.
- **Atualizar, voltar, cair e restaurar:** ensaiado com a versão publicada. Atualizar levou menos de 1 segundo; a versão antiga recusou o banco novo; o banco estragado foi recusado, e a cópia voltou com o saldo certo.
- **Conferir o banco com o sistema em uso:** gravando no meio da conferência e derrubando o sistema, o código antigo perdia as 5 gravações; o novo mantém as 5. O caso está na suíte. Sob carga (13.485 conferências contra 169 aberturas) o novo não recusou nenhuma; o antigo recusava cerca de 1 em 4 por banco ocupado.

## O que ainda não está provado

- **Homologação:** o roteiro existe, mas ninguém que usa o sistema o percorreu.
- **Operação por outra pessoa:** o manual foi revisado contra o código, e o ensaio foi feito por quem o escreveu.
- **Projeto sem sistema ou com outro banco:** as skills de dados e publicação só foram usadas aqui.

## Subagentes

| Executor | Como foi |
|---|---|
| Qoder | O mais confiável: quase tudo aceito na primeira entrega e as melhores revisões |
| DeepSeek gratuito | Bom, principalmente em revisão, até o limite gratuito acabar (erro 429) |
| Nemotron gratuito | Irregular: uma tela boa, uma entrega parcial, uma fora do tempo; também parou no limite |
| claude-omni | Rápido e bom em mudança pequena; em revisão aprova sem provar |

**Erro da coordenação:** os pedidos curtos de revisão deixaram de fora o que o modelo do kit já exige (evidência por critério e retirada de proteções). As duas revisões rasas vieram daí, e a conferência teve de ser refeita.
