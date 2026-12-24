---
name: padrao-design-sistemas
description: Padrão obrigatório de design para todo sistema web (painéis, SaaS, ferramentas internas). Use ao criar, revisar ou ajustar qualquer tela (login, principal, listagem, formulário, detalhe, alertas, erros) e seus menus, modais, tabelas, ícones, cores, fontes ou espaçamentos. Referência viva — o código-fonte do Kan (GitHub kanbn/kan, `apps/web/src`). Cresce a cada desenvolvimento: tela ou componente novo entra no catálogo (§15).
---

# Padrão de Design de Sistemas

Referência: o código-fonte do **Kan** (`github.com/kanbn/kan`, `apps/web/src`; Next.js 16 + React 19 + Tailwind v4 + Headless UI). Os valores abaixo vêm desse código e do CSS compilado de uma instância rodando; para conferir, leia o arquivo no GitHub (o caminho está na marca "conferida com o Kan" de cada regra). Quando algo não estiver aqui, copie como o Kan faz — nunca invente um estilo novo.

Princípios: **sóbrio, monocromático, denso, sem enfeite**. Quase tudo é cinza; cor só para estado (ativo, erro, sucesso) e para o acento índigo. Textos pequenos, muitos espaços em branco, bordas finas em vez de sombras.

---

## 1. Stack e base técnica

| Item | Padrão |
|---|---|
| CSS | Tailwind CSS (v4 com `@config`), `@tailwindcss/forms`, `@tailwindcss/typography`, `tailwind-scrollbar` |
| Componentes sem estilo | `@headlessui/react` (Menu, Dialog, Listbox, Tab, Transition) |
| Mesclar classes | `tailwind-merge` (`twMerge`) |
| Tema | `next-themes`, `darkMode: "class"`; opções Sistema / Claro / Escuro |
| Ícones | `react-icons` — família **Heroicons v2 (`react-icons/hi2`)**, quase sempre a versão **Outline** |
| Ícones animados do menu | Lottie (`react-lottie-player`), um JSON para claro e outro para escuro; toca no hover |
| Formulários | `react-hook-form` |
| Tooltip | Tippy.js com tema próprio |

## 2. Tipografia

- **Fonte única:** `Plus Jakarta Sans` (Google Fonts, `display: swap`, subset latin). Sem fonte secundária; `font-mono` só para trechos de código.
- **Tamanho raiz:** `html { font-size: 14px }` — todo `rem` vale 14 px.
- **Escala usada** (em px reais):

| Uso | Classe | Tamanho | Peso |
|---|---|---|---|
| Logo/nome do sistema na sidebar | `text-[16px] font-bold tracking-tight` | 16 | 700 |
| Título de página (H1) | `sm:text-base font-bold tracking-tight` | 14 (abaixo de `sm` herda o tamanho padrão, 14) | 700 |
| Título de modal / seção (H2) | `text-sm font-semibold` | 11,2 | 600 |
| Título de linha de configuração | `text-sm font-medium` | 11,2 | 500 |
| Texto padrão, itens de menu lateral, inputs, botões | `text-sm` (= 0.8rem) | 11,2 | 400 / botões 600 |
| Itens de dropdown, abas, descrições, ajuda | `text-xs` (redefinido para 11 px, ver piso abaixo) | 11 | 400 (abas 500) |
| Toasts | `text-[12px]` | 12 | título 700, corpo 400 |
| Contadores, badges | `text-[11px]` | 11 | 500 |

- Atenção: `text-sm` foi redefinido para **0.8rem e não define line-height** (herda do pai). Use `leading-6` quando precisar.
- **Piso de 11 px para todo texto funcional** (rótulos, botões, itens, descrições, metadados, badges, atalhos). No Kan, `text-xs` vale 10,5 px e badges usam 10 px; em nossos projetos o tema redefine `fontSize.xs` para `11px` e não existe `text-[10px]`. Nada abaixo de 11 px, exceto texto oculto para leitor de tela.
- Títulos sempre `tracking-tight`. Nada de caixa-alta, nada de itálico decorativo.
- Cor do texto: principal `text-neutral-900` / escuro `dark:text-dark-1000`; secundário `text-light-900` / `dark:text-dark-900`; terciário `text-light-800` / `dark:text-dark-800`. Placeholder `text-gray-400` (inputs) ou `#707070` (editores).

## 3. Cores

Duas escalas neutras próprias; **não use as cores padrão do Tailwind para superfícies**.

**Claro (`light-*`)**: 50 `hsl(0 0% 98.8%)` · 100 `97.3%` · 200 `95.3%` · 300 `92.9%` · 400 `91%` · 500 `88.6%` · 600 `85.9%` · 700 `78%` · 800 `44%` · 900 `44%` · 950 `35%` · 1000 `9%`.

**Escuro (`dark-*`)**: 50 `#0e0e10` · 100 `#141416` · 200 `#1a1b1d` · 300 `#202123` · 400 `#27282b` · 500 `#2d2e31` · 600 `#38393d` · 700 `#4d4e53` · 800 `#7c8088` · 900 `#8f939b` · 950 `#d0d6e0` · 1000 `#f7f8f8`.

Papéis:

| Papel | Claro | Escuro |
|---|---|---|
| Fundo da janela (`html`) | light-100 | dark-50 |
| Moldura em volta do conteúdo / sidebar | light-100 | dark-100 |
| Superfície de conteúdo (painel principal, inputs, cards) | light-50 / white | dark-50 |
| Hover / item ativo | light-200 | dark-200 |
| Hover mais forte (dentro de cinza) | light-300 | dark-200/300 |
| Bordas e divisórias | light-300 | dark-300 (divisórias de seção dark-200) |
| Bordas de inputs e botão secundário | light-600 | dark-600 |
| Dropdown/menu flutuante | white, borda light-200 | dark-300, borda dark-400 |
| Botão primário | fundo light-1000 (quase preto), texto light-50 | fundo dark-1000 (quase branco), texto dark-50 |

Cores de acento (uso restrito):
- **Índigo** `indigo-600/700`: toggle ligado, checkbox marcado, avatar/ícone do workspace (`bg-indigo-700` com inicial branca).
- **Vermelho** `red-600` (escuro `red-400`) texto de erro, como no Kan; `red-400` ícone de toast de erro.
- **Verde** `green-400` ícone de toast de sucesso.
- **Âmbar** `amber-500` só no ícone de alerta de aviso (banner).
- **Azul** `blue-600` / `dark:blue-300` só para links em texto corrido.
- Etiquetas (labels) usam a cor escolhida pelo usuário em um ponto/círculo pequeno, nunca no fundo inteiro.

Toda tela deve existir em claro **e** escuro: cada classe de cor vem em par (`bg-light-50 dark:bg-dark-50`).

## 4. Espaçamento, raios e sombras

- Grade de 4 px do Tailwind. Valores recorrentes: `p-1.5` (botões de ícone, itens de menu), `p-3` (moldura da app, sidebar), `p-5` (corpo de modal), `px-5 py-4` (rodapé de modal), `p-8` (cabeçalho de tela, painel lateral), `gap-2`/`gap-x-3` (ícone↔texto), `space-y-1` (itens do menu lateral).
- **Raios:** `rounded-md` (6 px) botões, inputs, itens de menu lateral; `rounded-[5px]` itens de dropdown; `rounded-[4px]` checkbox; `rounded-lg` (8 px) painel principal, colunas e cards; `rounded-xl` (12 px) modais e toasts; `rounded-full` avatares, toggles e badges.
- **Sombras** quase inexistentes: `shadow-xs` em botões; cards `shadow-[0_1px_2px_rgba(0,0,0,0.06)] ring-1 ring-black/5`; dropdowns `shadow-lg ring-1 ring-black/5`; modais sombra própria:
  - `3xl-light`: `rgba(0,0,0,.12) 0 4px 30px, rgba(0,0,0,.04) 0 3px 17px, rgba(0,0,0,.04) 0 2px 8px, rgba(0,0,0,.04) 0 1px 1px`
  - `3xl-dark`: `0 16px 70px rgba(0,0,0,.5)` + `ring-white/10`
- `shadow-xs` (token do Tailwind v4) = `0 1px 2px 0 rgb(0 0 0 / 0.05)`; em Tailwind v3/CDN, defina-o na config.
- Prefira **borda de 1 px** a sombra para separar áreas.
- Foco: sem outline de navegador (`focus-visible:outline-hidden`); inputs mostram foco engrossando o ring para 2 px.

## 5. Estrutura da aplicação (layout mestre)

```
┌────────────────────────────────────────────────────────────┐  fundo light-100, padding 12px (md:p-3)
│ ┌──────────┐ ┌───────────────────────────────────────────┐ │
│ │ Sidebar  │ │  Painel de conteúdo                       │ │
│ │ 256px    │ │  rounded-lg, borda light-300, bg light-50 │ │
│ │ sem borda│ │  rola por dentro (overflow-y-auto)        │ │
│ │ mesmo bg │ │                     ┌───────────────────┐ │ │
│ │ do fundo │ │                     │Painel direito 360 │ │ │
│ │          │ │                     │(detalhe), borda-l │ │ │
│ └──────────┘ └─────────────────────┴───────────────────┘ │ │
└────────────────────────────────────────────────────────────┘
```

- Altura total `h-screen`; conteúdo `h-[calc(100dvh-1.5rem)]` no desktop. A página nunca rola inteira — só o painel.
- O painel de conteúdo "flutua" sobre o fundo cinza: cantos arredondados, borda fina, sem sombra.
- **Mobile (< md):** barra superior de 48 px (`h-12`, borda inferior, `bg-light-50`) com botão de abrir menu à esquerda e, se houver, botão do painel direito à direita; sidebar vira gaveta fixa que desliza da esquerda (`transition-transform duration-300 ease-in-out`); painel direito vira gaveta de 320 px (`w-80`) pela direita.

## 6. Menu lateral (sidebar)

Ordem fixa, de cima para baixo:

1. **Cabeçalho** (45 px): nome do sistema em texto (16 px, bold, `tracking-tight`, `pl-2`) à esquerda; botão de recolher/expandir à direita (8×8, ícone `react-icons/tb`, hover light-200). Sem logotipo em imagem.
2. Divisória `border-b border-light-300 dark:border-dark-400 mx-1 mb-4`.
3. **Seletor de workspace/empresa** (`WorkspaceMenu`): quadrado 24 px `rounded-md bg-indigo-700` com a inicial branca em bold + nome + chevron; ao lado, botão de busca (lupa `HiMagnifyingGlass`, abre a paleta de comandos). O dropdown lista os workspaces (quadradinho índigo 16 px + nome + `HiCheck` no atual) e "Criar workspace" (`HiPlus`).
4. **Navegação principal** (`ul.space-y-1`), cada item:
   - `h-[34px] rounded-md p-1.5 text-sm leading-6 gap-x-3`, ícone + rótulo.
   - Normal: `text-neutral-600` (escuro `dark:bg-dark-100 dark:text-dark-900`); hover e ativo: `bg-light-200 text-light-1000` (escuro `bg-dark-200 text-dark-1000`).
   - No hover aparece à direita o **atalho de teclado** (ex.: `G` `B`).
   - Itens do Kan: **Boards, Templates, Members, Settings** — **Configurações é o último item da navegação principal**, no mesmo nível dos demais (não fica em engrenagem no topo nem só no menu do usuário).
5. **Rodapé** (empurrado para baixo com `justify-between`): "Novidades" (`WhatsNew`) e o **menu do usuário**: avatar redondo 24 px + nome; abre para cima com: e-mail em cinza, seletor de tema (Sistema/Claro/Escuro com `HiCheck`), separador, suporte, documentação, separador, Sair.
- Largura 256 px (`w-64`); recolhida = só ícones (`md:w-auto`, itens centralizados, `title` com o nome). Estado salvo em `localStorage`.
- Sidebar `bg-light-100 dark:bg-dark-100 p-3`. No desktop não tem borda (herda o cinza da moldura); no mobile (gaveta) tem `border-r border-light-300 dark:border-dark-300`.
- Ícones Lottie: sem equivalente estático. Fora do Kan, use Heroicons outline de 20 px nos itens de navegação (Quadros `HiOutlineRectangleStack`, Modelos `HiOutlineSquare2Stack`, Membros `HiOutlineUsers`, Configurações `HiOutlineCog6Tooth`), cinza, mesmos estados do item.
- Seletor de workspace: nome em `text-sm font-medium`, chevron 16 px cinza. Atalhos (`G` `B`) em `<kbd>` 20×20 px `rounded-sm border border-light-400 bg-light-200 font-mono text-[8px] font-semibold text-neutral-900` (escuro `border-dark-400 bg-dark-200 text-dark-950`), separados por `gap-1`.
- Menu do usuário abre **para cima**, alinhado à largura da sidebar, com o estilo de dropdown da §9.

## 7. Disposição das telas

**Tela de listagem / página comum**
- Container `m-auto max-w-[1100px] px-5 py-8 md:px-28 md:py-12` (telas internas do quadro: `p-6 px-5 md:px-28 md:py-12`) (conteúdo centralizado e estreito, margens laterais generosas).
- Cabeçalho `mb-6 flex justify-between items-center`: H1 à esquerda; ações à direita em `flex gap-2` — secundárias primeiro (ex.: Importar, `HiArrowDownTray`), **ação principal por último à direita** (botão primário com `HiOutlinePlusSmall` + "Novo …").
- Abas logo abaixo, se houver (ver §9).

**Tela de trabalho (quadro/área de edição)**
- Cabeçalho `p-6 md:p-8`, título editável inline (input sem borda, mesma tipografia do H1, `leading-[2.3rem]`), ações à direita com `space-x-2`.
- Área horizontal rolável com colunas de 18 rem (`min-w-[18rem]`, `rounded-lg bg-light-200 py-2 pl-2 pr-1`, `mr-5`), título da coluna `text-sm font-medium` + contador `text-[11px]`; ações da coluna só aparecem no hover (`md:opacity-0 group-hover:opacity-100`).
- Cards: `rounded-lg bg-light-50 px-3 py-2 text-sm` + sombra mínima e `ring-black/5` (escuro `dark:bg-dark-200 dark:text-dark-1000 dark:ring-white/5`).

**Alternador de visão (Listas / Calendário)** — *conferido com o Kan (`views/board/components/ViewToggle.tsx`)*
- No cabeçalho da tela de trabalho, junto às ações. Grupo `flex items-center gap-0.5 rounded-md border border-light-600 bg-light-50 p-0.5` (escuro `border-dark-600 bg-dark-50`).
- Botão `flex items-center gap-1.5 rounded-[5px] px-2.5 py-1.5 text-xs font-semibold transition-colors sm:px-3` com ícone 16 px: Listas `HiOutlineViewColumns`, Calendário `HiCalendarDays`. Ativo `bg-light-200 text-light-1000` (escuro `bg-dark-300 text-dark-1000`); inativo `text-light-900 hover:text-light-1000`. Abaixo de `sm`, só ícone (rótulo `hidden sm:inline`).
- A visão fica no endereço (`?view=calendar`), não no `localStorage`: recarregar ou compartilhar o link mantém a visão. *Regra nossa:* `aria-pressed` no botão ativo.

**Calendário (mês)** — *conferido com o Kan (`views/board/components/CalendarView.tsx`)*
- Só visão de mês (não há semana). Mostra os itens **com data**; os sem data aparecem só na visão de listas. A semana começa no dia configurado no workspace (domingo, segunda ou sábado), com `date-fns` e o idioma do usuário.
- Cabeçalho `flex items-center justify-between border-b border-light-300 px-6 pb-4 md:px-8`: título `text-sm font-semibold text-light-1000` com `<time dateTime="2026-12">` ("dezembro 2026"); à direita, grupo `flex items-center rounded-md border border-light-300 bg-light-50` com anterior e próximo (`HiChevronLeft`/`HiChevronRight` 16 px, `flex h-8 w-9 items-center justify-center text-light-900 hover:bg-light-200`, `aria-label` "Mês anterior"/"Próximo mês") e "Hoje" (`px-3 py-1.5 text-xs font-semibold text-light-1000`) separados por `h-5 w-px bg-light-300`.
- Dias da semana: `grid grid-cols-7 gap-px border-b border-light-300 bg-light-300 text-center text-xs font-semibold text-light-900`, cada um `bg-light-100 py-2`; inicial no celular ("S"), abreviação a partir de `sm` ("seg").
- Grade (desktop, `lg`): `grid auto-rows-[minmax(7.5rem,1fr)] grid-cols-7 gap-px bg-light-300` — a linha entre os dias é o `gap-px`, sem borda por célula. Célula `flex flex-col overflow-hidden px-2 py-1.5`, do mês `bg-light-50`, fora do mês `bg-light-100`. Número `flex size-6 items-center justify-center rounded-full text-xs`, `text-light-950` (fora do mês `text-light-800`); **hoje** em círculo cheio `bg-light-1000 font-semibold text-light-50`. Escuro: `bg-dark-50`/`bg-dark-100`, linhas `bg-dark-300`, hoje `bg-dark-1000 text-dark-50`.
- Item no dia: `flex items-center gap-1.5 rounded-[4px] px-1 py-0.5 text-xs hover:bg-light-200` com ponto de 8 px da primeira etiqueta, título `truncate text-light-1000` e código do item `text-light-800` só em `xl`. Até **3 por dia**; depois, "+N mais" `px-1 text-xs text-light-800`. *Regra nossa:* "+N mais" é botão que abre a lista do dia (no Kan é só texto).
- Clicar no dia vazio abre "Novo item" com aquela data; arrastar um item para outro dia muda a data (destaque do destino `bg-light-200`; durante o arraste, cópia `bg-light-50 shadow-md`). *Regra nossa:* a data também muda pelo menu do item, porque o arraste não funciona por teclado.
- Celular e tablet (abaixo de `lg`): grade compacta `auto-rows-[minmax(3.5rem,1fr)]`, cada dia é um botão com o número e um ponto `size-1.5 rounded-full bg-light-800` por item (texto `sr-only` "3 itens"); o dia escolhido fica em círculo cheio. Abaixo, painel `border-t border-light-300 px-6 py-4` com a data por extenso `text-xs font-semibold text-light-900`, botão "Adicionar" e a lista do dia (`divide-y rounded-md border border-light-200`, itens `p-3 text-sm`); sem itens, "Nenhum item nesta data" `text-sm text-light-900`. Sem arraste no celular.

**Tela de detalhe (registro)**
- Barra superior `border-b px-8 py-2` com **breadcrumb** em `text-sm font-bold` separado por chevron 10 px (`IoChevronForwardSharp`); último nível em cinza mais claro. Ações à direita.
- Corpo à esquerda; à direita **painel de atributos de 360 px** (`border-l bg-light-50 p-8`) com linhas rótulo/valor: rótulo `w-[100px] text-sm font-medium`, valor à direita (Lista, Etiquetas, Membros, Data).

**Configurações**
- Mesmo container de 1100 px. H1 "Configurações" + **abas horizontais** (Conta, Workspace, Permissões, Cobrança, API, Webhooks, Integrações), cada uma com ícone Heroicon outline. No mobile as abas viram um `Listbox` (select) de largura total.
- Conteúdo em seções separadas por `divide-y divide-light-300`, cada seção `py-3`, composta de **SettingsRow**.

**Formulário de página inteira (cadastro longo)** — *derivada: Configurações + Modal (o Kan não tem cadastro longo)*
- Use para mais de ~8 campos ou quando o registro precisa de endereço próprio (novo cliente, editar contrato). Até ~8 campos: modal (§9).
- Página no container de 1100 px; acima do H1, link de volta `text-xs text-light-900 hover:text-light-1000` com `HiArrowLeft` 14 px ("Clientes"). Formulário `max-w-[640px]`.
- Seções `divide-y divide-light-300 dark:divide-dark-300`, cada uma `py-6`: título `text-sm font-semibold` + descrição `text-xs text-light-900` acima; campos em `grid gap-4 sm:grid-cols-2` (curtos lado a lado, longos `sm:col-span-2`). Rótulo e erro como no §8. Marque os opcionais com "(opcional)" `font-normal text-light-900`, não os obrigatórios com asterisco.
- Rodapé de ações `sticky bottom-0 flex items-center justify-end gap-2 border-t border-light-300 bg-light-50/95 py-3 backdrop-blur` (escuro `border-dark-300 bg-dark-50/95`): "Cancelar" secundário + primário com o verbo ("Salvar cliente"), com spinner no envio. O primário só fica desabilitado durante o envio, nunca por campo inválido.
- Enviar com erro: cada campo mostra o seu, o foco vai para o primeiro com erro e um alerta em linha de erro no topo do formulário resume ("Corrija 2 campos").
- Alterações não salvas: com mudanças, o rodapé mostra à esquerda "Alterações não salvas" `mr-auto text-xs text-light-900`; sair por Cancelar ou pelo link de volta abre confirmação ("Descartar alterações?" — "Continuar editando" secundário + "Descartar" primário); fechar a aba usa `beforeunload`.
- Celular: uma coluna; rodapé fixo com os dois botões `flex-1`.

**Estados**
- Carregando: blocos `animate-pulse rounded bg-light-300 dark:bg-dark-300` (colunas grandes `bg-light-200 dark:bg-dark-100`) no formato do conteúdo, nunca spinner de tela inteira.
- Vazio: `flex flex-col items-center justify-center pb-[150px]`, ícone Heroicon outline 28–40 px `text-light-800 dark:text-dark-800`, título `text-sm font-medium text-light-1000 dark:text-dark-1000` (`mt-3 mb-1`), frase `text-xs text-light-900 dark:text-dark-900`, botão primário abaixo (`space-y-5`).

**Autenticação (login, cadastro, recuperar senha)** — *conferida com o Kan (`views/auth`, `components/AuthForm.tsx`)*
- Tela sem sidebar. `main` com fundo de gradiente sutil (`auth-gradient`), `flex min-h-screen flex-col items-center px-5 pt-20 pb-10 sm:justify-center sm:pt-10`; coluna `w-full max-w-[320px]`.
- Topo: nome do sistema `mb-8 block text-center text-sm font-bold tracking-tight text-light-1000`; título `mb-8 text-center text-xl font-semibold tracking-tight text-light-1000` ("Bem-vindo de volta", "Esqueceu a senha?", "Criar conta"). Sem subtítulo.
- Formulário `space-y-5`: botões sociais `space-y-2`, cada um `fullWidth` com ícone à esquerda ("Continuar com Google"); separador `mb-5 flex w-full items-center gap-3` com linhas `h-px w-full bg-light-400 dark:bg-dark-300` e "ou" em `text-xs text-light-900`; depois os campos (placeholder "Digite seu e-mail").
- "Esqueceu a senha?" fica **abaixo** do campo de senha, à direita: `mt-2 flex justify-end` > `text-xs text-light-900 hover:text-light-1000`.
- Erros **abaixo do campo**: `mt-2 text-xs text-red-600 dark:text-red-400`; erro do formulário (credencial) usa a mesma classe, abaixo dos campos. *Regra nossa, além do Kan:* mensagem única "E-mail ou senha incorretos" — nunca dizer qual dos dois errou.
- Ação: `mt-4`, botão `fullWidth` com spinner (`isLoading`); no login, variante **secundária** ("Continuar com e-mail"); em recuperar senha, primária ("Enviar link"). Sucesso de login vai para toast.
- Rodapé `mt-8 text-center text-xs text-light-900`: "Não tem conta?" + link `font-medium text-light-1000 hover:underline` ("Criar conta"; em recuperar: "Lembrou a senha? Entrar").
- Enviado (recuperar senha, link mágico): o título vira "Verifique seu e-mail" e o formulário vira um parágrafo `text-center text-sm text-light-900`. *Regra nossa:* o texto é o mesmo exista ou não a conta.

**Páginas de erro (404, 500, sem permissão)** — *404 conferida com o Kan (`pages/404.tsx`); 500 e 403 derivadas dela*
- Bloco **centralizado** `relative overflow-hidden flex min-h-[70vh] flex-col items-center justify-center text-center px-4` (dentro do painel, quando logado). *Decisão do usuário, diferente do Kan, que alinha à esquerda.*
- **Código como fundo**: `absolute inset-0 flex items-center justify-center text-[120px] lg:text-[200px] font-extrabold tracking-[-0.05em] leading-none text-light-300 dark:text-dark-200 select-none pointer-events-none`, com `aria-hidden="true"` e o texto "Erro 404" em `sr-only`. O conteúdo fica por cima (`relative`): título `text-2xl lg:text-3xl font-semibold tracking-[-0.03em] text-light-1000`; frase `mt-3 max-w-[420px] text-sm text-pretty text-light-900`; ações `mt-8 flex flex-wrap justify-center gap-3`. O número de fundo precisa ficar sutil o bastante para o título continuar legível nos dois temas.
- 404: primário "Ir para o início" com `HiArrowRight` 16 px à direita + secundário "Ir para quadros". 500 (derivada): primário "Tentar de novo" + secundário "Ir para o início" e código de referência `mt-6 text-xs font-mono text-light-800`. 403 (derivada): primário "Pedir acesso" + secundário "Voltar". Nunca mostrar pilha de erro ou detalhe técnico.

**Painel inicial com indicadores (dashboard)** — *derivada: cards do Kan + regras de visualização*
- Mesmo container de 1100 px. Cabeçalho: H1 à esquerda; à direita, **uma linha de filtros** (período em `Listbox`, ex.: "Últimos 30 dias") que vale para todos os blocos abaixo.
- Linha de indicadores `grid grid-cols-2 md:grid-cols-4 gap-3 mb-6`. Cada um: `rounded-lg border border-light-300 bg-light-50 p-4` (escuro `border-dark-300 bg-dark-50`); rótulo `text-xs text-light-900`; valor `mt-1 text-[20px] font-bold tracking-tight tabular-nums`; variação `text-xs` com ícone 14 px — alta: `HiArrowTrendingUp` `green-400`; queda: `HiArrowTrendingDown` `red-400`; sem variação (0%): `HiMinus` `text-light-900`, **nunca seta** — a direção da seta segue o sinal do número e a cor fica **só no ícone** (o número continua na cor de texto). Escolha indicadores em que subir é bom ("Entregues no prazo" em vez de "Atrasados"), para seta e cor não se contradizerem; seguida de "vs. período anterior" em `text-light-800`.
- Gráficos em card igual ao indicador, com título `text-sm font-medium` + frase `text-xs text-light-900` e, à direita, botão fantasma `xs` "Ver como tabela" (toda visualização tem a tabela equivalente).
- Cor do gráfico: uma série = um tom só (`indigo-600`; escuro `indigo-400`), sem legenda. Várias séries: ordem categórica fixa, legenda e paleta validada (skill de visualização, se o ambiente tiver). Nunca dois eixos Y, nunca pizza com mais de 5 fatias, nunca arco-íris.
- Marcas: barras finas com topo arredondado 4 px e 2 px de espaço; linhas 2 px; grade horizontal `stroke-light-300 dark:stroke-dark-300`, sem grade vertical; rótulos de eixo `text-[11px] text-light-900`. Rótulo direto só no ponto que importa (máximo, último).
- Hover: tooltip do padrão (§9 Tooltip) com período e valor; alvo de hover maior que a barra (coluna inteira).
- Abaixo dos gráficos: "Atividade recente" como lista ou tabela (§7 Tabela de dados), com link "Ver tudo".
- Carregando: indicadores e gráfico em skeleton no formato final. Sem dados: estado vazio dentro do card, nunca gráfico zerado.

**Assistente em etapas (wizard)** — *2 etapas conferidas com o Kan (`ImportBoardsForm.tsx`); indicador para 3+ é derivado*
- Até 2 etapas (como a importação do Kan): modal comum, **sem indicador**; cabeçalho com H2 `text-sm font-semibold` + link de ajuda + X; rodapé do modal (`mt-5 flex justify-end space-x-4 border-t border-light-400 px-5 py-4`); o botão final diz o resultado com contagem ("Importar quadros (3)") e fica desabilitado sem seleção.
- 3 a 5 etapas (derivado): modal `lg` (800 px) ou página de 1100 px com indicador no topo, lista horizontal `flex gap-2`, círculo 20 px `rounded-full text-[11px] font-semibold` + rótulo `text-xs`:
  - feita: círculo `bg-light-1000 text-light-50` (escuro invertido) com `HiCheck` 12 px; clicável para voltar;
  - atual: `ring-2 ring-light-1000`, rótulo `font-medium text-light-1000`, `aria-current="step"`;
  - futura: `ring-1 ring-light-600 text-light-900`; não clicável;
  - entre etapas, linha `h-px flex-1 bg-light-300`. No celular, só "Etapa 2 de 4 · Rótulo" em `text-xs`.
- Rodapé: "Voltar" fantasma à **esquerda** (oculto na primeira etapa); à direita "Cancelar" e o primário ("Continuar"; na última, o resultado). Valida ao continuar; erro no campo. Mais de 5 etapas: divida a tarefa. Fechar com dados preenchidos pede confirmação.

**Tabela de dados** — *base conferida com o Kan (`views/members`); busca, filtro, ordenação, seleção e paginação são derivadas*
- Base (Kan): página de 1100 px; `mt-8 flow-root` > `overflow-x-auto` > `table min-w-full` **sem caixa nem fundo no cabeçalho**. `thead border-b border-light-400 dark:border-dark-300`; `th px-2 pb-2 text-left text-xs font-medium text-light-900`; `tbody divide-y divide-light-300 dark:divide-dark-200`; linha `group/row h-14 transition-colors hover:bg-light-200 dark:hover:bg-dark-100`; célula `px-2`.
- Célula de pessoa: avatar pequeno + nome `truncate text-sm font-medium` + e-mail `truncate text-xs text-light-900`. Status como badge preenchido `inline-flex items-center gap-1.5 rounded-full bg-light-300 px-2 py-0.5 text-[11px] text-light-950` (escuro `bg-dark-200 text-dark-900`) **com ponto de cor** `h-1.5 w-1.5 rounded-full` antes do texto: ativo `green-400`, pendente `amber-500`, pausado/inativo `light-800`, bloqueado `red-400`. O texto continua dizendo o status (cor nunca sozinha). *Ponto colorido é decisão do usuário, além do Kan.*
- Ações da linha: `HiEllipsisHorizontal` em botão `h-6 w-6`, menu de contexto; `md:opacity-0 md:group-hover/row:opacity-100` (sempre visível no toque). Ação principal no cabeçalho da página ("Convidar", `size="sm"`).
- Carregando: 3 linhas skeleton `animate-pulse`.
- Derivado (quando a lista cresce): barra acima `mb-3 flex items-center justify-between gap-2` com busca (lupa 16 px, `max-w-[280px]`) e filtros em botões pílula (`HiOutlineFunnel`); com seleção, "N selecionados" + ações em massa + "Limpar seleção"; checkbox na primeira coluna; coluna ordenável como botão com `HiChevronUpDown` 12 px e `aria-sort`; números à direita com `tabular-nums`; rodapé `pt-3 text-xs text-light-900` com "1–10 de 42", linhas por página e Anterior/Próxima; vazio e "Nenhum resultado para "x"" + "Limpar filtros"; no celular, primeira coluna de dados `sticky left-0`.

## 8. Formulários

- **SettingsRow** (configuração): título `text-sm font-medium` + descrição `text-xs text-light-900 max-w-[440px]` à esquerda, controle à direita (`shrink-0`). Variante `stacked`: título em cima, campo embaixo. Salvamento por campo (sem botão "Salvar" global quando possível).
- **Input** — *conferido com o Kan (`components/Input.tsx`)*: `block w-full rounded-md border-0 bg-transparent py-1.5 text-sm ring-1 ring-inset ring-light-600 placeholder:text-dark-800 focus:ring-2 focus:ring-light-700 sm:leading-6` (escuro `text-dark-1000 ring-dark-600 focus:ring-dark-700`). Um tamanho só. Prefixo de texto colado à esquerda (`flex shrink-0 items-center rounded-l-md border border-r-0 border-light-600 px-3 text-sm`, e o campo ganha `rounded-l-none`). Ícone à direita `absolute top-1/2 right-3 -translate-y-1/2`.
- **Senha:** campo com `pr-8`; botão do olho `HiOutlineEye`/`HiOutlineEyeSlash` 16 px `text-light-900` na mesma posição, `type="button"`; troca o tipo para texto. *Regra nossa:* o botão tem `aria-label` ("Mostrar senha") e fica no Tab — o Kan usa `tabIndex={-1}`, o que tira o controle do teclado.
- **Textarea** (no Kan, `contentEditable`): `block min-h-[70px] w-full px-3 py-1.5 rounded-md ring-1 ring-inset ring-light-600 text-light-900`, foco `focus:ring-2 focus:ring-light-600` (escuro `dark:ring-dark-600 dark:focus:ring-dark-700`), `sm:text-sm sm:leading-6`.
- Rótulo acima do campo em `text-sm font-medium text-neutral-900 dark:text-dark-1000`, erro abaixo em `mt-2 text-xs text-red-600 dark:text-red-400`, coluna `flex flex-col gap-1`.
- **Select:** `Listbox` com botão `rounded-lg bg-light-50 py-2 pl-3 pr-10 text-sm ring-1 ring-light-300 shadow-xs` e `HiChevronDown` 16 px à direita (escuro `dark:bg-dark-50 dark:ring-dark-300 dark:text-dark-1000`); opções com estilo de item de dropdown e `HiCheck` na selecionada.
- **Toggle:** pequeno, `h-4 w-6`, desligado `bg-light-800 dark:bg-dark-800`, transição 200 ms, ligado `bg-indigo-600`, bolinha 12 px branca; rótulo opcional `text-xs` antes ou depois.
- **Checkbox:** 14×14 px, `rounded-[4px] border-light-500 dark:border-dark-500`, marcado `bg-indigo-600`.
- **Estados obrigatórios de todo controle:** normal, hover, foco (ring 2 px), preenchido, erro (mensagem `red-600`/`red-400` abaixo; *regra nossa, além do Kan:* ring `red-500` no campo e `aria-invalid`), desabilitado (`opacity-60`, sem hover; *regra nossa:* o Kan não estiliza campo desabilitado) e, quando houver, carregando. Toggle e checkbox: ligado, desligado e desabilitado. Ao validar o padrão, mostre os estados **lado a lado** (toggle ligado ao lado do desligado, campo normal ao lado do com erro), nunca só o estado padrão.
- **Validação:** ao sair do campo ou ao enviar, nunca a cada tecla; a mensagem diz o que fazer ("Mínimo de 3 caracteres"), não só "inválido".
- **Botões "pílula" de atributo** (dentro de formulários de criação): `rounded-md px-2 py-1 text-xs ring-1 ring-inset ring-light-500 text-light-900 hover:bg-light-200` (escuro `dark:ring-dark-600 dark:text-dark-950 dark:hover:bg-dark-300`).
- Formulário de autenticação: ver §7 Autenticação.

## 9. Componentes

**Botão** — *conferido com o Kan (`components/Button.tsx`)* — base `inline-flex items-center justify-center whitespace-nowrap rounded-md px-3 py-2 text-sm font-semibold text-light-50 shadow-xs focus-visible:outline-hidden`.
- Variantes: `primary` (`bg-light-1000 text-light-50`; escuro `bg-dark-1000 text-dark-50`), `secondary` (`border-light-600 bg-light-50 text-light-1000`; escuro `border-dark-600 bg-dark-300 text-dark-1000`), `ghost` (`shadow-none text-light-1000`, hover `bg-light-300` / `dark:bg-dark-200`). **Não existe botão vermelho:** nas confirmações de exclusão a ação é o botão `primary` com o verbo ("Excluir"), ao lado de Cancelar `secondary`, ambos `size="sm"`.
- Tamanhos: `xs` (`text-xs px-2 py-1`), `sm` (`text-xs`), `md` (padrão), `lg` (`py-[0.65rem]`). Só ícone (`p-0`): `h-6 w-6` / `h-8 w-8` / `h-9 w-9` / `h-10 w-10`.
- Ícone 16 px (`h-4 w-4`): à esquerda com `mr-2`, à direita com `ml-1`. Botão `w-full`: grade `grid-cols-[auto_1fr_auto] gap-x-2`, rótulo centralizado na coluna do meio e ícones nas pontas.
- Carregando: spinner `absolute` centralizado sobre o conteúdo `invisible` (o botão não muda de largura) e o botão fica `disabled`. Desabilitado: `opacity-60`, sem outro estilo.
- Com `href`, vira link com a mesma aparência; abrir em nova aba leva `rel="noopener noreferrer"`.

**Botão de ícone solto** (fechar, mais opções): `rounded-md p-1` (ou `p-1.5`), hover `bg-light-200`, ícone `text-light-900`.

**Dropdown / menu de contexto**
- Caixa: `w-56 rounded-md border border-light-200 bg-white p-1 shadow-lg ring-1 ring-black/5` (escuro `bg-dark-300 border-dark-400`).
- Item: `flex gap-2 rounded-[5px] px-2.5 py-1.5 text-xs`, foco/hover `bg-light-200` (escuro `bg-dark-400`); ícone 12 px (`h-3 w-3`) cinza à esquerda; marca de seleção `HiCheck` 14 px à direita (`ml-auto`).
- Separador `my-1 border-t border-light-200 dark:border-dark-400`. Gatilho típico: `HiEllipsisHorizontal`.

**Modal**
- Overlay `bg-black/25` (escuro `bg-black/50`). Caixa `rounded-xl bg-white ring-1 ring-black/5 shadow-3xl-light` (escuro `bg-dark-100 ring-white/10 shadow-3xl-dark`), sem borda, alinhada ao topo com `mt-[12vh]` / `18vh` (não centralizada verticalmente por padrão).
- Larguras: `sm` 400 px, `md` 550 px, `lg` 800 px.
- Anatomia de formulário: cabeçalho `px-5 pt-5 pb-4` com H2 `text-sm font-semibold` à esquerda e X (`HiXMark` 16 px) à direita → corpo → **rodapé** `mt-5 border-t border-light-400 px-5 py-4 flex justify-end space-x-4` com Cancelar (secundário) e ação (primário) **à direita**.
- Confirmação de exclusão: `p-5`, H2 + parágrafo `text-sm text-light-900`, botões à direita `space-x-2`.

**Abas** — linha inferior `border-b border-light-300`, abas `space-x-6`, cada uma `border-b px-0 pt-2 pb-3 text-xs font-medium`; ativa com borda e texto escuros, inativa transparente e cinza.

**Toast (Popup)** — canto **inferior direito** (no mobile centralizado embaixo), `max-w-[350px] rounded-xl border border-light-400 bg-light-50 p-4 shadow-lg` (escuro `border-dark-300 bg-dark-100`), ícone 20 px (sucesso `HiOutlineCheckCircle` verde-400, erro `HiOutlineExclamationCircle` vermelho-400), título bold 12 px `neutral-900`/`dark-950` + texto 12 px `neutral-500`/`dark-900`, X 16 px no canto superior direito.

**Alertas fixos (banner)**
- **Banner de sistema** — *conferido com o Kan (`ApiUnavailableBanner.tsx`)*: falha que afeta a aplicação inteira (API fora do ar, manutenção). `role="alert"`, `fixed inset-x-0 top-0 z-50 border-b border-red-300 bg-red-50 px-4 py-3 text-center text-sm text-red-900` (escuro `border-red-900 bg-red-950 text-red-100`), sem ícone; link de ajuda `font-semibold underline`. Some sozinho quando a falha passa.
- **Alerta em linha** — *derivado do toast*: aviso que fica na tela, ligado a uma página ou formulário (plano vencendo, somente leitura, falha ao salvar). `flex items-start gap-3 rounded-lg border border-light-300 bg-light-50 px-4 py-3` (escuro `border-dark-300 bg-dark-100`), topo do conteúdo `mb-6`. Cor **só no ícone** 16 px: info `HiOutlineInformationCircle` `text-light-900`, sucesso `HiOutlineCheckCircle` `green-400`, aviso `HiOutlineExclamationTriangle` `amber-500`, erro `HiOutlineExclamationCircle` `red-400`. Título `text-sm font-medium` + descrição `text-xs text-light-900`; ação `xs` à direita e X se dispensável. Erro `role="alert"`, demais `role="status"`.
- Toast é para confirmação passageira; banner, para o que exige atenção.

**Upload de arquivo** — *anexo simples conferido com o Kan (`AttachmentUpload.tsx`); zona de soltar com lista é derivada*
- Anexo simples (Kan): botão de ícone fantasma (clipe) que abre `input type=file` oculto; a área ao redor aceita soltar arquivo: `rounded-lg border-2 border-dashed border-transparent transition-colors`, arrastando `border-light-300 bg-light-100` (escuro `border-dark-300 bg-dark-100`). Enviando: spinner no botão. Sucesso e erro em toast ("Falha no envio").
- Zona de soltar (derivada, para formulários com vários arquivos): `flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-light-600 bg-light-50 px-6 py-8 text-center` (escuro `border-dark-600 bg-dark-50`); ícone `HiOutlineArrowUpTray` 24 px `text-light-800`; texto `text-sm` "Arraste arquivos ou **escolha no computador**" (trecho em `font-semibold underline`); ajuda `text-xs text-light-900` com tipos e tamanho máximo ("PDF, PNG ou JPG até 10 MB").
- Arrastando por cima: `border-light-800 bg-light-100` (escuro `border-dark-800 bg-dark-100`). A zona é um botão focável (Enter/Espaço abre o seletor); o `input type=file` fica `sr-only`.
- Lista abaixo `mt-3 space-y-2`; item `flex items-center gap-3 rounded-md border border-light-300 px-3 py-2 text-sm` (escuro `border-dark-300`): `HiOutlineDocument` 16 px, nome com `truncate` + tamanho `text-xs text-light-900`, e à direita o estado:
  - enviando: barra `h-1 w-24 rounded-full bg-light-300` com preenchimento `bg-light-1000` (escuro `bg-dark-300` / `bg-dark-1000`) + porcentagem `text-xs tabular-nums`, botão X para cancelar;
  - concluído: `HiOutlineCheckCircle` 16 px `green-400` + X para remover;
  - erro: mensagem `text-xs text-red-600 dark:text-red-400` que diz o motivo ("Maior que 10 MB") + botão `xs` "Tentar de novo" quando fizer sentido.
- Tipo e tamanho são conferidos antes de enviar e de novo no servidor (skill `proteger-sistema`); o nome do arquivo é mostrado como texto, nunca como HTML.
- Em formulário ou modal, a mesma zona ocupa a largura do campo, com rótulo acima como qualquer campo.

**Lista de notificações** — *derivada: dropdown e itens de lista*
- Gatilho: botão de ícone `HiOutlineBell` 16 px na sidebar, ao lado da busca; com não lidas, ponto `h-2 w-2 rounded-full bg-indigo-600` no canto (contagem só se > 0, em `text-[11px]` dentro de badge). `aria-label` com a contagem ("Notificações, 3 não lidas"). Marcar como lida (uma ou todas) atualiza o sino na hora: o ponto some quando não sobra nenhuma, e o `aria-label` volta a "Notificações". "Marcar todas como lidas" fica desabilitado sem não lidas.
- Painel flutuante `w-[360px] max-h-[480px]` com a caixa do dropdown (§9 Dropdown), `p-0`. Cabeçalho `flex justify-between px-4 py-3 border-b`: H2 "Notificações" + botão fantasma `xs` "Marcar todas como lidas". Abas opcionais "Todas" / "Não lidas" (§9 Abas).
- Item `flex gap-3 px-4 py-3 text-sm hover:bg-light-200` (escuro `hover:bg-dark-400`), separados por `divide-y divide-light-200`: avatar 24 px ou ícone do tipo; texto com **quem** em `font-medium` + o que aconteceu; tempo relativo `text-xs text-light-900` ("há 5 min", com a data completa no `title`). Não lida: ponto índigo 8 px à direita e texto `text-light-1000`; lida: texto `text-light-900`, sem ponto. Clicar abre o item e marca como lida.
- Agrupamento por "Hoje", "Ontem", "Antes" em `px-4 pt-3 pb-1 text-[11px] font-medium text-light-900`.
- Vazio: estado vazio compacto (`HiOutlineBell` 24 px + "Nada novo por aqui"). Carregando: 3 itens skeleton. Rodapé opcional "Ver todas" levando à página com a mesma lista no container de 1100 px.
- Fecha por Esc, clique fora e ao abrir um item; no celular vira gaveta pela direita (`w-80`).

**Tooltip** — `rounded-md border border-light-600 bg-white px-2 py-1 text-sm shadow-lg`, seta da mesma cor da borda.

**Badge** — `rounded-full px-2 py-1 text-[11px] font-medium ring-1 ring-inset ring-light-600 text-neutral-600 gap-x-1.5` (escuro `dark:text-dark-1000 dark:ring-dark-800`).

**Avatar** — redondo; 24 px na sidebar; sem foto = iniciais brancas em fundo colorido ou ícone de silhueta em `bg-light-400`.

**Paleta de comandos** — aberta pela lupa ou atalho; todos os itens de navegação têm atalho de sequência (`G` + letra).

**Scrollbar** — fina (8 px), trilho e polegar arredondados 4 px, polegar `light-400`.

## 10. Ícones

- Biblioteca: **Heroicons v2 via `react-icons/hi2`**. Use a versão `HiOutline…` por padrão; versão sólida só para marcas de estado (`HiCheck`, `HiXMark`, `HiPlus`, `HiChevronDown`, `HiEllipsisHorizontal`, `HiMagnifyingGlass`).
- Tamanhos: 12 px em dropdown, 14 px (`h-3.5`) em ações pequenas, 16 px (`h-4 w-4`) em botões e campos, 18 px em ações de coluna, 20 px em toasts.
- Cor sempre cinza (`text-light-900` / `dark:text-dark-900` ou `light-800`), nunca colorida, exceto estados de sucesso/erro.
- Mapeamento usado: Conta `HiOutlineUser` · Workspace `HiOutlineRectangleGroup` · Permissões `HiOutlineShieldCheck` · Cobrança `HiOutlineBanknotes` · API `HiOutlineCodeBracketSquare` · Webhooks/Integrações `HiOutlineBolt` · Novo `HiOutlinePlusSmall` · Importar `HiArrowDownTray` · Etiqueta `HiOutlineTag` · Excluir `HiOutlineTrash` · Descrição `HiBars3BottomLeft` · Breadcrumb `IoChevronForwardSharp`.
- Ícones do menu lateral: animados (Lottie), tocam no hover, versão clara e escura.
- `aria-hidden="true"` em todo ícone decorativo; botão só de ícone leva `<span class="sr-only">`.

## 11. Movimento

- Transições curtas: `transition-colors` em hovers; gavetas `duration-300 ease-in-out`; toasts entram em 300 ms ease-out.
- Animações nomeadas: `fade-in` e `fade-down` (0,5 s ease-out).
- Controles secundários aparecem só no hover (`opacity-0 → 100`); no toque continuam acessíveis (variante `hover` mantida como em v3).

## 12. Responsividade

- Breakpoints Tailwind padrão + `2xl = 1600px`. Desenhe mobile primeiro.
- `< sm`: abas viram select; botões de cabeçalho podem esconder o texto e manter só o ícone (`hidden sm:inline`).
- `< md`: barra superior de 48 px, sidebar e painel direito em gaveta, painel principal perde borda e arredondamento.

## 13. Textos e idioma

- Rótulos curtos, verbo no início ("Novo quadro", "Importar", "Excluir lista"). Frase normal, sem CAIXA ALTA.
- Interface traduzível (o Kan usa Lingui). Em projetos nossos, pt-BR como padrão.

## 14. Checklist antes de entregar uma tela

- [ ] Fonte Plus Jakarta Sans, raiz 14 px, escala da §2.
- [ ] Só cores das escalas `light-*`/`dark-*` + acentos permitidos; modo escuro completo.
- [ ] Layout mestre: moldura cinza com `p-3`, sidebar 256 px sem borda, painel arredondado com borda.
- [ ] Sidebar na ordem: nome → divisória → workspace + busca → navegação (Configurações por último) → novidades + usuário no rodapé.
- [ ] Página em container de 1100 px, H1 à esquerda, ação principal no canto superior direito.
- [ ] Formulários com ring de 1 px, foco 2 px, erro em vermelho abaixo; configurações em SettingsRow.
- [ ] Modais alinhados ao topo, rodapé com borda e botões à direita.
- [ ] Ícones Heroicons outline, cinza, nos tamanhos da §10.
- [ ] Skeleton no carregamento, estado vazio com ação, toasts no canto inferior direito.
- [ ] Testado em mobile (gavetas) e desktop; toda gaveta ou menu aberto fecha pelo fundo, por Esc, pelo botão e ao escolher um item.
- [ ] Controles mostrados em todos os estados da §8.
- [ ] Tipo de tela conferido no catálogo (§15); se era novo ou parcial, a skill foi atualizada (§16).

## 15. Catálogo de telas (cobertura)

O objetivo é cobrir toda tela comum de sistema. Status: **coberta** (regras completas acima; "derivada" = sem modelo no Kan, deduzida das regras da skill — confirme com o Kan quando ele tiver a tela), **parcial** (base existe, faltam detalhes), **a definir** (ainda não padronizada).

| Tela / padrão | Status | Onde / o que falta |
|---|---|---|
| Layout mestre, menu lateral, gaveta mobile | coberta | §5, §6 |
| Listagem / página comum | coberta | §7 |
| Quadro / área de trabalho | coberta | §7 |
| Calendário (mês) e alternador Listas/Calendário | coberta (Kan) | §7 Alternador de visão; §7 Calendário |
| Detalhe de registro (breadcrumb + painel de atributos) | coberta | §7 |
| Configurações (abas + SettingsRow) | coberta | §7, §8 |
| Formulário em modal | coberta | §9 Modal |
| Confirmação de exclusão | coberta | §9 Modal |
| Toast de sucesso/erro | coberta | §9 Toast |
| Carregamento (skeleton) e vazio | coberta | §7 Estados |
| Login / cadastro / recuperar senha | coberta (Kan) | §7 Autenticação |
| Formulário de página inteira (cadastro longo) | coberta (derivada) | §7 Formulário de página inteira |
| Busca / paleta de comandos | parcial | §9 cita; falta anatomia |
| Perfil do usuário | parcial | via Configurações → Conta |
| Tabela de dados (ordenar, filtrar, paginar, seleção em massa) | coberta (base Kan; extras derivados) | §7 Tabela de dados |
| Alerta em linha / banner (aviso, erro, info) | coberta (sistema: Kan; em linha: derivado) | §9 Alertas fixos |
| Erro 404 / 500 / sem permissão | coberta (404 Kan; 500/403 derivadas) | §7 Páginas de erro |
| Painel inicial com indicadores (dashboard) | coberta (derivada) | §7 Painel inicial |
| Upload de arquivo | coberta (anexo Kan; zona derivada) | §9 Upload de arquivo |
| Assistente em etapas (wizard) | coberta (2 etapas Kan; 3+ derivado) | §7 Assistente em etapas |
| Lista de notificações | coberta (derivada) | §9 Lista de notificações |

## 16. Como esta skill evolui

Ela é **auto-melhorada a cada desenvolvimento**. Ao terminar uma tela:

1. **Tela parcial ou a definir?** Faça como o Kan faz (leia o código-fonte no GitHub). Se o Kan não tiver, derive das regras acima (mesmas escalas, raios, tipografia e ícones), sem estilo novo. Depois escreva a regra na seção certa (ou numa subseção nova da §7 ou §9), com classes e medidas concretas, e mude o status na §15.
2. **Precisou decidir algo que a skill não dizia?** Registre a decisão como regra, no mesmo formato (valor + classe, claro e escuro), para a próxima tela não decidir de novo.
3. **Algo da skill falhou na prática** (ilegível, quebrou no mobile ou no escuro)? Corrija a regra no lugar; não acrescente uma regra contrária ao lado.
4. **Atualize a tela de validação** (`validacao-tema.html`, se houver) com o padrão novo, nos dois temas e com os estados lado a lado.
5. Se a lição serve para qualquer sistema, registre-a em "O que a prática mostrou".

Edições pontuais; nada específico de um projeto (cliente, dados, caminhos); toda regra é verificável olhando a tela ou o código.

### O que a prática mostrou

Máximo de 10 linhas; para entrar outra, junte duas ou tire a menos útil.

- Gaveta mobile que só abre é o defeito mais comum: teste fechar pelo fundo, por Esc, pelo botão e ao clicar num item.
- Tela de validação (`validacao-tema.html`, nesta pasta) só prova o padrão se mostrar os dois temas e os estados lado a lado; o estado padrão sozinho esconde falhas.
- Usar as classes da skill (Tailwind) diverge menos do padrão do que traduzir os valores para CSS à mão.
- Em CSS à mão, seletor genérico vaza para o componente novo sem erro no console (`.sel` do select virou a linha da tabela; `svg{stroke}` dos ícones contornou o gráfico): prefixe estados (`is-sel`), isole o componente (`#chart svg *{stroke:none}`) e confira posição e captura. O mesmo vale para `display` de classe vencendo o atributo `hidden` (inclua `[hidden]{display:none!important}`) e para texto `sr-only` absoluto escapando de área rolável sem `position:relative`.
- Indicador: seta vermelha aponta para baixo e 0% leva traço, não seta; métrica em que subir é ruim gera seta verde para cima com sentido de alerta — troque a métrica pelo seu oposto.
- Controle que muda um estado precisa atualizar tudo o que depende dele, não só a própria aparência: o alternador troca a visão, "marcar todas como lidas" apaga o ponto do sino. Na validação, clique e confira o efeito, não o botão.
- Gráfico de painel: valide a cor contra as duas superfícies antes de usar e mantenha cor só na marca e no ícone de variação; o número fica na cor de texto.
- Derivar sem ler o código da referência erra o detalhe: ao conferir com o Kan, 404 era à esquerda e sem ícone, erro de login ficava abaixo do campo e a tabela não tinha caixa. Marque "derivada" e confronte com o código-fonte assim que puder; ao confrontar, procure também na tela de validação o que a própria skill proíbe (havia botão vermelho com a regra "não existe botão vermelho").
- Quando o usuário decide diferente da referência (status com ponto de cor, código do erro como fundo), registre na regra "decisão do usuário, diferente do Kan" para a próxima conferência não desfazer a escolha.

## Fonte

Valores extraídos do CSS compilado de uma instância do Kan e do código-fonte correspondente de `github.com/kanbn/kan`: `src/styles/globals.css`, `tooling/tailwind/web.ts`, `components/{Dashboard,SideNavigation,ReactiveButton,Button,Input,Toggle,Checkbox,modal,menuStyles,Popup,Badge,UserMenu,WorkspaceMenu,SettingsLayout}.tsx`, `views/{boards,board,card,settings}`.
