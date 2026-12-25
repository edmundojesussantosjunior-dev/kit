import { api, ErroDaApi } from "./api.js";
import { avisar, cabecalho, campo, el, formulario, selo, type Tela } from "./base.js";

export const telaDeSenha: Tela = ({ area }) => {
  const form = formulario({
    conteudo: [
      el("p", { class: "texto-2" }, "Ao trocar, as suas sessões abertas em outros aparelhos e navegadores são encerradas. Esta continua."),
      campo({ nome: "atual", rotulo: "Senha atual", tipo: "password", atributos: { required: true, autocomplete: "current-password" } }),
      campo({ nome: "nova", rotulo: "Senha nova", tipo: "password", ajuda: "Pelo menos 10 caracteres.", atributos: { required: true, autocomplete: "new-password" } }),
      campo({ nome: "repeticao", rotulo: "Repita a senha nova", tipo: "password", atributos: { required: true, autocomplete: "new-password" } }),
    ],
    acao: "Trocar senha",
    aoEnviar: async ({ atual = "", nova = "", repeticao }) => {
      if (repeticao !== nova) throw new ErroDaApi("invalido", "A repetição está diferente da senha nova.", "repeticao");
      await api.trocarSenha({ atual, nova });
      form.reset();
      avisar("Senha trocada. As suas outras sessões foram encerradas.");
    },
  });
  area.append(cabecalho("Trocar senha"), selo("senha", "acento"), form);
};
