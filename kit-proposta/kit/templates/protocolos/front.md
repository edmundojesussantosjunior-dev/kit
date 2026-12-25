# Protocolo de front

Vale para `<web/>`. O visual vem da skill `padrao-design-sistemas` e do `DESIGN.md`; aqui fica o comportamento das telas.

<!-- Ao copiar: troque tudo entre <…>, apague a regra que não se aplica e este comentário. -->

| ID | Regra | Como verificar |
|---|---|---|
| FR1 | `DESIGN.md` antes da primeira tela; cor, tamanho e raio só pelos tokens dele | procura de cor solta fora dos tokens |
| FR2 | Texto vindo da API entra pelo escape do framework ou por `textContent`; nada de HTML montado com texto, nem estilo ou script embutido | teste que procura `innerHTML` e parecidos + item chamado `<img src=x onerror=alert(1)>` |
| FR3 | Toda chamada passa por um arquivo só: `<web/src/api.ts>`. 401 `sem-sessao` leva à entrada e avisa que a última mudança precisa ser conferida; `credenciais` aparece no formulário dela; a mensagem do servidor aparece como veio | leitura + navegador |
| FR4 | Cada tela tem carregando, vazio, erro com "Tentar de novo" e sucesso | navegador, com resposta atrasada e com falha |
| FR5 | Erro fica junto do campo, ligado por `aria-describedby`, e o foco vai para ele; o que foi digitado não se perde | navegador |
| FR6 | Salvar desabilita o botão até responder. O que não pode repetir leva uma chave criada ao **abrir** o formulário. Se a resposta se perde, a tela busca o estado atual, mesmo com a janela já fechada | clique duplo com resposta atrasada: um registro só; queda de conexão depois do envio |
| FR7 | Resposta atrasada de busca ou de tela anterior é descartada | navegador com atraso trocado |
| FR8 | Só teclado: tudo se alcança, foco visível, `Esc` fecha a janela e o foco volta para quem abriu | navegador |
| FR9 | Tema claro e escuro, de `<1280>` a 375 px sem rolagem lateral; alvo de toque de 44 px no celular | captura e medida |
| FR10 | O que a pessoa não pode fazer não aparece, mas quem manda é o servidor (SG7) | entrar com cada papel |
| FR11 | Número se digita e se mostra em português: `1.000` é mil. O que não estiver nesse formato é recusado junto do campo, sem enviar | teste da leitura do número, com `1.000` e `1.500`, + navegador |
| FR12 | A cor do tema **aparece**: toda tela tem ao menos um elemento de acento ou de estado além da moldura, listado em "Onde a cor aparece" do `DESIGN.md`. Componente com cor que o sistema não tem é trocado por outro, não só apagado. A cor nunca fala sozinha | teste: cada tela do catálogo lista classes de cor, que existem no estilo e são usadas no código + captura nos dois temas |
| FR13 | Tela segue a seção da skill de design **peça por peça**: `DESIGN.md`, "Padrão por tela", diz o arquivo e a classe ou o texto de cada peça. Quem faz a tela lê a seção citada, não o resumo; divergir exige decisão no `PLAN.md` §3 | `python tools/checar_mudancas.py` + captura comparada com a seção |
