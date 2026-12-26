# Componentes específicos

Referência da skill `padrao-design-sistemas` (§9). Leia o `SKILL.md` antes e, daqui, só a seção que vai usar.

## Alertas fixos (banner)

**Peças:** alerta em linha · faixa de sistema

- **Banner de sistema** — *conferido com o Kan (`ApiUnavailableBanner.tsx`)*: falha que afeta a aplicação inteira (API fora do ar, manutenção). `role="alert"`, `fixed inset-x-0 top-0 z-50 border-b border-red-300 bg-red-50 px-4 py-3 text-center text-sm text-red-900` (escuro `border-red-900 bg-red-950 text-red-100`), sem ícone; link de ajuda `font-semibold underline`. Some sozinho quando a falha passa.
- **Alerta em linha** — *derivado do toast*: aviso que fica na tela, ligado a uma página ou formulário (plano vencendo, somente leitura, falha ao salvar). `flex items-start gap-3 rounded-lg border border-light-300 bg-light-50 px-4 py-3` (escuro `border-dark-300 bg-dark-100`), topo do conteúdo `mb-6`. Cor **só no ícone** 16 px: info `HiOutlineInformationCircle` `text-light-900`, sucesso `HiOutlineCheckCircle` `green-400`, aviso `HiOutlineExclamationTriangle` `amber-500`, erro `HiOutlineExclamationCircle` `red-400`. Título `text-sm font-medium` + descrição `text-xs text-light-900`; ação `xs` à direita e X se dispensável. Erro `role="alert"`, demais `role="status"`.
- Toast é para confirmação passageira; banner, para o que exige atenção.

## Upload de arquivo

**Peças:** zona de soltar · escolher pelo teclado · tipos e tamanho máximo · arquivo escolhido com nome e tamanho

*anexo simples conferido com o Kan (`AttachmentUpload.tsx`); zona de soltar com lista é derivada*
- Anexo simples (Kan): botão de ícone fantasma (clipe) que abre `input type=file` oculto; a área ao redor aceita soltar arquivo: `rounded-lg border-2 border-dashed border-transparent transition-colors`, arrastando `border-light-300 bg-light-100` (escuro `border-dark-300 bg-dark-100`). Enviando: spinner no botão. Sucesso e erro em toast ("Falha no envio").
- Zona de soltar (derivada, para formulários com vários arquivos): `flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-light-600 bg-light-50 px-6 py-8 text-center` (escuro `border-dark-600 bg-dark-50`); ícone `HiOutlineArrowUpTray` 24 px `text-light-800`; texto `text-sm` "Arraste arquivos ou **escolha no computador**" (trecho em `font-semibold underline`); ajuda `text-xs text-light-900` com tipos e tamanho máximo ("PDF, PNG ou JPG até 10 MB").
- Arrastando por cima: `border-light-800 bg-light-100` (escuro `border-dark-800 bg-dark-100`). A zona é um botão focável (Enter/Espaço abre o seletor); o `input type=file` fica `sr-only`.
- Lista abaixo `mt-3 space-y-2`; item `flex items-center gap-3 rounded-md border border-light-300 px-3 py-2 text-sm` (escuro `border-dark-300`): `HiOutlineDocument` 16 px, nome com `truncate` + tamanho `text-xs text-light-900`, e à direita o estado:
  - enviando: barra `h-1 w-24 rounded-full bg-light-300` com preenchimento `bg-light-1000` (escuro `bg-dark-300` / `bg-dark-1000`) + porcentagem `text-xs tabular-nums`, botão X para cancelar;
  - concluído: `HiOutlineCheckCircle` 16 px `green-400` + X para remover;
  - erro: mensagem `text-xs text-red-600 dark:text-red-400` que diz o motivo ("Maior que 10 MB") + botão `xs` "Tentar de novo" quando fizer sentido.
- Tipo e tamanho são conferidos antes de enviar e de novo no servidor (skill `proteger-sistema`); o nome do arquivo é mostrado como texto, nunca como HTML.
- Em formulário ou modal, a mesma zona ocupa a largura do campo, com rótulo acima como qualquer campo.

## Lista de notificações

**Peças:** sino com ponto · painel de notificações · grupos por dia · marcar como lida

*derivada: dropdown e itens de lista*
- Gatilho: botão de ícone `HiOutlineBell` 16 px na sidebar, ao lado da busca; com não lidas, ponto `h-2 w-2 rounded-full bg-indigo-600` no canto (contagem só se > 0, em `text-[11px]` dentro de badge). `aria-label` com a contagem ("Notificações, 3 não lidas"). Marcar como lida (uma ou todas) atualiza o sino na hora: o ponto some quando não sobra nenhuma, e o `aria-label` volta a "Notificações". "Marcar todas como lidas" fica desabilitado sem não lidas.
- Painel flutuante `w-[360px] max-h-[480px]` com a caixa do dropdown (§9 Dropdown), `p-0`. Cabeçalho `flex justify-between px-4 py-3 border-b`: H2 "Notificações" + botão fantasma `xs` "Marcar todas como lidas". Abas opcionais "Todas" / "Não lidas" (§9 Abas).
- Item `flex gap-3 px-4 py-3 text-sm hover:bg-light-200` (escuro `hover:bg-dark-400`), separados por `divide-y divide-light-200`: avatar 24 px ou ícone do tipo; texto com **quem** em `font-medium` + o que aconteceu; tempo relativo `text-xs text-light-900` ("há 5 min", com a data completa no `title`). Não lida: ponto índigo 8 px à direita e texto `text-light-1000`; lida: texto `text-light-900`, sem ponto. Clicar abre o item e marca como lida.
- Agrupamento por "Hoje", "Ontem", "Antes" em `px-4 pt-3 pb-1 text-[11px] font-medium text-light-900`.
- Vazio: estado vazio compacto (`HiOutlineBell` 24 px + "Nada novo por aqui"). Carregando: 3 itens skeleton. Rodapé opcional "Ver todas" levando à página com a mesma lista no container de 1100 px.
- Fecha por Esc, clique fora e ao abrir um item; no celular vira gaveta pela direita (`w-80`).

## Paleta de comandos

**Peças:** atalho de teclado · busca de comandos

aberta pela lupa ou atalho, com um campo que filtra as telas e ações pelo nome; todos os itens de navegação têm atalho de sequência (`G` + letra).

## Barra de medida

Progresso, duração, cota (`<progress>` ao lado do número, `aria-hidden`):
- Escala pelo **maior valor da lista**, nunca um teto fixo: com teto, 106 e 453 dias ficavam com a mesma largura.
- Valor parcial ou atípico (conta de poucos dias, estimativa) não define a escala; passando dela, a barra fica cheia.
- Na validação, confira que valores diferentes dão larguras diferentes.
