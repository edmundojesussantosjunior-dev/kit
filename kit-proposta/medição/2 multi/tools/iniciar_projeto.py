#!/usr/bin/env python3
"""Cria STATE.md, PLAN.md e CONSTRAINTS.md de um projeto novo a partir de templates/, já preenchidos.

Uso (na raiz do projeto, onde o kit foi copiado):
    python tools/iniciar_projeto.py --nome "Cadastro de clientes" --pedido "o que o usuário pediu" \
        [--objetivo "para que serve"] [--modo SIMPLES|MULTIAGENTE]

Preenche a data real, a sessão S01, o modo, o estado PLANEJANDO, o pedido e a primeira entrada do Diário.
O resto (critérios, decisões, etapas, limites) é trabalho do planejamento, não deste script.
Nunca sobrescreve: arquivo que já existe é a memória do projeto e fica como está (regra de ouro).
Sem perguntas interativas, para que qualquer agente possa rodá-lo. Só usa a biblioteca padrão (Python 3.8+).
Saída: 0 = criou ou já existia tudo; 2 = template ausente ou argumento inválido.
"""
import argparse
import datetime
import os
import re
import shutil
import subprocess
import sys
import unicodedata

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

KIT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODELOS = os.path.join(KIT, "templates")


def ler_modelo(nome):
    caminho = os.path.join(MODELOS, nome)
    if not os.path.exists(caminho):
        print(f"NÃO PÔDE CRIAR: falta o template {caminho}.")
        sys.exit(2)
    with open(caminho, encoding="utf-8") as f:
        return f.read().replace("\r\n", "\n")


def gravar(destino, texto):
    if os.path.exists(destino):
        print(f"já existe, não mexi: {os.path.basename(destino)}")
        return
    with open(destino, "w", encoding="utf-8", newline="\n") as f:
        f.write(texto)
    print(f"criado: {os.path.basename(destino)}")


def abrir_execucao(ledger, a, hoje, hora):
    """Troca os campos do modelo de execução pelos reais, para o Ledger já nascer coerente com o STATE."""
    sem_acento = unicodedata.normalize("NFKD", a.nome.split(":")[0]).encode("ascii", "ignore").decode().lower()
    slug = "-".join(re.findall(r"[a-z0-9]+", sem_acento)[:3]) or "projeto"
    ledger = ledger.replace("RUN-AAAAMMDD-slug", f"RUN-{hoje.replace('-', '')}-{slug}")
    ledger = re.sub(r"(\*\*Execução ativa:\*\* ).*", rf"\g<1>RUN-{hoje.replace('-', '')}-{slug}", ledger, count=1)
    ledger = re.sub(r"(\*\*Fase / iteração:\*\* ).*", r"\1preparação (§2 do protocolo), iteração 0", ledger, count=1)
    ledger = ledger.replace("IMP-<NNN>", "IMP-001", 1).replace("| <IDs> |\n", "| — |\n")
    ledger = ledger.replace("EM_ANDAMENTO | PAUSADA | CONCLUÍDA | CONCLUÍDA_COM_DEFERRED | CANCELADA", "EM_ANDAMENTO", 1)
    ledger = ledger.replace("S<NN>, …", "S01", 1).replace("<como o usuário pediu>", a.pedido, 1)
    ledger = re.sub(r"\| S<NN> \| <ex\.: Agent>.*", "| S01 | — | — | — | ainda não verificados: preencher antes de delegar |", ledger, count=1)
    ledger = re.sub(r"\n\| F1 \| <escopo>.*", "", ledger, count=1)
    ledger = re.sub(r"\n\| 1 \| <data> \| <IDs>.*", "", ledger, count=1)
    return ledger.replace("<data real>", hora, 1).replace("<data real>", hora, 1).replace("| <data> | — |", f"| {hoje} | — |", 1)


def main():
    ap = argparse.ArgumentParser(description="Cria os arquivos de controle de um projeto novo.")
    ap.add_argument("--nome", required=True, help="nome do projeto")
    ap.add_argument("--pedido", required=True, help="o pedido do usuário, com as palavras dele")
    ap.add_argument("--objetivo", default="<para que o resultado vai servir>", help="para que o resultado serve")
    ap.add_argument("--modo", default="SIMPLES", choices=["SIMPLES", "MULTIAGENTE"])
    a = ap.parse_args()
    for campo in (a.nome, a.pedido, a.objetivo):
        if "\n" in campo:
            print("NÃO PÔDE CRIAR: os textos vão em uma linha só.")
            sys.exit(2)

    agora = datetime.datetime.now()
    hoje, hora = f"{agora:%Y-%m-%d}", f"{agora:%Y-%m-%d %H:%M}"
    raiz = os.path.abspath(".")

    plan = ler_modelo("plan.md")
    plan = plan.replace("<nome do projeto>", a.nome).replace("<data real>", hoje)
    plan = plan.replace("<o que o usuário pediu, com formato, prazo e público>", a.pedido)
    plan = plan.replace("<para que o resultado vai servir>", a.objetivo)
    plan = plan.replace("### <data real> — S01", f"### {hoje} — S01")
    plan = plan.replace("- **Feito:**\n", "- **Feito:** projeto iniciado com tools/iniciar_projeto.py.\n", 1)

    state = ler_modelo("state.md")
    trocas = {
        r"- \*\*Atualizado em:\*\* .*": f"- **Atualizado em:** {hora}",
        r"- \*\*Sessão:\*\* .*": "- **Sessão:** S01",
        r"- \*\*Modo:\*\* .*": f"- **Modo:** {a.modo}",
        r"- \*\*Estado:\*\* .*": "- **Estado:** PLANEJANDO",
        r"<1–2 linhas\. O detalhe está em PLAN\.md\.>": a.pedido,
        r"- \*\*Etapa ou fase atual:\*\* .*": "- **Etapa ou fase atual:** planejamento (PLAN.md §1 a §4)",
        r"- \*\*Iteração:\*\* .*": "- **Iteração:** —",
        r"- \*\*Execução no Ledger:\*\* .*": "- **Execução no Ledger:** —",
        r"- \*\*Última coisa concluída \*e verificada\*:\*\* .*": "- **Última coisa concluída *e verificada*:** —",
        r"<Uma ação concreta[^>]*>": "Preencher PLAN.md §1 a §3 seguindo planejar-tarefa: critérios com "
                                      "\"como verificar\", decisões e premissas, e as perguntas caras de errar.",
        r"<Perguntas feitas[^>]*>": "Nada.",
        r"<\"Nada\" se não houver\.>": "Nada.",
        r"<Coisas declaradas[^>]*>": "Nada.",
        r"- <entregáveis principais e onde estão>\n": "",
    }
    for padrao, valor in trocas.items():
        state = re.sub(padrao, lambda _m, v=valor: v, state, count=1)
    state = re.sub(r"<!--.*?-->", "", state, flags=re.S)
    if a.modo == "SIMPLES":
        state = state.replace("- `IMPROVEMENT_LEDGER.md` — findings (só no modo multiagente)\n", "")

    regua = ler_modelo("constraints.md").replace("<data real>", hoje)

    gravar(os.path.join(raiz, "PLAN.md"), plan)
    gravar(os.path.join(raiz, "STATE.md"), state)
    gravar(os.path.join(raiz, "CONSTRAINTS.md"), regua)
    if a.modo == "MULTIAGENTE":
        gravar(os.path.join(raiz, "IMPROVEMENT_LEDGER.md"), abrir_execucao(ler_modelo("ledger.md"), a, hoje, hora))
        print("Execução aberta no Ledger: preencha os mecanismos de delegação (§2.4 do protocolo) antes de delegar.")

    checador = os.path.join(KIT, "tools", "checar_estado.py")
    if os.path.exists(checador) and shutil.which(sys.executable or "python"):
        print("\nChecagem inicial:", flush=True)
        subprocess.run([sys.executable, checador, raiz])
    print("\nPróximo passo: planejar (PLAN.md §1 a §4) e, em projeto com git, oferecer tools/instalar_hook.py ao usuário.")


if __name__ == "__main__":
    main()
