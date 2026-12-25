---
name: "testar-sistema"
description: "Decide o que testar num sistema e prova que o teste pega o defeito. Use ao definir os critérios de um sistema, ao escrever ou mudar código com regra, dado, API ou tela, ao montar ou revisar uma suíte de testes, e quando pedirem QA, plano de teste, casos de teste ou para tentar quebrar o sistema."
---

# /testar-sistema — Decidir o que testar e provar

Responde a duas perguntas: **o que pode quebrar aqui, e como eu provo que não quebrou?** Começa no plano, antes do código: caso de teste pensado depois tende a repetir o que o código já faz.

## Quando usar

- No plano: definir os casos de cada critério (Passos 1 e 2)
- Ao escrever ou mudar código com regra, dado, API ou tela (Passos 3 a 5)
- Ao revisar uma suíte que já existe, ou quando pedirem QA

**Não usar quando:**
- O resultado não é um sistema (análise, documento, planilha) → use `/verificar-e-entregar`
- Um teste falha e a causa não está provada → use `/depurar-falha`
- A mudança é só texto ou estilo, sem regra → confira o resultado e siga

## Passo 1 — Escolher por onde começar

Não dá para testar tudo. Liste o que a mudança toca e ordene pelo dano:

| Ordem | O que é | Exemplo |
| --- | --- | --- |
| 1 | Perde ou corrompe dado, erra dinheiro, abre acesso indevido, não tem volta | saldo, exclusão, permissão |
| 2 | Regra com conta, data, limite ou mudança de estado | desconto, vencimento, "só edita se aberto" |
| 3 | Junção entre partes | tela e API, API e banco, importação |
| 4 | Conforto | ordem de uma lista, texto de aviso |

Empate se resolve pela chance: vem antes o que é novo, complicado, mudou há pouco ou já quebrou. Não gaste teste com o que o framework garante nem com código que só repassa um valor.

## Passo 2 — Listar os casos de cada critério

Percorra a lista e escreva só os casos que se aplicam, no formato **dado X, quando Y, então Z**, com o valor exato esperado:

| Tipo de caso | Pergunta |
| --- | --- |
| Normal | O uso comum dá o resultado certo? |
| Limite | E um abaixo, exatamente no limite e um acima? |
| Entrada ruim | Vazio, ausente, formato errado, grande demais? |
| Repetição | Enviar duas vezes, nome que já existe? |
| Estado | O item já foi pago, arquivado ou apagado? |
| Permissão | Outra pessoa, outro papel, sem entrar? A ação sobre si mesmo? |
| Falha no meio | A resposta se perde, chega atrasada ou depois de fechar a janela? A gravação para na metade? |
| Ao mesmo tempo | Duas pessoas, duas abas, dois envios juntos? |
| Volume | Com a quantidade de dados que o uso real terá? |

Os casos das ordens 1 e 2 viram "Como verificar" do critério em `PLAN.md` §2. Se a resposta certa de um caso não está no pedido, é decisão de regra: pergunte ou registre a premissa, não deixe o código decidir. Ao delegar, os casos vão no pedido: quem executa cumpre o que está escrito.

## Passo 3 — Escolher o teste mais barato que pega o defeito

| O defeito está em | Teste |
| --- | --- |
| Conta, formato, validação | Função isolada: rápido, com muitos valores |
| Gravação, consulta, transação, migração | Com o banco de verdade, numa base descartável |
| Permissão, status, formato da resposta | Requisição à API no ar, sem passar pela tela |
| Fluxo, foco, teclado, resposta atrasada | Navegador, só nos caminhos principais |
| Lentidão | Base do tamanho esperado, com tempo medido |
| O que ninguém imaginou | Testador exploratório (Passo 6) |

Não simule justamente a parte que quer provar: banco simulado não mostra trava nem restrição. Use a ferramenta de teste que o projeto já tem; instalar outra exige pedido do usuário.

## Passo 4 — Escrever e provar o teste

Um teste confere o **resultado** (o que ficou gravado, o que a pessoa vê), não o caminho interno: assim ele sobrevive a uma refatoração. O nome diz a regra ("recusa saída maior que o saldo").

- **Teste o teste antes de mandar.** Rode o teste oculto contra o estado sem a mudança: ele deve falhar, e pelo motivo certo. Vale para toda checagem (script, hook, CI), sempre com os dois casos: o limpo passa **e** o ruim falha. Se o limpo também falha, a reprovação do ruim não prova nada: o defeito está na própria prova. Escreveu teste e código juntos e não viu o vermelho? Numa cópia, troque um ponto do código por vez (limite, ordem, arredondamento, compatibilidade), confira que a troca entrou e veja um teste falhar em cada uma; troca que passa mostra o teste que falta. Dados de teste não podem colidir com outras regras (um nome com dígitos casa com a busca por CPF; um rótulo genérico pega o campo de outra tela). Nos registros do projeto de origem, os testes da coordenadora erraram mais vezes que as entregas. Na contraprova (desfazer a mudança, recompilar e rodar), confira que o build rodou de verdade: um script que não existe, com a saída descartada, deixa a versão velha no ar, e a contraprova passa por engano. Contraprova que passa é sinal de que o teste não testa; nunca descarte a saída do build.
- **Teste sobre cópia não protege o original.** Um teste de desempenho examinava o SQL copiado dentro dele: com a consulta de verdade 30 vezes mais lenta, a suíte seguia verde. Faça o teste capturar o que o sistema executa. Para cada proteção do código (trava, limite, condição de dono), tire-a numa cópia: se nenhum teste cai, falta o teste. Quem revisa faz as suas: o autor teve 27 de 27 pegas, e o revisor achou outras 3 que passavam.
- **Teste oculto aceita o que o contrato permite.** Se o contrato diz "título com a contagem ao lado", o teste não pode exigir o título exato. Quando o teste falha numa entrega que cumpre o contrato, o erro é do teste.
- **Rápido e lento.** Em código que espera uma resposta, teste com ela imediata e com ela atrasada. Um teste só com atraso esconde o defeito do uso local, e um só imediato esconde a corrida. Corrida que passa uma vez não prova nada: 12 gravações juntas passaram e 40 perderam uma, com mensagem de sucesso. Faça cada participante repetir a gravação muitas vezes e veja o teste falhar sem a trava. Programa de terminal também corre contra si mesmo.
- **Regra que vale para o conjunto, dos dois lados.** "A posição não tem buracos" foi conferida na lista que recebeu o cartão, e a que o perdeu ficou com buraco. Quando algo muda de lugar ou é apagado, confira também de onde ele saiu.
- **Dados de teste que não se repetem.** Gerador de identificador único (CPF, e-mail, nome) precisa aguentar a suíte inteira, não só um teste isolado. Falha que só aparece na suíte completa costuma ser dado repetido ou estado herdado: ache a causa antes de culpar o sistema.
- **Cópia de segurança se prova voltando.** Estrague o arquivo de origem no meio, sem mudar o tamanho, e copie: com uma página danificada, o comando dizia "Cópia pronta" e saía com 0. A cópia se confere antes de ser anunciada, e o teste volta uma e usa o sistema.

## Passo 5 — Rodar

Teste vermelho se resolve na causa. Pular, apagar ou enfraquecer um teste fere o piso de `CONSTRAINTS.md` (P1) e é decisão do usuário.

- **Versão certa no ar.** Antes de olhar a tela, confirme que o servidor de teste usa o build atual. Não recompile nem edite testes enquanto a suíte roda.
- **Suíte completa no fim da onda.** Em cada item, rode os testes dele e os vizinhos; a suíte completa roda uma vez, com tudo integrado.
- **Suíte longa em partes paralelas.** Se a suíte inteira passa de alguns minutos, divida-a em partes independentes, cada uma com sua cópia de teste, porta e pasta temporária, rode-as juntas e some os resultados. Rode **todas** as partes sempre: paralelizar é para ir mais rápido, não para pular teste.
- **Teste que oscila.** Repita o teste isolado algumas vezes antes de concluir que algo regrediu. Se passar nas repetições, registre a oscilação em vez de esconder. Tempo medido no meio da suíte paralela oscila sempre: lá, use um teto folgado que só pegue o desastre, e meça a meta do critério com a máquina livre.
- **Regra repetida em dois lugares** (tela e servidor): o esperado do teste sai da função do servidor inteira, não de um pedaço remontado no teste. Remontado, ele repete o engano e passa.
- **Falhas em série podem ser memória.** Um teste comparou dois arquivos binários com `deepEqual`: ao achar a diferença, montar a mensagem gastou gigabytes e derrubou outros 11 testes. Compare binário por igualdade direta (`a.equals(b)`) ou por resumo. Vários executores e a suíte juntos numa máquina pequena dão o mesmo sintoma; rode a suíte sozinha antes de culpar o código.
- **Antes de culpar, olhe a evidência.** Quando um teste falha, abra o print, o log ou o diff e decida se o erro é da entrega, do teste ou da integração. Teste que conta elementos escondidos, procura texto parecido em outro lugar ou depende de dados de outros testes acusa a entrega errada.

## Passo 6 — Tela e uso real

- **Tela se confere usando.** Teste que procura um trecho no código-fonte prova que o texto está lá, não que a tela funciona: um chamado "abre com Enter" passava enquanto o Enter abria, salvava e fechava a janela. Percorra o fluxo no navegador com tecla e clique de verdade, inclusive só pelo teclado. O que ninguém exercitou fica como não verificado, mesmo com a suíte verde.
- **Tela se confere olhando.** Teste automatizado não vê botão marcado igual ao desmarcado, cor que escapou do tema nem impressão com controles. Depois de integrar mudança visual, abra no navegador automatizado e tire prints nos tamanhos de entrega (desktop e 375 px), nos temas que existirem e, se houver, na impressão; olhe cada print antes de declarar pronto. Espere o conteúdo carregar e as transições terminarem antes do print: print em branco ou com cor no meio da transição é erro do print, não da entrega. Depois de recompilar, recrie a cópia de teste antes do print, para não fotografar a versão velha.
- **Olhe a versão certa, na tela certa.** Servidor de teste costuma servir uma cópia do build: depois de compilar, atualize a cópia antes de olhar. Ferramenta que varre uma página só vê o que está aberto; abra a tela nova antes de varrer e diga o que ficou de fora.
- **Peças certas, junção errada.** Partes que passam sozinhas falham juntas: um formulário embutido dentro de outro formulário envia o de fora, um botão do contrato fica sem ninguém que o ligue, um tipo muda de forma entre duas entregas. Depois de integrar, teste o fluxo inteiro na tela e olhe a tela a olho nas larguras de uso; teste que só procura texto não vê estilo faltando.
- **Medida de tela com folga.** Tamanho renderizado sai fracionado (43,99 px para 44 px): um teste que falha por arredondamento é erro do teste, não da entrega. Confira o valor e dê folga de meio pixel, sem afrouxar o requisito.
- **Seletor que pega o elemento errado.** Um seletor por rótulo pode casar com outro elemento de mesmo nome (um grupo de botões com `aria-label` igual ao `<label>` da lista); prefira o papel (`getByRole('combobox', …)`).
- **Explorar depois de automatizar.** Teste automático só confere o que alguém previu. Numa entrega grande, peça a um testador exploratório que tente quebrar uma cópia de teste (prompt em `templates/delegation-prompts.md`, com três rodadas) ou percorra você mesmo a lista de tentativas dele.
- **Achado de testador exploratório se reproduz antes de corrigir.** Quem testa "como usuário curioso" acerta muito e também conclui errado (olhou a tela cedo demais, o localizador pegou o elemento errado). Reproduza cada achado com um script seu; o que não reproduz vai ao relatório como não confirmado, não vira correção.

## Passo 7 — Saber quando parar

Dá para parar quando:

- todo caso das ordens 1 e 2 tem um teste que você **viu falhar** pelo motivo certo;
- as junções tocadas foram exercitadas de ponta a ponta pelo menos uma vez;
- todo defeito corrigido deixou um teste;
- o que ficou sem teste está escrito, com o motivo.

Cobertura mostra o que **não** foi executado; não prova que o resto foi conferido. Use-a para achar buraco, não como meta.

## Exemplo

Critério: "cupom dá 10% em compras a partir de R$ 100,00, uma vez por cliente".

| Passo | O que acontece |
| --- | --- |
| Risco | Mexe com dinheiro: ordem 1 |
| Casos | R$ 99,99 sem desconto; R$ 100,00 paga R$ 90,00; R$ 100,05 mostra o arredondamento; cupom vencido; segundo uso recusado; dois envios juntos usam uma vez só |
| Regra que faltava | O pedido não diz se compra cancelada devolve o cupom: perguntar |
| Tipo | Conta na função; uso único com o banco de verdade |
| Prova | Trocar `>=` por `>` faz cair o teste de R$ 100,00; tirar a restrição do banco faz cair o de envios juntos |

## Registro e entrega

Com `PLAN.md` e `STATE.md` no projeto, os casos ficam em `PLAN.md` §2, com a evidência, e o que não foi testado vai para `STATE.md`. Subagente não edita esses arquivos: devolve no relatório.

Diga o que foi testado, o que falhou e **o que ficou sem teste**. A conferência final contra o pedido segue `/verificar-e-entregar`; os abusos de segurança, o Passo 3 de `/proteger-sistema`.
