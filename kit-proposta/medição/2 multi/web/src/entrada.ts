import { api, type Usuario } from "./api.js";
import { campo, el, formulario } from "./base.js";

export function telaDeEntrada(area: HTMLElement, aoEntrar: (usuario: Usuario) => void): void {
  area.replaceChildren(
    el("p", { class: "marca" }, "Estoque"),
    el("h1", { tabindex: -1 }, "Bem-vindo de volta"),
    formulario({
      conteudo: [
        campo({ nome: "usuario", rotulo: "Usuário", atributos: { required: true, autocomplete: "username", autocapitalize: "none", spellcheck: "false" } }),
        campo({ nome: "senha", rotulo: "Senha", tipo: "password", atributos: { required: true, autocomplete: "current-password" } }),
      ],
      acao: "Entrar",
      classeDoBotao: "botao botao-largo",
      aoEnviar: async ({ usuario = "", senha = "" }) => aoEntrar((await api.entrar({ usuario, senha })).usuario),
    }));
  area.querySelector("input")?.focus();
}
