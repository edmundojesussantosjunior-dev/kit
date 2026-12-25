# Protocolo de front

Vale para `web/`. A direção de arte é a skill `padrao-design-sistemas`; `DESIGN.md` traz os tokens e o catálogo tirados dela. TypeScript compilado por `npm run front`, sem framework e sem nada carregado de fora.

| ID | Regra | Como verificar |
|---|---|---|
| FR1 | `DESIGN.md` antes da primeira tela; cor, tamanho e raio só por variável dele | grep de cor solta em `web/` fora dos tokens |
| FR2 | Texto vindo da API entra por `textContent`; nada de `innerHTML`, `insertAdjacentHTML` nem estilo ou script embutido (a CSP barra) | `testes/protocolos.test.ts` + produto chamado `<img src=x onerror=alert(1)>` |
| FR3 | Toda chamada passa por `web/src/api.ts`; 401 `sem-sessao` leva à entrada, e `credenciais` aparece no formulário dela; mensagem do servidor aparece como veio | leitura + navegador |
| FR4 | Cada tela tem carregando, vazio, erro com "Tentar de novo" e sucesso | navegador, com resposta atrasada e com falha |
| FR5 | Erro fica junto do campo, ligado por `aria-describedby`, e o foco vai para ele; o que foi digitado não se perde | navegador |
| FR6 | Salvar desabilita o botão até responder; movimento leva `chave` criada ao **abrir** o formulário | clique duplo com resposta atrasada: um movimento |
| FR7 | Resposta atrasada de busca ou de tela anterior é descartada | navegador com atraso trocado |
| FR8 | Só teclado: tudo se alcança, foco visível, `Esc` fecha a janela e o foco volta para quem abriu (`<dialog>`) | navegador |
| FR9 | Tema claro e escuro, 1280 e 375 px sem rolagem lateral; alvo de toque de 44 px no celular | captura e medida |
| FR10 | O que a pessoa não pode fazer não aparece, mas quem manda é o servidor (SG7) | entrar como operador |
| FR11 | Número se digita e se mostra em português: `1.000` é mil. O que não for inteiro nesse formato é recusado junto do campo, sem enviar. Nada de `type="number"` com `Number()`: "1.000" vira 1 sem aviso | teste da leitura do número + navegador |
| FR12 | A cor do tema **aparece**. Toda tela tem ao menos um elemento de acento ou de estado além da moldura, na tabela "Onde a cor aparece" do `DESIGN.md`; componente com cor que a tela não tem é trocado por outro da tabela, não apagado. A cor nunca fala sozinha: o texto diz o mesmo | `testes/protocolos.test.ts` (cada tela do catálogo tem classe de cor, que existe no estilo e é usada no código) + captura nos dois temas |
| FR13 | Tela segue a seção da skill de design **peça por peça**: `DESIGN.md`, "Padrão por tela", diz o arquivo e a classe ou o texto de cada peça. Quem faz a tela lê a seção citada, não o resumo; divergir exige decisão no `PLAN.md` §3 | `python tools/checar_mudancas.py` + captura comparada com a seção |
