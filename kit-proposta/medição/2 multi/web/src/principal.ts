import { api, assumirConta, ErroDaApi, observarSessao, type Usuario } from "./api.js";
import { avisar, botao, carregando, classeDeAvatar, el, fecharJanelas, icone, iniciais, linkBotao, mensagemDe, paginaDeErro, pessoa, travando, type Icone, type Tela } from "./base.js";
import { telaDeEntrada } from "./entrada.js";
import { telaDeImportacao } from "./importacao.js";
import { telaDeMovimentos } from "./movimentos.js";
import { telaDoPainel } from "./painel.js";
import { telaDeProdutos } from "./produtos.js";
import { telaDeReposicao } from "./reposicao.js";
import { telaDeSenha } from "./senha.js";
import { telaDeUsuarios } from "./usuarios.js";

interface Rota {
  padrao: RegExp;
  titulo: string;
  tela: Tela;
  soAdmin?: boolean;
  /** Sem ícone, a rota não aparece no menu. */
  menu?: { endereco: string; icone: Icone };
}
const ROTAS: Rota[] = [
  { padrao: /^#\/inicio$/, titulo: "Início", tela: telaDoPainel, menu: { endereco: "#/inicio", icone: "inicio" } },
  { padrao: /^#\/produtos$/, titulo: "Produtos", tela: telaDeProdutos, menu: { endereco: "#/produtos", icone: "produtos" } },
  { padrao: /^#\/produtos\/([1-9]\d{0,14})$/, titulo: "Produto", tela: telaDeMovimentos },
  { padrao: /^#\/reposicao$/, titulo: "Reposição", tela: telaDeReposicao, menu: { endereco: "#/reposicao", icone: "reposicao" } },
  { padrao: /^#\/importar$/, titulo: "Importar produtos", tela: telaDeImportacao, soAdmin: true, menu: { endereco: "#/importar", icone: "importar" } },
  { padrao: /^#\/usuarios$/, titulo: "Usuários", tela: telaDeUsuarios, soAdmin: true, menu: { endereco: "#/usuarios", icone: "usuarios" } },
  { padrao: /^#\/senha$/, titulo: "Trocar senha", tela: telaDeSenha, menu: { endereco: "#/senha", icone: "senha" } },
];
const INICIO = "#/inicio";

function achar<T extends HTMLElement>(id: string): T {
  const achado = document.getElementById(id);
  if (achado === null) throw new Error(`Falta #${id} em index.html.`);
  return achado as T;
}
const moldura = achar("moldura");
const entrada = achar("entrada");
const conteudo = achar("conteudo");
const area = achar("tela");
const avisos = achar("avisos");
const barra = achar("barra");
const menu = achar("menu");
const fundoDoMenu = achar("fundo-do-menu");
const abridor = achar<HTMLButtonElement>("abrir-menu");
const fechador = achar<HTMLButtonElement>("fechar-menu");
const botaoSair = achar<HTMLButtonElement>("sair");
const escolhaDeTema = achar<HTMLFieldSetElement>("tema");

let usuario: Usuario | null = null;
let naEntrada = false;
let telaAtual = new AbortController();

// ---- Rotas

function mostrarRota(): void {
  if (usuario === null) return;
  if (location.hash === "" || location.hash === "#/") history.replaceState(null, "", INICIO);
  telaAtual.abort();
  telaAtual = new AbortController();
  fecharJanelas();
  fecharMenu();
  area.replaceChildren();
  conteudo.scrollTop = 0;
  const rota = ROTAS.find(({ padrao }) => padrao.test(location.hash));
  for (const item of achar("itens-do-menu").querySelectorAll("a")) {
    if (location.hash.startsWith(item.hash)) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  }
  const podeVer = rota !== undefined && (!rota.soAdmin || usuario.papel === "admin");
  if (podeVer) {
    document.title = `${rota.titulo} · Estoque`;
    rota.tela({ area, usuario, conferirConta: () => void conferirSessao(), sinal: telaAtual.signal, id: Number(rota.padrao.exec(location.hash)?.[1] ?? 0) });
  } else if (rota === undefined) {
    document.title = "Página não encontrada · Estoque";
    area.append(paginaDeErro(404, "Página não encontrada",
      ["Este endereço não existe ou mudou de lugar. Confira o que foi digitado ou ", el("button", { type: "button", class: "link", onclick: () => history.back() }, "volte à página anterior"), "."],
      linkBotao("Ir para o início", INICIO, { primario: true, icone: "seta" }),
      linkBotao("Ir para Produtos", "#/produtos")));
  } else {
    document.title = "Sem permissão · Estoque";
    area.append(paginaDeErro(403, "Sem permissão",
      ["Só admin pode ver esta página. Você entrou como ", pessoa(usuario.id, usuario.nome), "."],
      linkBotao("Ir para o início", INICIO, { primario: true, icone: "seta" }),
      botao("Voltar", () => history.back())));
  }
}

function montarMenu(papel: Usuario["papel"]): void {
  achar("itens-do-menu").replaceChildren(...ROTAS.flatMap(({ titulo, soAdmin, menu: item }) =>
    item === undefined || (soAdmin && papel !== "admin") ? [] : [el("li", {}, el("a", { class: "menu-item", href: item.endereco }, icone(item.icone), titulo))]));
}

// ---- Sessão

function mostrarPessoa(nova: Usuario): void {
  usuario = nova;
  assumirConta(nova);
  achar("nome-da-pessoa").textContent = nova.nome;
  const avatar = achar("avatar-da-pessoa");
  avatar.className = classeDeAvatar(nova.id);
  avatar.textContent = iniciais(nova.nome);
}

function mostrarSistema(novo: Usuario): void {
  mostrarPessoa(novo);
  naEntrada = false;
  avisos.replaceChildren();
  achar("papel-da-pessoa").textContent = novo.papel === "admin" ? "Admin" : "Operador";
  montarMenu(novo.papel);
  entrada.hidden = true;
  entrada.replaceChildren();
  moldura.hidden = false;
  mostrarRota();
  area.querySelector<HTMLElement>("h1")?.focus();
}

function mostrarEntrada(): void {
  // Já está nela: redesenhar apagaria o que a pessoa digita.
  if (naEntrada) return;
  naEntrada = true;
  usuario = null;
  telaAtual.abort();
  fecharJanelas();
  fecharMenu();
  area.replaceChildren();
  avisos.replaceChildren();
  moldura.hidden = true;
  entrada.hidden = false;
  document.title = "Entrar · Estoque";
  telaDeEntrada(entrada, mostrarSistema);
}

/** As abas dividem o cookie: a sessão pode ter mudado de dono fora daqui. Na mesma conta só o nome do menu se atualiza; sem conexão, nada muda. */
async function conferirSessao(): Promise<void> {
  const antes = usuario;
  try {
    const { usuario: agora } = await api.eu();
    if (usuario !== antes) return;
    if (antes?.id === agora.id && antes.papel === agora.papel) mostrarPessoa(agora);
    else {
      mostrarSistema(agora);
      if (antes !== null) avisar(`A conta mudou em outra aba. Esta agora é a de ${agora.nome}.`);
    }
  } catch (erro) {
    // Sem sessão, api.ts já levou à entrada; falha de rede não é motivo para apagar a tela.
    if (!(erro instanceof ErroDaApi)) throw erro;
  }
}

async function abrir(): Promise<void> {
  entrada.hidden = false;
  entrada.replaceChildren(carregando());
  try {
    mostrarSistema((await api.eu()).usuario);
  } catch (erro) {
    if (!naEntrada) {
      const pagina = paginaDeErro(500, "Não deu para abrir o Estoque", [mensagemDe(erro)], botao("Tentar de novo", () => void abrir(), { primario: true }));
      pagina.setAttribute("role", "alert");
      entrada.replaceChildren(el("p", { class: "marca" }, "Estoque"), pagina);
      pagina.querySelector<HTMLElement>("h1")?.focus();
    }
  }
}

botaoSair.addEventListener("click", () => void travando(botaoSair, async () => {
  try {
    await api.sair();
  } catch (erro) {
    // O cookie continua valendo: a pessoa precisa saber que não saiu.
    if (usuario !== null) avisar(`Você ainda não saiu. ${erro instanceof ErroDaApi ? erro.message : "Tente de novo."}`, "erro");
    return;
  }
  assumirConta(null);
  history.replaceState(null, "", INICIO);
  mostrarEntrada();
}));

// ---- Menu do celular

function abrirMenu(): void {
  menu.classList.add("is-aberto");
  fundoDoMenu.hidden = false;
  abridor.setAttribute("aria-expanded", "true");
  conteudo.inert = barra.inert = true;
  fechador.focus();
}
function fecharMenu(): void {
  if (!menu.classList.contains("is-aberto")) return;
  menu.classList.remove("is-aberto");
  fundoDoMenu.hidden = true;
  abridor.setAttribute("aria-expanded", "false");
  conteudo.inert = barra.inert = false;
  abridor.focus();
}
abridor.prepend(icone("menu"));
fechador.prepend(icone("fechar"));
botaoSair.prepend(icone("sair"));
abridor.addEventListener("click", abrirMenu);
fechador.addEventListener("click", fecharMenu);
fundoDoMenu.addEventListener("click", fecharMenu);
// O item da tela atual não muda o endereço, então a rota não fecharia o menu.
achar("itens-do-menu").addEventListener("click", fecharMenu);
addEventListener("keydown", (evento) => { if (evento.key === "Escape") fecharMenu(); });
matchMedia("(max-width: 767px)").addEventListener("change", fecharMenu);

// ---- Menu da pessoa: abre para cima; fecha pelo botão, por Esc, clicando fora e ao escolher.

const abrirPessoa = achar<HTMLButtonElement>("abrir-pessoa");
const menuDaPessoa = achar("menu-da-pessoa");
function fecharPessoa(focar = false): void {
  if (menuDaPessoa.hidden) return;
  menuDaPessoa.hidden = true;
  abrirPessoa.setAttribute("aria-expanded", "false");
  if (focar) abrirPessoa.focus();
}
abrirPessoa.addEventListener("click", () => {
  if (!menuDaPessoa.hidden) return fecharPessoa();
  menuDaPessoa.hidden = false;
  abrirPessoa.setAttribute("aria-expanded", "true");
  menuDaPessoa.querySelector<HTMLInputElement>("input:checked")?.focus();
});
// No documento, antes da janela: o Esc fecha só este menu e deixa a gaveta do celular aberta.
document.addEventListener("keydown", (evento) => {
  if (evento.key !== "Escape" || menuDaPessoa.hidden) return;
  evento.stopPropagation();
  fecharPessoa(true);
});
addEventListener("click", (evento) => {
  const alvo = evento.target as Node;
  if (!menuDaPessoa.contains(alvo) && !abrirPessoa.contains(alvo)) fecharPessoa();
});
botaoSair.addEventListener("click", () => fecharPessoa());

// ---- Tema

const atual = escolhaDeTema.querySelector<HTMLInputElement>(`input[value="${document.documentElement.dataset.tema ?? "sistema"}"]`);
if (atual) atual.checked = true;
escolhaDeTema.addEventListener("change", (evento) => {
  const tema = (evento.target as HTMLInputElement).value;
  if (tema === "sistema") delete document.documentElement.dataset.tema;
  else document.documentElement.dataset.tema = tema;
  try {
    localStorage.setItem("tema", tema);
  } catch (erro) {
    console.warn("O navegador não deixou guardar o tema; ele vale até recarregar.", erro);
  }
});

observarSessao(() => {
  const haviaPessoa = usuario !== null;
  mostrarEntrada();
  // Avisa só quem perdeu a sessão no meio do uso, não na abertura nem ao sair.
  if (haviaPessoa) avisar("Sua sessão terminou. Entre de novo e confira se a última mudança foi gravada.", "erro");
}, () => void conferirSessao());
addEventListener("hashchange", () => {
  mostrarRota();
  area.querySelector<HTMLElement>("h1")?.focus();
});
addEventListener("focus", () => void conferirSessao());
document.addEventListener("visibilitychange", () => { if (!document.hidden) void conferirSessao(); });
void abrir();
