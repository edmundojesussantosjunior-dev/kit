# DESIGN — Estoque

Direção de arte da skill `padrao-design-sistemas` em CSS puro (decisão D4). Sóbrio, monocromático e denso: quase tudo é cinza, cor só diz estado, borda fina no lugar de sombra. Valor novo entra primeiro no bloco `:root` de `web/estilo.css` e nesta tabela; fora dele, cor, tamanho de texto e raio só por variável.

## Tokens

| Papel | Variável | Claro | Escuro |
|---|---|---|---|
| Fundo da janela | `--fundo` | 97,3% | `#0e0e10` |
| Gaveta do menu | `--menu` | 97,3% | `#141416` |
| Painel e campos | `--superficie` | 98,8% | `#0e0e10` |
| Janela e aviso | `--flutuante` | branco | `#141416` |
| Passar o mouse, item atual | `--realce` | 95,3% | `#1a1b1d` |
| Bloco carregando, fundo de etiqueta | `--esqueleto` | 92,9% | `#202123` |
| Divisórias / contorno de campo / foco | `--borda` / `--borda-campo` / `--borda-foco` | 92,9% / 85,9% / 44% | `#202123` / `#38393d` / `#8f939b` |
| Texto / secundário / menu | `--texto` / `--texto-2` / `--texto-menu` | 9% / 43% / `#525252` | `#f7f8f8` / `#8f939b` / `#8f939b` |
| Botão primário e o texto dele | `--primario` / `--sobre-primario` | 9% / 98,8% | `#f7f8f8` / `#0e0e10` |
| Botão secundário | `--secundario` | 98,8% | `#202123` |
| Erro escrito | `--erro` | `#dc2626` | `#f87171` |
| Ponto de estado | `--ponto-bom`, `-aviso`, `-ruim`, `-neutro` | verde, âmbar, vermelho, cinza | iguais; neutro `#7c8088` |

Percentual = `hsl(0 0% N%)`.

| Grupo | Valores |
|---|---|
| Texto | `--t-mini` 11, `--t-pequeno` 12, `--t-base` 13 (14 no celular), `--t-titulo` 16, `--t-entrada` 20, `--t-campo` 13 (16 no celular) |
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
| Etiqueta com ponto | `.etiqueta-bom`, `-aviso`, `-ruim`, `-neutro` | `etiqueta` |
| Paginação | `.paginacao` | `paginacao` |
| Campo e formulário (direto na página, até 440 px) | `.campo`, `.controle`, `.formulario` | `campo`, `formulario` |
| Campo de número: texto com `inputmode="numeric"`, aceita `1000` e `1.000`; a recusa diz como escrever ou os limites | `.controle` | `campo` com `limites` |
| Janela | `.janela-pequena` (400), `.janela-media` (550) | `abrirJanela` |
| Aviso | `.aviso` | `avisar` |
| Carregando, vazio, erro | `.carregando`, `.estado` | `carregando`, `vazio`, `falha`, `carregar` |

Não há botão vermelho: excluir é botão primário com o verbo. Uma ação primária por tela.

## Catálogo de telas

| Tela | Endereço | Quem | O que tem |
|---|---|---|---|
| Entrada | qualquer, sem sessão | todos | nome do sistema, usuário, senha com mostrar, Entrar; erro abaixo dos campos |
| Produtos | `#/produtos` | todos | busca, filtro Todos / Estoque baixo, tabela, etiqueta de estoque baixo, paginação; admin: Novo produto, editar, arquivar |
| Produto e movimentos | `#/produtos/:id` | todos | trilha, ficha com saldo, Registrar movimento, histórico com estorno, paginação |
| Usuários | `#/usuarios` | admin | tabela com papel e situação, Novo usuário, editar |
| Trocar senha | `#/senha` | todos | senha atual e nova |
| Sem permissão, não encontrada | — | todos | motivo e volta para Produtos |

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
