import { ErroDaApi, type Pagina, type Usuario } from "./api.js";
import { erroDoNumero, formatarNumero } from "./numero.js";

/** O que toda tela recebe da rota. */
export interface Contexto {
  /** Onde a tela se desenha; já vem vazia. */
  area: HTMLElement;
  usuario: Usuario;
  /** Chame depois de mudar uma pessoa: se for a da sessão, o menu mostra o nome novo. */
  conferirConta: () => void;
  /** Abortado quando a pessoa sai da tela. */
  sinal: AbortSignal;
  /** O número do endereço; 0 em rota sem ele. */
  id: number;
}
export type Tela = (contexto: Contexto) => void;

export type Filho = Node | string | null;
type Valor = string | number | boolean | undefined | ((evento: Event) => void);

/** Cria o elemento. Texto entra sempre como texto, nunca como HTML (FR2); `onclick` e afins recebem função. */
export function el<K extends keyof HTMLElementTagNameMap>(nome: K, atributos: Record<string, Valor> = {}, ...filhos: Filho[]): HTMLElementTagNameMap[K] {
  const criado = document.createElement(nome);
  for (const [atributo, valor] of Object.entries(atributos)) {
    if (typeof valor === "function") criado.addEventListener(atributo.slice(2), valor);
    else if (valor !== undefined && valor !== false) criado.setAttribute(atributo, valor === true ? "" : String(valor));
  }
  criado.append(...filhos.filter((filho) => filho !== null));
  return criado;
}

/** Traços do Heroicons v2 (outline, licença MIT). */
const ICONES = {
  inicio: "m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25",
  subiu: "M2.25 18 9 11.25l4.306 4.306a11.95 11.95 0 0 1 5.814-5.518l2.74-1.22m0 0-5.94-2.281m5.94 2.28-2.28 5.941",
  caiu: "M2.25 6 9 12.75l4.286-4.286a11.948 11.948 0 0 1 4.306 6.43l.776 2.898m0 0 3.182-5.511m-3.182 5.51-5.511-3.181",
  igual: "M5 12h14",
  lupa: "m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z",
  seta: "M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3",
  ordenar: "M8.25 15 12 18.75 15.75 15m-7.5-6L12 5.25 15.75 9",
  subir: "m4.5 15.75 7.5-7.5 7.5 7.5",
  descer: "m19.5 8.25-7.5 7.5-7.5-7.5",
  feito: "m4.5 12.75 6 6 9-13.5",
  avancar: "m8.25 4.5 7.5 7.5-7.5 7.5",
  menu: "M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5",
  fechar: "M6 18 18 6M6 6l12 12",
  mais: "M12 4.5v15m7.5-7.5h-15",
  produtos: "m21 7.5-9-5.25L3 7.5m18 0-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9",
  movimentos: "M7.5 21 3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5",
  usuarios: "M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z",
  senha: "M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z",
  sair: "M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9",
  certo: "M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  alerta: "M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z",
  editar: "m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Zm0 0L19.5 7.125",
  arquivar: "m20.25 7.5-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z",
  importar: "M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5",
  exportar: "M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3",
  reposicao: "M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  estornar: "M9 15 3 9m0 0 6-6M3 9h12a6 6 0 0 1 0 12h-3",
  ver: "M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
};
export type Icone = keyof typeof ICONES;

/** O `el` dos desenhos: cria elemento de SVG. Medida e posição vão em atributo, cor em classe (a CSP barra `style`). */
export function svg<K extends keyof SVGElementTagNameMap>(nome: K, atributos: Record<string, string | number> = {}, ...filhos: Filho[]): SVGElementTagNameMap[K] {
  const criado = document.createElementNS("http://www.w3.org/2000/svg", nome);
  for (const [atributo, valor] of Object.entries(atributos)) criado.setAttribute(atributo, String(valor));
  criado.append(...filhos.filter((filho) => filho !== null));
  return criado;
}

export type Tom = "acento" | "bom" | "aviso" | "ruim" | "info" | "neutro";
/** Ícone num quadrado de cor suave. */
export const selo = (nome: Icone, tom: Tom = "acento") => el("span", { class: `selo selo-${tom}`, "aria-hidden": "true" }, icone(nome));

export function icone(nome: Icone): SVGSVGElement {
  return svg("svg", { viewBox: "0 0 24 24", class: "icone", "aria-hidden": "true" }, svg("path", { d: ICONES[nome] }));
}

export function botao(rotulo: string, aoClicar: () => void, { primario = false, icone: nome, id }: { primario?: boolean; icone?: Icone; id?: string } = {}): HTMLButtonElement {
  return el("button", { type: "button", id, class: primario ? "botao botao-primario" : "botao", onclick: aoClicar }, nome === undefined ? null : icone(nome), rotulo);
}

export function linkBotao(rotulo: string, href: string, { primario = false, icone: nome }: { primario?: boolean; icone?: Icone } = {}): HTMLAnchorElement {
  return el("a", { href, class: primario ? "botao botao-primario" : "botao" }, rotulo, nome === undefined ? null : icone(nome));
}

/** O rótulo é lido em voz alta e aparece ao passar o mouse: diga também de quem é ("Editar Parafuso"). */
export function botaoDeIcone(nome: Icone, rotulo: string, aoClicar: () => void, id?: string): HTMLButtonElement {
  return el("button", { type: "button", id, class: "botao-icone", title: rotulo, "aria-label": rotulo, onclick: aoClicar }, icone(nome));
}

/** Título da tela e ações à direita, a principal por último. */
export function cabecalho(titulo: string, ...acoes: Filho[]): HTMLElement {
  return el("div", { class: "cabecalho" }, el("h1", { tabindex: -1 }, titulo), acoes.length === 0 ? null : el("div", { class: "acoes" }, ...acoes));
}

export function etiqueta(texto: string, tom: "neutro" | "acento" | "bom" | "aviso" | "ruim" = "neutro"): HTMLElement {
  return el("span", { class: `etiqueta etiqueta-${tom}` }, texto);
}

/** Primeira letra do primeiro e do último nome. */
export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/);
  const letra = (parte = "") => [...parte][0] ?? "";
  return (letra(partes[0]) + (partes.length > 1 ? letra(partes.at(-1)) : "")).toLocaleUpperCase("pt-BR");
}

const CORES_DE_PESSOA = 6;
/** A mesma pessoa tem sempre a mesma cor. */
export const classeDeAvatar = (id: number) => `avatar avatar-${(id - 1) % CORES_DE_PESSOA + 1}`;

/** Nome com as iniciais ao lado; o leitor de tela ouve só o nome. */
export function pessoa(id: number, nome: string): HTMLElement {
  return el("span", { class: "pessoa" }, el("span", { class: classeDeAvatar(id), "aria-hidden": "true" }, iniciais(nome)), nome);
}

/** `numero` alinha à direita: serve para números e para a coluna de ações. */
export interface Coluna { titulo: string; numero?: boolean; ordenar?: { id: string; sentido: "asc" | "desc" | null; aoClicar: () => void } }

/** Título que ordena: o botão diz a ordem atual ao leitor de tela pelo `aria-sort` da célula. */
function tituloDaColuna(c: Coluna): Filho {
  if (c.ordenar === undefined) return c.titulo;
  const { id, sentido, aoClicar } = c.ordenar;
  return el("button", { type: "button", id, class: "ordenar", onclick: aoClicar },
    c.titulo, icone(sentido === "asc" ? "subir" : sentido === "desc" ? "descer" : "ordenar"));
}
const ARIA_SORT = { asc: "ascending", desc: "descending" } as const;

/** No celular cada linha vira um bloco; os papéis ficam escritos porque mudar o `display` pode apagá-los. */
export function tabela(rotulo: string, colunas: Coluna[], linhas: Filho[][]): HTMLTableElement {
  const classe = (coluna: Coluna | undefined) => (coluna?.numero ? "numero" : undefined);
  return el("table", { class: "tabela", role: "table", "aria-label": rotulo },
    el("thead", { role: "rowgroup" }, el("tr", { role: "row" }, ...colunas.map((c) => el("th", { scope: "col", role: "columnheader", class: classe(c), "aria-sort": c.ordenar === undefined ? undefined : c.ordenar.sentido === null ? "none" : ARIA_SORT[c.ordenar.sentido] }, tituloDaColuna(c))))),
    el("tbody", { role: "rowgroup" }, ...linhas.map((celulas) => el("tr", { role: "row" },
      ...celulas.map((celula, i) => el("td", { role: "cell", class: classe(colunas[i]), "data-rotulo": colunas[i]?.titulo }, celula))))));
}

export function paginacao({ pagina, porPagina, total, itens }: Pagina<unknown>, irPara: (pagina: number) => void): HTMLElement {
  const inicio = (pagina - 1) * porPagina;
  const anterior = botao("Anterior", () => irPara(pagina - 1), { id: "pagina-anterior" });
  const proxima = botao("Próxima", () => irPara(pagina + 1), { id: "pagina-proxima" });
  anterior.disabled = pagina <= 1;
  proxima.disabled = inicio + itens.length >= total;
  return el("nav", { class: "paginacao", "aria-label": "Páginas" },
    el("span", {}, itens.length === 0 ? `0 de ${formatarNumero(total)}` : `${formatarNumero(inicio + 1)}–${formatarNumero(inicio + itens.length)} de ${formatarNumero(total)}`),
    el("div", { class: "acoes" }, anterior, proxima));
}

// ---- Estados da tela (FR4)

export function carregando(): HTMLElement {
  return el("div", { class: "carregando" }, el("span", { class: "so-leitor" }, "Carregando…"), el("i"), el("i"), el("i"));
}

export function vazio(titulo: string, texto: string, acao: Filho = null, desenho: Icone = "produtos"): HTMLElement {
  return el("div", { class: "estado" }, icone(desenho), el("h2", {}, titulo), el("p", {}, texto), acao);
}

export function falha(erro: unknown, tentarDeNovo: () => void): HTMLElement {
  return el("div", { class: "estado", role: "alert" }, icone("alerta"), el("h2", {}, "Não deu para carregar"), el("p", {}, mensagemDe(erro)), botao("Tentar de novo", tentarDeNovo));
}

/** Aviso em linha, ligado à tarefa: a cor fica só no ícone. */
export function alerta(titulo: string, texto: Filho, acao: Filho = null): HTMLElement {
  return el("div", { class: "alerta", role: "alert" },
    icone("alerta"),
    el("div", { class: "alerta-conteudo" }, el("p", { class: "alerta-titulo" }, titulo), el("p", { class: "alerta-texto" }, texto)),
    acao);
}

export function paginaDeErro(codigo: 403 | 404 | 500, titulo: string, frase: Filho[], ...acoes: Filho[]): HTMLElement {
  return el("div", { class: "erro-pagina" },
    el("div", { class: "erro-codigo", "aria-hidden": "true" }, String(codigo)),
    el("span", { class: "so-leitor" }, `Erro ${codigo}`),
    el("h1", { class: "erro-titulo", tabindex: -1 }, titulo),
    el("p", { class: "erro-frase" }, ...frase),
    acoes.length === 0 ? null : el("div", { class: "erro-acoes" }, ...acoes));
}

/** Erro da API fala com a pessoa; qualquer outro é defeito da tela e vai para o console. */
export function mensagemDe(erro: unknown): string {
  if (erro instanceof ErroDaApi) return erro.message;
  console.error(erro);
  return "Algo deu errado nesta tela. Recarregue a página e tente de novo.";
}

function focarTitulo(): void {
  document.querySelector<HTMLElement>("main:not([hidden]) h1")?.focus();
}

const semFoco = () => document.activeElement === null || document.activeElement === document.body;

/** Se ninguém tem o foco, ele vai para o elemento deste `id`, que pode ter sido redesenhado, ou para o título. */
function devolverFocoA(id: string): void {
  if (semFoco() && id !== "") document.getElementById(id)?.focus();
  if (semFoco()) focarTitulo();
}

/**
 * Busca e desenha dentro de `area`, com carregando e erro. Só vale a resposta da última busca, e nenhuma depois que a
 * pessoa sai da tela (FR7). Chame a função devolvida para buscar de novo. Se quem tinha o foco for redesenhado, o foco
 * volta para o elemento de mesmo `id`, ou para o título.
 */
export function carregar<T>(area: HTMLElement, sinal: AbortSignal, buscar: (sinal: AbortSignal) => Promise<T>, mostrar: (dados: T) => Node): () => Promise<void> {
  let atual = new AbortController();
  let temDados = false;
  /** `undefined`: o foco não estava aqui dentro. */
  let focoPerdido: string | undefined;

  function trocar(novo: Node): void {
    if (area.contains(document.activeElement)) focoPerdido = document.activeElement?.id ?? "";
    area.replaceChildren(novo);
  }
  function devolverFoco(): void {
    if (focoPerdido !== undefined) devolverFocoA(focoPerdido);
    focoPerdido = undefined;
  }

  async function buscarDeNovo(): Promise<void> {
    atual.abort();
    const esta = atual = new AbortController();
    const valendo = AbortSignal.any([sinal, esta.signal]);
    if (valendo.aborted) return;
    area.setAttribute("aria-busy", "true");
    if (!temDados) trocar(carregando());
    let novo: Node;
    try {
      const dados = await buscar(valendo);
      if (valendo.aborted) return;
      novo = mostrar(dados);
      temDados = true;
    } catch (erro) {
      if (valendo.aborted) return;
      novo = falha(erro, () => void buscarDeNovo());
      temDados = false;
    }
    trocar(novo);
    area.removeAttribute("aria-busy");
    devolverFoco();
  }
  void buscarDeNovo();
  return buscarDeNovo;
}

// ---- Avisos

export function avisar(mensagem: string, tipo: "certo" | "erro" = "certo"): void {
  const aviso = el("div", { class: `aviso aviso-${tipo}`, role: tipo === "erro" ? "alert" : undefined }, icone(tipo === "erro" ? "alerta" : "certo"), el("p", {}, mensagem),
    botaoDeIcone("fechar", "Fechar aviso", () => aviso.remove()));
  document.getElementById("avisos")?.append(aviso);
  // Erro fica até a pessoa fechar.
  if (tipo === "certo") setTimeout(() => aviso.remove(), 6000);
}

// ---- Formulário (FR5 e FR6)

type Controle = HTMLInputElement | HTMLSelectElement;
export interface OpcoesDeCampo {
  /** O mesmo nome que a API usa em `campo`: é por ele que o erro acha o lugar. */
  nome: string;
  rotulo: string;
  tipo?: "text" | "search" | "password" | "file";
  valor?: string | number;
  ajuda?: string;
  /** Com opções, vira uma lista: pares de valor e rótulo. */
  opcoes?: [valor: string, rotulo: string][];
  /** Só para número inteiro: o menor e o maior aceitos. Quem recebe o texto o lê com `lerNumero`. */
  limites?: [min: number, max: number];
  /** `required`, `maxlength`, `autocomplete`, `oninput`… */
  atributos?: Record<string, Valor>;
}
let ultimoId = 0;

export function campo({ nome, rotulo, tipo = "text", valor, ajuda, opcoes, limites, atributos = {} }: OpcoesDeCampo): HTMLElement {
  const id = `campo-${++ultimoId}`;
  const comuns = { id, name: nome, class: "controle", "aria-describedby": ajuda === undefined ? undefined : `${id}-ajuda`, ...atributos };
  let controle: Controle;
  if (opcoes === undefined) controle = el("input", { type: tipo, inputmode: limites === undefined ? undefined : "numeric", ...comuns });
  else controle = el("select", comuns, ...opcoes.map(([v, texto]) => el("option", { value: v }, texto)));
  if (valor !== undefined) controle.value = String(valor);
  controle.addEventListener("input", () => limparErro(controle));
  if (limites !== undefined) {
    const conferir = () => controle.setCustomValidity(erroDoNumero(controle.value, ...limites));
    conferir();
    controle.addEventListener("input", conferir);
  }
  return el("div", { class: "campo" },
    el("label", { for: id }, rotulo),
    tipo === "password" ? el("div", { class: "com-botao" }, controle, botaoDeVerSenha(controle)) : controle,
    ajuda === undefined ? null : el("p", { id: `${id}-ajuda`, class: "ajuda" }, ajuda),
    el("p", { id: `${id}-erro`, class: "erro-do-campo", hidden: true }));
}

function botaoDeVerSenha(controle: Controle): HTMLElement {
  const ver = botaoDeIcone("ver", "Mostrar senha", () => {
    const mostrar = controle.getAttribute("type") === "password";
    controle.setAttribute("type", mostrar ? "text" : "password");
    ver.setAttribute("aria-pressed", String(mostrar));
  });
  ver.setAttribute("aria-pressed", "false");
  return ver;
}

function ligarErro(controle: Controle, mensagem: string): void {
  const paragrafo = document.getElementById(`${controle.id}-erro`);
  if (paragrafo === null) return;
  const outros = (controle.getAttribute("aria-describedby") ?? "").split(" ").filter((id) => id !== "" && id !== paragrafo.id);
  paragrafo.textContent = mensagem;
  paragrafo.hidden = mensagem === "";
  if (mensagem === "") controle.removeAttribute("aria-invalid");
  else {
    controle.setAttribute("aria-invalid", "true");
    outros.push(paragrafo.id);
  }
  if (outros.length === 0) controle.removeAttribute("aria-describedby");
  else controle.setAttribute("aria-describedby", outros.join(" "));
}
const limparErro = (controle: Controle) => { if (controle.hasAttribute("aria-invalid")) ligarErro(controle, ""); };

function erroLocal({ validity, validationMessage }: Controle): string {
  if (validity.valid) return "";
  // O campo de número tem frase própria também para o vazio.
  return validity.valueMissing && !validity.customError ? "Preencha este campo." : validationMessage;
}

/** Trava o botão até a promessa acabar; clique repetido não faz nada. */
export async function travando(alvo: HTMLButtonElement, fazer: () => Promise<void>): Promise<void> {
  if (alvo.disabled) return;
  const tinhaFoco = document.activeElement === alvo;
  alvo.disabled = true;
  alvo.setAttribute("aria-busy", "true");
  try {
    await fazer();
  } finally {
    alvo.disabled = false;
    alvo.removeAttribute("aria-busy");
    // Botão desabilitado perde o foco; devolve se ninguém o pegou.
    if (tinhaFoco && semFoco()) alvo.focus();
  }
}

export interface OpcoesDeFormulario {
  conteudo: Filho[];
  acao: string;
  /** Recebe o texto de cada campo pelo nome. Erro lançado aqui aparece no campo certo, ou no fim do formulário. */
  aoEnviar: (dados: Record<string, string>) => Promise<void>;
  aoCancelar?: () => void;
  classeDoBotao?: string;
}

export function formulario({ conteudo, acao, aoEnviar, aoCancelar, classeDoBotao = "botao botao-primario" }: OpcoesDeFormulario): HTMLFormElement {
  const enviar = el("button", { type: "submit", class: classeDoBotao }, acao);
  const erroGeral = el("p", { class: "erro-do-formulario", tabindex: -1, role: "alert", hidden: true });
  const form = el("form", { class: "formulario", novalidate: true }, ...conteudo, erroGeral,
    el("div", { class: "rodape-do-formulario" }, aoCancelar === undefined ? null : botao("Cancelar", aoCancelar), enviar));
  const controles = () => [...form.querySelectorAll<Controle>(".controle")];

  function mostrarErro(erro: unknown): void {
    const mensagem = mensagemDe(erro);
    const alvo = erro instanceof ErroDaApi && erro.campo !== undefined ? controles().find((c) => c.name === erro.campo) : undefined;
    if (alvo !== undefined) {
      ligarErro(alvo, mensagem);
      alvo.focus();
      return;
    }
    erroGeral.textContent = mensagem;
    erroGeral.hidden = false;
    erroGeral.focus();
  }

  form.addEventListener("submit", (evento) => {
    evento.preventDefault();
    if (enviar.disabled) return;
    erroGeral.hidden = true;
    let primeiro: Controle | undefined;
    for (const controle of controles()) {
      const mensagem = erroLocal(controle);
      ligarErro(controle, mensagem);
      if (mensagem !== "") primeiro ??= controle;
    }
    if (primeiro !== undefined) {
      primeiro.focus();
      return;
    }
    const dados = Object.fromEntries(controles().map((c) => [c.name, c.value]));
    void travando(enviar, async () => {
      try {
        await aoEnviar(dados);
      } catch (erro) {
        if (form.isConnected) mostrarErro(erro);
        // A janela foi fechada antes da resposta: a pessoa ainda precisa saber. Sem sessão, a tela de entrada já diz.
        else if (!(erro instanceof ErroDaApi && erro.codigo === "sem-sessao")) avisar(mensagemDe(erro), "erro");
      }
    });
  });
  return form;
}

// ---- Janela (FR8)

/** Abre a janela com o que `montar` devolve; `fechar` a fecha. O navegador devolve o foco a quem abriu; se a lista foi redesenhada, quem devolve é o `id`. */
export function abrirJanela(titulo: string, montar: (fechar: () => void) => Node, tamanho: "pequena" | "media" = "pequena"): void {
  const id = `janela-${++ultimoId}`;
  const quemAbriu = document.activeElement?.id ?? "";
  const janela = el("dialog", { class: `janela janela-${tamanho}`, "aria-labelledby": id });
  const fechar = () => {
    janela.close();
    janela.remove();
    devolverFocoA(quemAbriu);
  };
  // Clique fora não fecha: perderia o que foi digitado.
  janela.append(
    el("div", { class: "janela-topo" }, el("h2", { id }, titulo), botaoDeIcone("fechar", "Fechar", fechar)),
    el("div", { class: "janela-corpo" }, montar(fechar)));
  // Esc fecha sem passar por `fechar`.
  janela.addEventListener("close", fechar);
  document.body.append(janela);
  janela.showModal();
  janela.querySelector<HTMLElement>(".controle, .rodape-do-formulario button")?.focus();
}

/**
 * Para o erro `versao-antiga`: oferece buscar os dados atuais por cima da edição, que fica como está se a pessoa desistir.
 * Com eles, `reabrir` fecha a edição e abre outra. Se `buscar` não achar nada, a oferta continua aberta.
 */
export function oferecerRecarga<T>(titulo: string, mensagem: string, buscar: () => Promise<T | undefined>, reabrir: (atual: T) => void): void {
  abrirJanela(titulo, (fechar) => {
    const form = formulario({
      conteudo: [el("p", {}, mensagem), el("p", {}, "Recarregue para comparar: o que você digitou continua no formulário.")],
      acao: "Recarregar",
      aoCancelar: fechar,
      aoEnviar: async () => {
        const atual = await buscar();
        if (atual === undefined || !form.isConnected) return;
        fechar();
        reabrir(atual);
      },
    });
    return form;
  });
}

export function fecharJanelas(): void {
  for (const janela of document.querySelectorAll("dialog")) {
    janela.close();
    janela.remove();
  }
}
