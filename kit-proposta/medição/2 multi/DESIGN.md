# DESIGN — Estoque

Direção de arte da skill `padrao-design-sistemas` em CSS puro (decisão D4). Superfícies em cinza, borda fina no lugar de sombra e a cor nos pontos que guiam o olho: marca, pessoas, item atual, links, estados, indicadores e gráfico. Tela sem nenhum deles está incompleta (FR12). Valor novo entra primeiro no bloco `:root` de `web/estilo.css` e nesta tabela; fora dele, cor, tamanho de texto e raio só por variável.

## Tokens

| Papel | Variável | Claro | Escuro |
|---|---|---|---|
| Fundo da janela | `--fundo` | 97,3% | `#0e0e10` |
| Gaveta do menu | `--menu` | 97,3% | `#141416` |
| Painel e campos | `--superficie` | 98,8% | `#0e0e10` |
| Janela e aviso | `--flutuante` | branco | `#141416` |
| Passar o mouse, item atual | `--realce` | 95,3% | `#1a1b1d` |
| Bloco carregando, fundo de etiqueta | `--esqueleto` | 92,9% | `#202123` |
| Número da página de erro | `--codigo-de-fundo` | 92,9% | `#1a1b1d` |
| Divisórias / contorno de campo / foco | `--borda` / `--borda-campo` / `--borda-foco` | 92,9% / 85,9% / 44% | `#202123` / `#38393d` / `#8f939b` |
| Texto / secundário / menu | `--texto` / `--texto-2` / `--texto-menu` | 9% / 43% / `#525252` | `#f7f8f8` / `#8f939b` / `#8f939b` |
| Botão primário e o texto dele | `--primario` / `--sobre-primario` | 9% / 98,8% | `#f7f8f8` / `#0e0e10` |
| Botão secundário | `--secundario` | 98,8% | `#202123` |
| Erro escrito | `--erro` | `#dc2626` | `#f87171` |
| Acento: link, item atual, barra, gráfico | `--acento` | `#4f46e5` | `#818cf8` |
| Fundo da marca e da etapa / texto sobre ele | `--marca` / `--sobre-marca` | `#4338ca` / branco | iguais |
| Avatar, uma cor por pessoa | `--pessoa-1` a `--pessoa-6` | índigo, verde-água, âmbar, rosa, azul, roxo | iguais |
| Ícone de selo e de variação | `--tom-bom`, `-aviso`, `-ruim`, `-info` | `#15803d`, `#b45309`, `#dc2626`, `#1d4ed8` | `#4ade80`, `#f59e0b`, `#f87171`, `#93c5fd` |
| Ponto de estado | `--ponto-bom`, `-aviso`, `-ruim`, `-neutro` | verde, âmbar, vermelho, cinza | iguais; neutro `#7c8088` |

Percentual = `hsl(0 0% N%)`.

| Grupo | Valores |
|---|---|
| Texto | `--t-mini` 11, `--t-pequeno` 12, `--t-base` 13 (14 no celular), `--t-titulo` 16, `--t-entrada` 20, `--t-erro` 24 (30 a partir de 1024 px), `--t-codigo` 360 (600 a partir de 1024 px, só o número da página de erro; em tela estreita, 56% da largura do bloco, para não cortar), `--t-campo` 13 (16 no celular) |
| Raio | `--r-1` 4, `--r-2` 6 (botão, campo), `--r-3` 8 (painel), `--r-4` 12 (janela, aviso), `--r-pilula` |
| Espaço | `--e-1` 4, `--e-2` 8, `--e-3` 12, `--e-4` 16, `--e-5` 20, `--e-6` 24, `--e-8` 32, `--e-12` 48 |
| Alvo | `--alvo` 34 no computador, 44 até 767 px |

O tema segue o aparelho; `data-tema="claro"` ou `"escuro"` no `<html>` força um deles.

**Onde diverge da skill:** fonte do sistema; texto base de 13 px (a raiz de 14 px com 0,8rem fica pequena sem a Plus Jakarta Sans); foco visível em tudo (FR8); texto secundário em 43%, para passar de 4,5:1 sobre o realce; sem seletor de empresa, novidades nem menu recolhido no computador; tema e Sair direto no rodapé do menu; até 1023 px a tabela vira blocos em vez de rolar de lado (FR9).

## Componentes

| Componente | Classe | Função em `base.ts` |
|---|---|---|
| Botão | `.botao`, `.botao-primario`, `.botao-largo` | `botao` |
| Botão de ícone | `.botao-icone` | `botaoDeIcone` |
| Título da tela com ações | `.cabecalho`, `.acoes` | `cabecalho` |
| Caminho de volta | `.trilha` | — |
| Dados do registro (`<dl>` de `<div>`) | `.ficha` | — |
| Busca e filtros | `.filtros` com `.campo` | `campo` |
| Tabela (`numero` alinha à direita: números e ações) | `.tabela`, `.numero` | `tabela` |
| Etiqueta com ponto | `.etiqueta-bom`, `-acento`, `-aviso`, `-ruim`, `-neutro` | `etiqueta` |
| Pessoa com iniciais | `.pessoa`, `.avatar` | `pessoa(id, nome)` |
| Selo: ícone em quadrado de cor suave | `.selo-acento`, `-bom`, `-aviso`, `-ruim`, `-info`, `-neutro` | `selo(icone, tom)` |
| Indicador (`<dl class="indicadores">` de `<div class="indicador">`: `dt`, `dd.valor`, selo, `dd.variacao`) | `.variacao-alta`, `-queda`, `-igual` | — |
| Cartão com título | `.cartao`, `.cartao-topo` | — |
| Gráfico de barras em SVG; medida em atributo, cor em classe | `.grafico`, `.barra-do-dia`, `.alvo-do-dia`, `.eixo` | `svg` |
| Quanto dura: texto e barra | `.duracao`, `-aviso`, `-ruim` | `dura`, em `reposicao.ts` |
| Etapas da tarefa (`<ol>`; atual com `aria-current="step"`) | `.etapas`, `.etapa-numero`, `.etapa-feita` | — |
| Número com ponto de significado (classe no `<dt>`) | `.ponto` com `.ponto-bom`, `-aviso`, `-ruim`, `-acento` | — |
| Paginação | `.paginacao` | `paginacao` |
| Campo e formulário (direto na página, até 440 px) | `.campo`, `.controle`, `.formulario` | `campo`, `formulario` |
| Campo de número: texto com `inputmode="numeric"`, aceita `1000` e `1.000`; a recusa diz como escrever ou os limites | `.controle` | `campo` com `limites` |
| Janela | `.janela-pequena` (400), `.janela-media` (550) | `abrirJanela` |
| Aviso | `.aviso` | `avisar` |
| Carregando, vazio, erro de um bloco | `.carregando`, `.estado` | `carregando`, `vazio`, `falha`, `carregar` |
| Página de erro (tela inteira) | `.erro-pagina`, `.erro-codigo`, `.erro-titulo`, `.erro-frase` | `paginaDeErro(codigo, titulo, frase, ...acoes)` |
| Alerta em linha, ligado à tarefa | `.alerta` | `alerta(titulo, texto, acao)` |
| Escolher ou soltar arquivo | `.zona`, `.zona-arquivo` | em `importacao.ts` |
| Link no meio do texto | `.link` | — |
| Parte da página com título próprio (`<section>` com `<h2>`) | `.secao` | — |
| Andamento de envio em blocos (`<progress>`) | `.andamento` | — |
| Campo de arquivo | `.controle` | `campo` com `tipo: "file"` |

Não há botão vermelho: excluir é botão primário com o verbo. Uma ação primária por tela.

## Catálogo de telas

| Tela | Endereço | Quem | O que tem |
|---|---|---|---|
| Entrada | qualquer, sem sessão | todos | nome do sistema, usuário, senha com mostrar, Entrar; erro abaixo dos campos |
| Início | `#/inicio` | todos | indicadores de 30 dias, saídas por dia (gráfico e tabela), o que acaba primeiro |
| Produtos | `#/produtos` | todos | busca, filtro Todos / Estoque baixo, tabela, etiqueta de estoque baixo, paginação; admin: Novo produto, editar, arquivar |
| Produto e movimentos | `#/produtos/:id` | todos | trilha, ficha com saldo, Registrar movimento, histórico com estorno, paginação |
| Usuários | `#/usuarios` | admin | tabela com papel e situação, Novo usuário, editar |
| Reposição | `#/reposicao` | todos | período 30 ou 90 dias, tabela do que acaba primeiro, Exportar |
| Importar produtos | `#/importar` | admin | escolher a planilha, conferência antes de gravar, andamento, resultado com conciliação, recusadas para baixar, importações anteriores com desfazer |
| Trocar senha | `#/senha` | todos | senha atual e nova |
| Não encontrada | qualquer endereço que não existe, ou `#/produtos/:id` de produto que não existe | todos | página de erro 404 |
| Sem permissão | tela de admin aberta por operador | operador | página de erro 403, com quem está na conta |
| Falha ao abrir | qualquer, sem resposta do servidor na abertura | todos | página de erro 500 |

## Onde a cor aparece

A moldura traz sempre a marca, o avatar da pessoa e o item atual em índigo. Além dela, cada tela tem (FR12):

| Tela | Elementos com cor |
|---|---|
| Entrada | `.marca` |
| Início | `.selo-acento`, `.selo-aviso`, `.selo-bom`, `.selo-info`, `.variacao-alta`, `.barra-do-dia`, `.duracao` |
| Produtos | link da tabela, `.etiqueta-aviso`, `.medidor` |
| Produto e movimentos | `.etiqueta-bom`, `.etiqueta-acento`, `.avatar`, `.medidor` |
| Usuários | `.avatar`, `.etiqueta-acento`, `.etiqueta-bom` |
| Reposição | `.duracao`, `.duracao-aviso`, `.duracao-ruim` |
| Importar produtos | `.etapas`, `.ponto-bom`, `.ponto-aviso`, `.ponto-ruim`, `.andamento` |
| Trocar senha | `.selo-acento` |
| Não encontrada | `.link` |
| Sem permissão | `.avatar` |
| Falha ao abrir | `.marca` |

## Padrão por tela

Peça por peça, onde está o que a skill `padrao-design-sistemas` pede em `references/`. **Antes de fazer ou mudar uma tela, leia a seção citada, não só esta linha.** `tools/checar_mudancas.py` confere (FR13). `diverge` precisa de decisão no `PLAN.md` §3.

| Tela | Seção da skill | Peça | Onde |
|---|---|---|---|
| Moldura | Moldura e menu | nome do sistema com marca | `web/index.html`: `.marca` |
| Moldura | Moldura e menu | item atual destacado | `web/src/principal.ts`: `aria-current` |
| Moldura | Moldura e menu | pessoa com avatar | `web/index.html`: `.avatar` |
| Moldura | Moldura e menu | tema e sair | `web/index.html`: `tema`, `sair` |
| Moldura | Moldura e menu | recolher o menu | diverge (D20): são 7 itens curtos; no celular o menu já some |
| Moldura | Moldura e menu | gaveta no celular | `web/src/principal.ts`: `.is-aberto` |
| Início, Produtos, Produto e movimentos, Usuários, Reposição, Importar produtos, Trocar senha | Página comum e estados | título à esquerda | `web/src/base.ts`: `.cabecalho` |
| Início, Produtos, Produto e movimentos, Usuários, Reposição, Importar produtos, Trocar senha | Página comum e estados | ação principal à direita | `web/src/base.ts`: `.acoes` |
| Início, Produtos, Produto e movimentos, Usuários, Reposição, Importar produtos, Trocar senha | Página comum e estados | carregando em blocos | `web/src/base.ts`: `.carregando` |
| Início, Produtos, Produto e movimentos, Usuários, Reposição, Importar produtos, Trocar senha | Página comum e estados | vazio com ícone e frase | `web/src/base.ts`: `.estado` |
| Início, Produtos, Produto e movimentos, Usuários, Reposição, Importar produtos, Trocar senha | Página comum e estados | ação no vazio | `web/src/produtos.ts`: `Cadastrar o primeiro` |
| Início, Produtos, Produto e movimentos, Usuários, Reposição, Importar produtos, Trocar senha | Página comum e estados | falha com tentar de novo | `web/src/base.ts`: `Tentar de novo` |
| Entrada | Autenticação (login, cadastro, recuperar senha) | fundo em gradiente | `web/estilo.css`: `.entrada`, `radial-gradient` |
| Entrada | Autenticação (login, cadastro, recuperar senha) | nome do sistema | `web/src/entrada.ts`: `.marca` |
| Entrada | Autenticação (login, cadastro, recuperar senha) | título | `web/src/entrada.ts`: `Bem-vindo de volta` |
| Entrada | Autenticação (login, cadastro, recuperar senha) | mostrar senha | `web/src/base.ts`: `Mostrar senha` |
| Entrada | Autenticação (login, cadastro, recuperar senha) | erro abaixo do campo | `web/src/base.ts`: `.erro-do-campo` |
| Entrada | Autenticação (login, cadastro, recuperar senha) | botão na largura toda | `web/src/entrada.ts`: `.botao-largo` |
| Entrada | Autenticação (login, cadastro, recuperar senha) | recuperar senha | diverge (D20): o sistema não envia e-mail; quem esquece pede a um admin (LEIA.md) |
| Não encontrada | Páginas de erro (404, 500, sem permissão) | código como fundo | `web/src/base.ts`: `.erro-codigo` |
| Não encontrada | Páginas de erro (404, 500, sem permissão) | código para leitor de tela | `web/src/base.ts`: `Erro `, `.so-leitor` |
| Não encontrada | Páginas de erro (404, 500, sem permissão) | título | `web/src/base.ts`: `.erro-titulo` |
| Não encontrada | Páginas de erro (404, 500, sem permissão) | frase | `web/src/base.ts`: `.erro-frase` |
| Não encontrada | Páginas de erro (404, 500, sem permissão) | ação primária | `web/src/principal.ts`: `Ir para o início` |
| Não encontrada | Páginas de erro (404, 500, sem permissão) | ação secundária | `web/src/principal.ts`: `Ir para Produtos` |
| Sem permissão | Páginas de erro (404, 500, sem permissão) | código como fundo | `web/src/base.ts`: `.erro-codigo` |
| Sem permissão | Páginas de erro (404, 500, sem permissão) | código para leitor de tela | `web/src/base.ts`: `Erro `, `.so-leitor` |
| Sem permissão | Páginas de erro (404, 500, sem permissão) | título | `web/src/base.ts`: `.erro-titulo` |
| Sem permissão | Páginas de erro (404, 500, sem permissão) | frase | `web/src/base.ts`: `.erro-frase` |
| Sem permissão | Páginas de erro (404, 500, sem permissão) | ação primária | `web/src/principal.ts`: `Ir para o início` |
| Sem permissão | Páginas de erro (404, 500, sem permissão) | ação secundária | `web/src/principal.ts`: `Voltar` |
| Falha ao abrir | Páginas de erro (404, 500, sem permissão) | código como fundo | `web/src/base.ts`: `.erro-codigo` |
| Falha ao abrir | Páginas de erro (404, 500, sem permissão) | código para leitor de tela | `web/src/base.ts`: `Erro `, `.so-leitor` |
| Falha ao abrir | Páginas de erro (404, 500, sem permissão) | título | `web/src/base.ts`: `.erro-titulo` |
| Falha ao abrir | Páginas de erro (404, 500, sem permissão) | frase | `web/src/base.ts`: `.erro-frase` |
| Falha ao abrir | Páginas de erro (404, 500, sem permissão) | ação primária | `web/src/principal.ts`: `Tentar de novo` |
| Falha ao abrir | Páginas de erro (404, 500, sem permissão) | ação secundária | diverge (D20): sem o servidor não há outra página para onde ir |
| Não encontrada | Páginas de erro (404, 500, sem permissão) | código de referência na 500 | diverge (D20): só vale na 500 |
| Sem permissão | Páginas de erro (404, 500, sem permissão) | código de referência na 500 | diverge (D20): só vale na 500 |
| Falha ao abrir | Páginas de erro (404, 500, sem permissão) | código de referência na 500 | diverge (D20): o servidor não respondeu, não há registro para citar |
| Início | Painel inicial com indicadores (dashboard) | filtro de período | diverge (D20): a API do Início só conta 30 dias (D17); o período fica escrito na tela |
| Início | Painel inicial com indicadores (dashboard) | indicadores | `web/src/painel.ts`: `.indicador` |
| Início | Painel inicial com indicadores (dashboard) | variação com ícone | `web/src/painel.ts`: `.variacao-alta`, `.variacao-queda` |
| Início | Painel inicial com indicadores (dashboard) | gráfico com título e frase | `web/src/painel.ts`: `Saídas por dia`, `.cartao-frase` |
| Início | Painel inicial com indicadores (dashboard) | ver como tabela | `web/src/painel.ts`: `Ver como tabela` |
| Início | Painel inicial com indicadores (dashboard) | valor ao apontar | `web/src/painel.ts`: `title`, `.alvo-do-dia` |
| Início | Painel inicial com indicadores (dashboard) | lista com ver tudo | `web/src/painel.ts`: `Ver tudo` |
| Início | Painel inicial com indicadores (dashboard) | vazio dentro do cartão | `web/src/painel.ts`: `Nenhuma saída no período` |
| Produto e movimentos | Detalhe de registro | caminho de volta | `web/src/movimentos.ts`: `.trilha` |
| Produto e movimentos | Detalhe de registro | painel de atributos | diverge (D20): são três dados; ficam em linha acima do histórico, que precisa da largura |
| Produto e movimentos | Detalhe de registro | ações do registro | `web/src/movimentos.ts`: `registrar` |
| Importar produtos | Assistente em etapas (wizard) | etapas com a atual marcada | `web/src/importacao.ts`: `aria-current`, `.etapa-numero` |
| Importar produtos | Assistente em etapas (wizard) | check na etapa feita | `web/src/importacao.ts`: `.etapa-feita`, `icone("feito")` |
| Importar produtos | Assistente em etapas (wizard) | etapa por extenso no celular | `web/src/importacao.ts`: `.etapa-resumo` |
| Importar produtos | Assistente em etapas (wizard) | voltar à esquerda | `web/src/importacao.ts`: `.acoes-voltar` |
| Importar produtos | Assistente em etapas (wizard) | cancelar | diverge (D20): é página, não janela; Voltar desiste sem gravar nada, e o que já entrou se desfaz na lista |
| Importar produtos | Assistente em etapas (wizard) | ação final com contagem | `web/src/importacao.ts`: `Importar ${formatarNumero(entram)} produtos` |
| Importar produtos | Upload de arquivo | zona de soltar | `web/src/importacao.ts`: `.zona` |
| Importar produtos | Upload de arquivo | escolher pelo teclado | `web/src/importacao.ts`: `escolha no computador` |
| Importar produtos | Upload de arquivo | tipos e tamanho máximo | `web/src/importacao.ts`: `CSV de até 5 MB` |
| Importar produtos | Upload de arquivo | arquivo escolhido com nome e tamanho | `web/src/importacao.ts`: `.zona-arquivo` |
| Importar produtos | Alertas fixos (banner) | alerta em linha | `web/src/importacao.ts`: `alerta(` |
| Importar produtos | Alertas fixos (banner) | faixa de sistema | diverge (D20): sem servidor não há tela aberta para mostrar a faixa; a falha aparece em cada busca |
| Produtos | Tabela de dados | busca com lupa | `web/src/produtos.ts`: `icone("lupa")` |
| Produtos | Tabela de dados | filtros | `web/src/produtos.ts`: `situacao` |
| Produtos | Tabela de dados | estado com ponto de cor | `web/src/produtos.ts`: `etiqueta(` |
| Produtos | Tabela de dados | ações da linha | `web/src/produtos.ts`: `botaoDeIcone(` |
| Produtos | Tabela de dados | ordenar por coluna | diverge (D20): a lista vem por nome, em páginas; ordenar por outra coluna pede mudança na API |
| Produtos | Tabela de dados | paginação | `web/src/produtos.ts`: `paginacao(` |
| Produtos | Tabela de dados | limpar filtros no vazio | `web/src/produtos.ts`: `Limpar filtros` |
| Usuários | Tabela de dados | busca com lupa | diverge (D20): são poucas pessoas, numa lista só |
| Usuários | Tabela de dados | filtros | diverge (D20): são poucas pessoas, numa lista só |
| Usuários | Tabela de dados | estado com ponto de cor | `web/src/usuarios.ts`: `etiqueta(` |
| Usuários | Tabela de dados | ações da linha | `web/src/usuarios.ts`: `botaoDeIcone(` |
| Usuários | Tabela de dados | ordenar por coluna | diverge (D20): são poucas pessoas, numa lista só |
| Usuários | Tabela de dados | paginação | diverge (D20): são poucas pessoas, numa lista só |
| Usuários | Tabela de dados | limpar filtros no vazio | diverge (D20): não há filtro |
| Reposição | Tabela de dados | busca com lupa | diverge (D20): a tela responde o que acaba primeiro; procurar produto é em Produtos |
| Reposição | Tabela de dados | filtros | `web/src/reposicao.ts`: `periodo` |
| Reposição | Tabela de dados | estado com ponto de cor | `web/src/reposicao.ts`: `.duracao-aviso`, `.duracao-ruim` |
| Reposição | Tabela de dados | ações da linha | diverge (D20): só leitura; o nome leva ao produto |
| Reposição | Tabela de dados | ordenar por coluna | diverge (D20): a ordem é a resposta da tela |
| Reposição | Tabela de dados | paginação | `web/src/reposicao.ts`: `paginacao(` |
| Reposição | Tabela de dados | limpar filtros no vazio | diverge (D20): o período não esvazia a lista |
| Produtos, Usuários, Importar produtos | Janela e confirmação | título e fechar | `web/src/base.ts`: `.janela-topo` |
| Produtos, Usuários, Importar produtos | Janela e confirmação | rodapé com as ações à direita | `web/src/base.ts`: `.rodape-do-formulario` |
| Produtos, Usuários, Importar produtos | Janela e confirmação | confirmação com o verbo no botão | `web/src/produtos.ts`: `Arquivar` |
| — | Alternador de visão (Listas / Calendário) | todas | não se aplica: uma visão só por tela |
| — | Calendário (mês) | todas | não se aplica: nenhum registro tem data marcada |
| — | Formulário de página inteira (cadastro longo) | todas | não se aplica: nenhum cadastro passa de 4 campos; Trocar senha tem 2 |
| — | Lista de notificações | todas | não se aplica: o sistema não avisa ninguém |
| — | Paleta de comandos | todas | não se aplica: são 7 telas, todas no menu |

## Como as telas usam `base.ts` e `api.ts`

```ts
type Tela = (c: { area: HTMLElement; usuario: Usuario; conferirConta: () => void; sinal: AbortSignal; id: number }) => void
el(nome, { atributo, onclick }, ...filhos)            // texto sempre como texto
cabecalho(titulo, ...acoes)   botao(rotulo, aoClicar, { primario, icone, id })   botaoDeIcone(icone, rotulo, aoClicar, id)
tabela(rotulo, [{ titulo, numero }], linhas)   etiqueta(texto, tom)   paginacao(pagina, irPara)   vazio(titulo, texto, acao)
carregar(area, sinal, (sinal) => api.…(…, sinal), (dados) => Node): () => Promise<void>   // devolve "buscar de novo"
campo({ nome, rotulo, tipo, valor, ajuda, opcoes, limites, atributos })   formulario({ conteudo, acao, aoEnviar, aoCancelar })
abrirJanela(titulo, (fechar) => Node, "pequena" | "media")   avisar(mensagem, "certo" | "erro")
oferecerRecarga(titulo, mensagem, () => api.… , (atual) => { … })   // no erro `versao-antiga`: busca os dados atuais e reabre a edição
```
```ts
export const telaDeProdutos: Tela = ({ area, usuario, sinal }) => {
  const lista = el("div");
  const recarregar = carregar(lista, sinal, (s) => api.produtos({ busca, pagina }, s), (p) => p.total === 0 ? vazio("Nenhum produto", "…") : el("div", {}, tabela(…), paginacao(p, ir)));
  const novo = () => abrirJanela("Novo produto", (fechar) => formulario({
    conteudo: [campo({ nome: "nome", rotulo: "Nome", atributos: { required: true } })], acao: "Salvar", aoCancelar: fechar,
    aoEnviar: async ({ nome = "" }) => { await api.criarProduto({ … }); fechar(); avisar("Produto criado."); await recarregar(); } }));
  area.append(cabecalho("Produtos", usuario.papel === "admin" ? botao("Novo produto", novo, { primario: true, icone: "mais" }) : null), lista);
};
```
- `nome` do campo é o `campo` do erro da API. Lance o erro, não o trate: `formulario` o mostra no lugar certo.
- Enquanto a lista busca de novo, a `.tabela` dentro da área de `carregar` esmaece, em qualquer nível.
- Movimento: `const chave = crypto.randomUUID()` dentro de `montar` da janela, fora de `aoEnviar`.
- Botão de linha recebe `id` estável (`editar-7`): é por ele que o foco volta depois de redesenhar a lista.
- Confirmar é `abrirJanela` com `formulario` cujo `conteudo` é só o texto. Número é `campo` com `limites: [0, 1_000_000]` e chega como texto: `lerNumero(minimo)`, de `numero.ts`; na tela, `formatarNumero` (FR11).
