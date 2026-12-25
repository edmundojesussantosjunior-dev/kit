# Telas específicas

Referência da skill `padrao-design-sistemas` (§7). Leia o `SKILL.md` antes e, daqui, só a seção que vai usar.

**Peças** é a lista do que a tela precisa ter; o texto abaixo diz como cada uma é. No `DESIGN.md` do projeto, a tabela "Padrão por tela" tem uma linha por peça, com o arquivo e a classe ou o texto que a cumpre, ou `diverge (D<n>)` com o motivo. `tools/checar_mudancas.py` acusa seção esquecida, peça sem linha e classe que não está no arquivo citado. A lista traz o que toda tela do tipo tem; o que depende de uma função ("se houver", login social, vários arquivos) só está no texto: leia-o.

## Moldura e menu

*regras no `SKILL.md` §5 e §6*

**Peças:** nome do sistema com marca · item atual destacado · pessoa com avatar · tema e sair · recolher o menu · gaveta no celular

## Página comum e estados

*regras no `SKILL.md` §7; vale para toda tela que busca dados*

**Peças:** título à esquerda · ação principal à direita · carregando em blocos · vazio com ícone e frase · ação no vazio · falha com tentar de novo

## Detalhe de registro

*regras no `SKILL.md` §7*

**Peças:** caminho de volta · painel de atributos · ações do registro

## Janela e confirmação

*regras no `SKILL.md` §9 Modal*

**Peças:** título e fechar · rodapé com as ações à direita · confirmação com o verbo no botão

## Alternador de visão (Listas / Calendário)

**Peças:** alternador no cabeçalho · visão no endereço

*conferido com o Kan (`views/board/components/ViewToggle.tsx`)*
- No cabeçalho da tela de trabalho, junto às ações. Grupo `flex items-center gap-0.5 rounded-md border border-light-600 bg-light-50 p-0.5` (escuro `border-dark-600 bg-dark-50`).
- Botão `flex items-center gap-1.5 rounded-[5px] px-2.5 py-1.5 text-xs font-semibold transition-colors sm:px-3` com ícone 16 px: Listas `HiOutlineViewColumns`, Calendário `HiCalendarDays`. Ativo `bg-light-200 text-light-1000` (escuro `bg-dark-300 text-dark-1000`); inativo `text-light-900 hover:text-light-1000`. Abaixo de `sm`, só ícone (rótulo `hidden sm:inline`).
- A visão fica no endereço (`?view=calendar`), não no `localStorage`: recarregar ou compartilhar o link mantém a visão. *Regra nossa:* `aria-pressed` no botão ativo.

## Calendário (mês)

**Peças:** mês com anterior, próximo e hoje · dias da semana · grade do mês · itens no dia · lista do dia no celular

*conferido com o Kan (`views/board/components/CalendarView.tsx`)*
- Só visão de mês (não há semana). Mostra os itens **com data**; os sem data aparecem só na visão de listas. A semana começa no dia configurado no workspace (domingo, segunda ou sábado), com `date-fns` e o idioma do usuário.
- Cabeçalho `flex items-center justify-between border-b border-light-300 px-6 pb-4 md:px-8`: título `text-sm font-semibold text-light-1000` com `<time dateTime="2026-12">` ("dezembro 2026"); à direita, grupo `flex items-center rounded-md border border-light-300 bg-light-50` com anterior e próximo (`HiChevronLeft`/`HiChevronRight` 16 px, `flex h-8 w-9 items-center justify-center text-light-900 hover:bg-light-200`, `aria-label` "Mês anterior"/"Próximo mês") e "Hoje" (`px-3 py-1.5 text-xs font-semibold text-light-1000`) separados por `h-5 w-px bg-light-300`.
- Dias da semana: `grid grid-cols-7 gap-px border-b border-light-300 bg-light-300 text-center text-xs font-semibold text-light-900`, cada um `bg-light-100 py-2`; inicial no celular ("S"), abreviação a partir de `sm` ("seg").
- Grade (desktop, `lg`): `grid auto-rows-[minmax(7.5rem,1fr)] grid-cols-7 gap-px bg-light-300` — a linha entre os dias é o `gap-px`, sem borda por célula. Célula `flex flex-col overflow-hidden px-2 py-1.5`, do mês `bg-light-50`, fora do mês `bg-light-100`. Número `flex size-6 items-center justify-center rounded-full text-xs`, `text-light-950` (fora do mês `text-light-800`); **hoje** em círculo cheio `bg-light-1000 font-semibold text-light-50`. Escuro: `bg-dark-50`/`bg-dark-100`, linhas `bg-dark-300`, hoje `bg-dark-1000 text-dark-50`.
- Item no dia: `flex items-center gap-1.5 rounded-[4px] px-1 py-0.5 text-xs hover:bg-light-200` com ponto de 8 px da primeira etiqueta, título `truncate text-light-1000` e código do item `text-light-800` só em `xl`. Até **3 por dia**; depois, "+N mais" `px-1 text-xs text-light-800`. *Regra nossa:* "+N mais" é botão que abre a lista do dia (no Kan é só texto).
- Clicar no dia vazio abre "Novo item" com aquela data; arrastar um item para outro dia muda a data (destaque do destino `bg-light-200`; durante o arraste, cópia `bg-light-50 shadow-md`). *Regra nossa:* a data também muda pelo menu do item, porque o arraste não funciona por teclado.
- Celular e tablet (abaixo de `lg`): grade compacta `auto-rows-[minmax(3.5rem,1fr)]`, cada dia é um botão com o número e um ponto `size-1.5 rounded-full bg-light-800` por item (texto `sr-only` "3 itens"); o dia escolhido fica em círculo cheio. Abaixo, painel `border-t border-light-300 px-6 py-4` com a data por extenso `text-xs font-semibold text-light-900`, botão "Adicionar" e a lista do dia (`divide-y rounded-md border border-light-200`, itens `p-3 text-sm`); sem itens, "Nenhum item nesta data" `text-sm text-light-900`. Sem arraste no celular.

## Formulário de página inteira (cadastro longo)

**Peças:** link de volta · seções com título · rodapé de ações fixo · erro em cada campo · resumo do erro · aviso de alterações não salvas

*derivada: Configurações + Modal (o Kan não tem cadastro longo)*
- Use para mais de ~8 campos ou quando o registro precisa de endereço próprio (novo cliente, editar contrato). Até ~8 campos: modal (§9).
- Página no container de 1100 px; acima do H1, link de volta `text-xs text-light-900 hover:text-light-1000` com `HiArrowLeft` 14 px ("Clientes"). Formulário `max-w-[640px]`.
- Seções `divide-y divide-light-300 dark:divide-dark-300`, cada uma `py-6`: título `text-sm font-semibold` + descrição `text-xs text-light-900` acima; campos em `grid gap-4 sm:grid-cols-2` (curtos lado a lado, longos `sm:col-span-2`). Rótulo e erro como no §8. Marque os opcionais com "(opcional)" `font-normal text-light-900`, não os obrigatórios com asterisco.
- Rodapé de ações `sticky bottom-0 flex items-center justify-end gap-2 border-t border-light-300 bg-light-50/95 py-3 backdrop-blur` (escuro `border-dark-300 bg-dark-50/95`): "Cancelar" secundário + primário com o verbo ("Salvar cliente"), com spinner no envio. O primário só fica desabilitado durante o envio, nunca por campo inválido.
- Enviar com erro: cada campo mostra o seu, o foco vai para o primeiro com erro e um alerta em linha de erro no topo do formulário resume ("Corrija 2 campos").
- Alterações não salvas: com mudanças, o rodapé mostra à esquerda "Alterações não salvas" `mr-auto text-xs text-light-900`; sair por Cancelar ou pelo link de volta abre confirmação ("Descartar alterações?" — "Continuar editando" secundário + "Descartar" primário); fechar a aba usa `beforeunload`.
- Celular: uma coluna; rodapé fixo com os dois botões `flex-1`.

## Autenticação (login, cadastro, recuperar senha)

**Peças:** fundo em gradiente · nome do sistema · título · mostrar senha · erro abaixo do campo · botão na largura toda · recuperar senha

*conferida com o Kan (`views/auth`, `components/AuthForm.tsx`)*
- Tela sem sidebar. `main` com fundo de gradiente sutil (`auth-gradient`), `flex min-h-screen flex-col items-center px-5 pt-20 pb-10 sm:justify-center sm:pt-10`; coluna `w-full max-w-[320px]`.
- Topo: nome do sistema `mb-8 block text-center text-sm font-bold tracking-tight text-light-1000`; título `mb-8 text-center text-xl font-semibold tracking-tight text-light-1000` ("Bem-vindo de volta", "Esqueceu a senha?", "Criar conta"). Sem subtítulo.
- Formulário `space-y-5`: botões sociais `space-y-2`, cada um `fullWidth` com ícone à esquerda ("Continuar com Google"); separador `mb-5 flex w-full items-center gap-3` com linhas `h-px w-full bg-light-400 dark:bg-dark-300` e "ou" em `text-xs text-light-900`; depois os campos (placeholder "Digite seu e-mail").
- Campo de senha com o botão de mostrar (`SKILL.md` §8).
- "Esqueceu a senha?" fica **abaixo** do campo de senha, à direita: `mt-2 flex justify-end` > `text-xs text-light-900 hover:text-light-1000`.
- Erros **abaixo do campo**: `mt-2 text-xs text-red-600 dark:text-red-400`; erro do formulário (credencial) usa a mesma classe, abaixo dos campos. *Regra nossa, além do Kan:* mensagem única "E-mail ou senha incorretos" — nunca dizer qual dos dois errou.
- Ação: `mt-4`, botão `fullWidth` com spinner (`isLoading`); no login, variante **secundária** ("Continuar com e-mail"); em recuperar senha, primária ("Enviar link"). Sucesso de login vai para toast.
- Rodapé `mt-8 text-center text-xs text-light-900`: "Não tem conta?" + link `font-medium text-light-1000 hover:underline` ("Criar conta"; em recuperar: "Lembrou a senha? Entrar").
- Enviado (recuperar senha, link mágico): o título vira "Verifique seu e-mail" e o formulário vira um parágrafo `text-center text-sm text-light-900`. *Regra nossa:* o texto é o mesmo exista ou não a conta.

## Páginas de erro (404, 500, sem permissão)

**Peças:** código como fundo · código para leitor de tela · título · frase · ação primária · ação secundária · código de referência na 500

*404 conferida com o Kan (`pages/404.tsx`); 500 e 403 derivadas dela*
- Bloco **centralizado** `relative overflow-hidden flex min-h-[70vh] flex-col items-center justify-center text-center px-4` (dentro do painel, quando logado). *Decisão do usuário, diferente do Kan, que alinha à esquerda.*
- **Código como fundo**: `absolute inset-0 flex items-center justify-center text-[min(360px,56cqi)] lg:text-[min(600px,56cqi)] font-extrabold tracking-[-0.05em] leading-none text-light-300 dark:text-dark-200 select-none pointer-events-none`, com `aria-hidden="true"` e o texto "Erro 404" em `sr-only`. *Tamanho é decisão do usuário (o triplo do Kan)*; o bloco ocupa o painel inteiro, sem a margem do container de 1100 px, e leva `container-type: inline-size`, e o `cqi` impede que os três dígitos saiam cortados em tela estreita. O conteúdo fica por cima (`relative`): título `text-2xl lg:text-3xl font-semibold tracking-[-0.03em] text-light-1000`; frase `mt-3 max-w-[420px] text-sm text-pretty text-light-950 dark:text-dark-900` (em `light-900` ela fica abaixo de 4,5:1 sobre o número); ações `mt-8 flex flex-wrap justify-center gap-3`. O número de fundo precisa ficar sutil o bastante para o título continuar legível nos dois temas.
- 404: primário "Ir para o início" com `HiArrowRight` 16 px à direita + secundário "Ir para quadros". 500 (derivada): primário "Tentar de novo" + secundário "Ir para o início" e código de referência `mt-6 text-xs font-mono text-light-800`. 403 (derivada): primário "Pedir acesso" + secundário "Voltar". Nunca mostrar pilha de erro ou detalhe técnico.

## Onde a cor aparece

*decisão do usuário, além do Kan: um sistema feito só com os cinzas da skill saiu "sem vida visual"*

O índigo do Kan mora em componentes (seletor de empresa, chave liga/desliga, avatar). Sistema que não tem um deles perde a cor junto, sem ninguém decidir isso. Ao cortar um componente com cor, escolha outro desta lista para a mesma tela:

| Onde | Elemento |
|---|---|
| Moldura, sempre | quadrado da marca `bg-indigo-700` com a inicial; ícone do item atual `text-indigo-600`; avatar com iniciais |
| Pessoa em tabela ou histórico | avatar com iniciais, uma cor fixa por pessoa entre 5 ou 6 que passem de 4,5:1 com branco |
| Estado, tipo, papel | badge com ponto de cor |
| Quantidade diante de um limite | barra fina: índigo, âmbar perto do limite, vermelho no urgente |
| Painel | selo do indicador (ícone num quadrado de 32 px com o tom a 14% no fundo), seta de variação, gráfico |
| Tarefa em etapas | etapa atual e feitas em `bg-indigo-700` |
| Tela vazia | ícone em índigo; erro, em vermelho |
| Link em tabela ou texto | índigo ou azul, um só no sistema |

- O `DESIGN.md` do projeto copia esta tabela **por tela** ("Tela → elementos com cor"), e um teste confere que cada classe listada existe no estilo e é usada.
- O texto diz sempre o mesmo que a cor. Uma tela não precisa de todos: um ou dois elementos com função bastam.

## Painel inicial com indicadores (dashboard)

**Peças:** filtro de período · indicadores · variação com ícone · gráfico com título e frase · ver como tabela · valor ao apontar · lista com ver tudo · vazio dentro do cartão

*derivada: cards do Kan + regras de visualização*
- Mesmo container de 1100 px. Cabeçalho: H1 à esquerda; à direita, **uma linha de filtros** (período em `Listbox`, ex.: "Últimos 30 dias") que vale para todos os blocos abaixo.
- Linha de indicadores `grid grid-cols-2 md:grid-cols-4 gap-3 mb-6`. Cada um: `rounded-lg border border-light-300 bg-light-50 p-4` (escuro `border-dark-300 bg-dark-50`); rótulo `text-xs text-light-900`; valor `mt-1 text-[20px] font-bold tracking-tight tabular-nums`; variação `text-xs` com ícone 14 px — alta: `HiArrowTrendingUp` `green-400`; queda: `HiArrowTrendingDown` `red-400`; sem variação (0%): `HiMinus` `text-light-900`, **nunca seta** — a direção da seta segue o sinal do número e a cor fica **só no ícone** (o número continua na cor de texto). Escolha indicadores em que subir é bom ("Entregues no prazo" em vez de "Atrasados"), para seta e cor não se contradizerem; seguida de "vs. período anterior" em `text-light-800`.
- Gráficos em card igual ao indicador, com título `text-sm font-medium` + frase `text-xs text-light-900` e, à direita, botão fantasma `xs` "Ver como tabela" (toda visualização tem a tabela equivalente).
- Cor do gráfico: uma série = um tom só (`indigo-600`; escuro `indigo-400`), sem legenda. Várias séries: ordem categórica fixa, legenda e paleta validada (skill de visualização, se o ambiente tiver). Nunca dois eixos Y, nunca pizza com mais de 5 fatias, nunca arco-íris.
- Marcas: barras finas com topo arredondado 4 px e 2 px de espaço; linhas 2 px; grade horizontal `stroke-light-300 dark:stroke-dark-300`, sem grade vertical; rótulos de eixo `text-[11px] text-light-900`. Rótulo direto só no ponto que importa (máximo, último).
- Hover: tooltip do padrão (§9 Tooltip) com período e valor; alvo de hover maior que a barra (coluna inteira).
- Abaixo dos gráficos: "Atividade recente" como lista ou tabela (§7 Tabela de dados), com link "Ver tudo".
- Carregando: indicadores e gráfico em skeleton no formato final. Sem dados: estado vazio dentro do card, nunca gráfico zerado.

## Assistente em etapas (wizard)

**Peças:** etapas com a atual marcada · check na etapa feita · etapa por extenso no celular · voltar à esquerda · cancelar · ação final com contagem

*2 etapas conferidas com o Kan (`ImportBoardsForm.tsx`); indicador para 3+ é derivado*
- Até 2 etapas (como a importação do Kan): modal comum, **sem indicador**; cabeçalho com H2 `text-sm font-semibold` + link de ajuda + X; rodapé do modal (`mt-5 flex justify-end space-x-4 border-t border-light-400 px-5 py-4`); o botão final diz o resultado com contagem ("Importar quadros (3)") e fica desabilitado sem seleção.
- 3 a 5 etapas (derivado): modal `lg` (800 px) ou página de 1100 px com indicador no topo, lista horizontal `flex gap-2`, círculo 20 px `rounded-full text-[11px] font-semibold` + rótulo `text-xs`:
  - feita: círculo `bg-indigo-700 text-white` com `HiCheck` 12 px; clicável para voltar, se voltar não desfaz nada já gravado;
  - atual: círculo `bg-indigo-700 text-white` com o número, rótulo `font-medium text-light-1000`, `aria-current="step"`;
  - futura: `ring-1 ring-light-600 text-light-900`; não clicável;
  - entre etapas, linha `h-px flex-1 bg-light-300`. No celular, só "Etapa 2 de 4 · Rótulo" em `text-xs`.
- Rodapé: "Voltar" fantasma à **esquerda** (oculto na primeira etapa); à direita "Cancelar" e o primário ("Continuar"; na última, o resultado). Valida ao continuar; erro no campo. Mais de 5 etapas: divida a tarefa. Fechar com dados preenchidos pede confirmação.

## Tabela de dados

**Peças:** busca com lupa · filtros · estado com ponto de cor · ações da linha · ordenar por coluna · paginação · limpar filtros no vazio

*base conferida com o Kan (`views/members`); busca, filtro, ordenação, seleção e paginação são derivadas*
- Base (Kan): página de 1100 px; `mt-8 flow-root` > `overflow-x-auto` > `table min-w-full` **sem caixa nem fundo no cabeçalho**. `thead border-b border-light-400 dark:border-dark-300`; `th px-2 pb-2 text-left text-xs font-medium text-light-900`; `tbody divide-y divide-light-300 dark:divide-dark-200`; linha `group/row h-14 transition-colors hover:bg-light-200 dark:hover:bg-dark-100`; célula `px-2`.
- Célula de pessoa: avatar pequeno + nome `truncate text-sm font-medium` + e-mail `truncate text-xs text-light-900`. Status como badge preenchido `inline-flex items-center gap-1.5 rounded-full bg-light-300 px-2 py-0.5 text-[11px] text-light-950` (escuro `bg-dark-200 text-dark-900`) **com ponto de cor** `h-1.5 w-1.5 rounded-full` antes do texto: ativo `green-400`, pendente `amber-500`, pausado/inativo `light-800`, bloqueado `red-400`. O texto continua dizendo o status (cor nunca sozinha). *Ponto colorido é decisão do usuário, além do Kan.*
- Ações da linha: `HiEllipsisHorizontal` em botão `h-6 w-6`, menu de contexto; `md:opacity-0 md:group-hover/row:opacity-100` (sempre visível no toque). Ação principal no cabeçalho da página ("Convidar", `size="sm"`).
- Carregando: 3 linhas skeleton `animate-pulse`.
- Derivado (quando a lista cresce): barra acima `mb-3 flex items-center justify-between gap-2` com busca (lupa 16 px, `max-w-[280px]`) e filtros em botões pílula (`HiOutlineFunnel`); com seleção, "N selecionados" + ações em massa + "Limpar seleção"; checkbox na primeira coluna; coluna ordenável como botão com `HiChevronUpDown` 12 px e `aria-sort`; números à direita com `tabular-nums`; rodapé `pt-3 text-xs text-light-900` com "1–10 de 42", linhas por página e Anterior/Próxima; vazio e "Nenhum resultado para "x"" + "Limpar filtros"; no celular, primeira coluna de dados `sticky left-0`.
