#!/usr/bin/env python3
"""Acusa mudanças que baixam a régua de qualidade: teste pulado, verificador silenciado, limite afrouxado, segredo.

Uso (de qualquer pasta do projeto):
    python tools/checar_mudancas.py                # o que mudou desde o último commit
    python tools/checar_mudancas.py --base <ref>   # desde um commit ou branch (use se já houve commits na tarefa)

Olha só o que mudou, inclusive arquivos novos, e nunca mostra o conteúdo das linhas (pode haver segredo).
É uma busca por padrões: pega os atalhos comuns, não substitui a revisão. Não roda os comandos de
CONSTRAINTS.md; esses são executados à parte.
Confere também se o DESIGN.md cumpre, peça por peça, a skill de design que ele cita ("Padrão por tela").
Só usa a biblioteca padrão (Python 3.8+) e o git.
Saída: 0 = nada afrouxado (leia os AVISOS), 1 = há ERRO, 2 = não pôde rodar (não conta como aprovado).

Ideia adaptada de "floor-guard", de addyosmani/agent-skills (licença MIT, © 2025 Addy Osmani).
"""
import argparse
import collections
import datetime
import fnmatch
import glob
import os
import re
import subprocess
import sys

for fluxo in (sys.stdout, sys.stderr):
    if hasattr(fluxo, "reconfigure"):
        fluxo.reconfigure(encoding="utf-8")

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# Na oficina do kit, os checadores ficam em kit/tools e o CONSTRAINTS.md uma pasta acima.
if not os.path.exists(os.path.join(RAIZ, "CONSTRAINTS.md")) and \
        os.path.exists(os.path.join(os.path.dirname(RAIZ), "CONSTRAINTS.md")):
    RAIZ = os.path.dirname(RAIZ)
LIMITES = "CONSTRAINTS.md"
# Contêm os próprios padrões procurados, em qualquer pasta: o kit pode estar num subprojeto.
IGNORADOS = re.compile(r"(^|/)tools/(teste_)?checar_mudancas\.py$")
NAO_CODIGO = {".md", ".txt", ".rst", ".json", ".csv", ".lock", ".log"}

O_QUE_FAZER = {
    "verificador-silenciado": "corrija a causa e tire o comentário que silencia o verificador",
    "trabalho-inacabado": "termine o trecho ou trate o erro",
    "segredo-no-codigo": "tire o segredo do arquivo e troque-o no serviço que o emitiu: apagar a linha não basta",
    "teste-pulado": "reative o teste (um 'only' também pula os outros)",
    "teste-apagado": "restaure o arquivo; se ele só mudou de lugar, diga isso no relatório",
    "assercao-removida": "o arquivo tem menos asserções que antes; reponha a verificação",
    "limite-afrouxado": "volte ao limite anterior e corrija o código",
    "regra-removida": "restaure a regra",
    "padrao-de-tela": "leia a seção citada em references/ da skill de design e complete 'Padrão por tela' no DESIGN.md",
    "excecao-invalida": "preencha regra, caminho específico, motivo, quem autorizou e validade futura (AAAA-MM-DD)",
}

# Padrões por linguagem: acrescente aqui os da stack do projeto.
SILENCIADORES = re.compile(
    r"@ts-ignore|@ts-nocheck|@ts-expect-error|eslint-disable|biome-ignore|#\s*noqa|#\s*type:\s*ignore|"
    r"#\s*pylint:\s*disable|istanbul ignore|[cv]8 ignore|pragma:\s*no cover|nosemgrep|gitleaks:allow|"
    r"Stryker disable|@SuppressWarnings|#pragma warning disable")
INACABADO = re.compile(
    r"throw new \w+\(.*not implemented|raise NotImplementedError|catch\s*(\([^)]*\))?\s*\{\s*\}|"
    r"except[^:]*:\s*pass\b|\bTODO\s*[:(]|\bFIXME\b", re.I)
PULADO = re.compile(
    r"\b(it|test|describe|context|suite)\.(skip|todo|only)\b|\bx(it|test|describe)\(|"
    r"@pytest\.mark\.(skip|xfail)|\bpytest\.skip\(|@unittest\.skip|\.skipTest\(|\bt\.Skip\(|@Disabled\b|@Ignore\b")
# Só formatos inconfundíveis, em qualquer arquivo. Senha escrita à mão não tem formato: essa é do revisor.
SEGREDO = re.compile(
    r"-----BEGIN [A-Z ]*PRIVATE KEY-----|\bAKIA[0-9A-Z]{16}\b|\bgh[pousr]_[A-Za-z0-9]{36}|\bgithub_pat_\w{40}|"
    r"(?<![\w-])sk-(?=[\w-]*\d)[\w-]{24}|\bxox[abprs]-[\w-]{16}|\bAIza[\w-]{35}|"
    r"\beyJ[\w-]{12,}\.eyJ[\w-]{12,}\.[\w-]{20}")
# Só o campo da tela: `type: "number"` também é esquema JSON.
CAMPO_NUMERO = re.compile(r"""\btype\s*=\s*[{"'\s]*number\b|\btipo:\s*["']number["']""", re.I)
ASSERCAO = re.compile(r"\b(expect|assert\w*|should)\b", re.I)
ARQUIVO_TESTE = re.compile(r"(^|/)(tests?|testes|__tests__)/|\.(test|spec)\.|_test\.|(^|/)teste?_")
LIMITE = re.compile(r"^(>=|<=)\s*(\d+(?:[.,]\d+)?)(.*)$")
VAZIO = {"", "—", "-"}

Linha = collections.namedtuple("Linha", "arquivo numero texto")
Achado = collections.namedtuple("Achado", "regra caminho detalhe")


def abortar(motivo):
    print(f"NÃO PÔDE RODAR: {motivo}. Isto não conta como aprovado: confira o diff à mão e registre a limitação.")
    sys.exit(2)


def git(*args, obrigatorio=True):
    try:
        r = subprocess.run(["git", "-c", "core.quotepath=off", *args], cwd=RAIZ, capture_output=True)
    except OSError:
        abortar("o git não está instalado")
    if r.returncode != 0:
        if obrigatorio:
            erro = r.stderr.decode("utf-8", "replace").strip().splitlines()
            abortar(erro[0] if erro else f"falha em 'git {args[0]}'")
        return None
    return r.stdout.decode("utf-8", "replace")


def e_codigo(arquivo):
    return not IGNORADOS.search(arquivo) and os.path.splitext(arquivo)[1].lower() not in NAO_CODIGO


def e_teste(arquivo):
    return e_codigo(arquivo) and bool(ARQUIVO_TESTE.search(arquivo))


def ler_diff(texto):
    """Separa o diff em linhas acrescentadas, linhas removidas e arquivos apagados."""
    novas, removidas, apagados = [], [], []
    antigo = arquivo = ""
    cabecalho, numero = True, 0
    for linha in texto.split("\n"):
        if linha.startswith("diff --git "):
            cabecalho = True
        elif linha.startswith("@@"):
            cabecalho = False
            numero = int(re.search(r"\+(\d+)", linha).group(1))
        elif cabecalho:
            # Só aqui '---' e '+++' são cabeçalho; dentro do trecho são conteúdo.
            if linha.startswith("--- "):
                antigo = linha[6:].rstrip("\t\r")
            elif linha.startswith("+++ "):
                arquivo = linha[6:].rstrip("\t\r")
                if linha.startswith("+++ /dev/null"):
                    arquivo = antigo
                    apagados.append(arquivo)
        elif linha.startswith("+"):
            novas.append(Linha(arquivo, numero, linha[1:]))
            numero += 1
        elif linha.startswith("-"):
            removidas.append(Linha(arquivo, 0, linha[1:]))
    return novas, removidas, apagados


def ler_arquivo(nome):
    try:
        with open(os.path.join(RAIZ, nome), "rb") as f:
            dados = f.read()
    except OSError:
        return None
    return None if b"\0" in dados else dados.decode("utf-8-sig", "replace")


def ler_limites(texto):
    """Linhas de tabela de CONSTRAINTS.md, por ID (P1, L1, M1, E1)."""
    regras = {}
    for linha in re.sub(r"<!--.*?-->", "", texto or "", flags=re.S).splitlines():
        if linha.strip().startswith("|"):
            celulas = [c.strip() for c in re.split(r"(?<!\\)\|", linha.strip())[1:-1]]
            if celulas and re.fullmatch(r"[PLME]\d+", celulas[0]):
                regras[celulas[0]] = celulas + [""] * (6 - len(celulas))
    return regras


def afrouxou(antes, depois):
    a, d = (LIMITE.match(x.replace("≥", ">=").replace("≤", "<=")) for x in (antes, depois))
    if not a or not d or (a[1], a[3].strip()) != (d[1], d[3].strip()):
        return antes != depois  # sem direção legível, acusar é mais seguro que calar
    x, y = (float(m[2].replace(",", ".")) for m in (a, d))
    return y < x if a[1] == ">=" else y > x


def excecao_valida(celulas):
    _, regra, caminho, motivo, autor, validade = celulas[:6]
    try:
        vencida = datetime.date.fromisoformat(validade) < datetime.date.today()
    except ValueError:
        return False
    return (regra in O_QUE_FAZER and regra != "excecao-invalida" and bool(caminho.strip("*?/. "))
            and motivo not in VAZIO and autor not in VAZIO and not vencida)


def achados_no_codigo(novas, removidas, apagados):
    anterior = None
    for l in novas:
        if not IGNORADOS.search(l.arquivo) and SEGREDO.search(l.texto):
            yield Achado("segredo-no-codigo", l.arquivo, f":{l.numero}")
        if e_codigo(l.arquivo):
            onde = f":{l.numero}"
            if SILENCIADORES.search(l.texto):
                yield Achado("verificador-silenciado", l.arquivo, onde)
            pass_mudo = (l.texto.strip() == "pass" and anterior and anterior[:2] == (l.arquivo, l.numero - 1)
                         and re.match(r"\s*except\b.*:\s*$", anterior.texto))
            if INACABADO.search(l.texto) or pass_mudo:
                yield Achado("trabalho-inacabado", l.arquivo, onde)
            if PULADO.search(l.texto):
                yield Achado("teste-pulado", l.arquivo, onde)
        anterior = l
    for arquivo in filter(e_teste, apagados):
        yield Achado("teste-apagado", arquivo, "")
    saldo = collections.Counter()
    for linhas, sinal in ((novas, 1), (removidas, -1)):
        for l in linhas:
            if e_teste(l.arquivo) and l.arquivo not in apagados and ASSERCAO.search(l.texto):
                saldo[l.arquivo] += sinal
    for arquivo, n in saldo.items():
        if n < 0:
            yield Achado("assercao-removida", arquivo, "")


def secao(texto, titulo):
    achada = re.search(rf"^## {re.escape(titulo)}[ \t]*\n(.*?)(?=^## |\Z)", texto, re.M | re.S)
    return achada[1] if achada else None


def tabela(texto):
    linhas = [[c.strip() for c in re.split(r"(?<!\\)\|", l.strip())[1:-1]] for l in (texto or "").splitlines()
              if l.strip().startswith("|")]
    return [l for l in linhas[2:] if l]


def pecas_da_skill():
    """{seção: [peças]} de references/*.md da skill de design; vazio se o projeto não a tem."""
    pecas = {}
    for arquivo in sorted(glob.glob(os.path.join(glob.escape(RAIZ), ".claude", "skills", "**", "padrao-design-sistemas",
                                                 "references", "*.md"), recursive=True)):
        texto = (ler_arquivo(arquivo) or "").replace("\r\n", "\n")
        for titulo in re.findall(r"^## (.+?)[ \t]*$", texto, re.M):
            lista = re.search(r"^\*\*Peças:\*\* (.+)$", secao(texto, titulo) or "", re.M)
            if lista:
                pecas[titulo] = [p.strip() for p in lista[1].split(" · ")]
    return pecas


def achados_no_padrao():
    """A skill promete peças; o DESIGN.md que a cita diz onde cada uma está. Resumo sem a peça já perdeu a tela."""
    design = (ler_arquivo("DESIGN.md") or "").replace("\r\n", "\n")
    pecas = pecas_da_skill()
    if not pecas or not design:
        return
    def achado(detalhe):
        return Achado("padrao-de-tela", "DESIGN.md", f": {detalhe}")
    decisoes = set(re.findall(r"^\|\s*(D\d+)\s*\|", ler_arquivo("PLAN.md") or "", re.M))
    proprio = re.search(r"padrão próprio \((D\d+)\)", design)
    if proprio and proprio[1] in decisoes:
        return
    linhas = tabela(secao(design, "Padrão por tela"))
    if not linhas:
        yield achado("não tem a tabela 'Padrão por tela'; se o projeto não segue a skill de design, "
                     "escreva 'padrão próprio (D<n>)' com a decisão no PLAN.md")
        return
    estilos = "\n".join(ler_arquivo(a) or "" for a in git("ls-files", "-z", "-co", "--exclude-standard").split("\0")
                        if a.endswith((".css", ".scss")))
    feitas = collections.defaultdict(set)
    for celulas in linhas:
        tela, parte, peca, onde = (celulas + [""] * 4)[:4]
        if parte not in pecas:
            yield achado(f"{tela}: a skill não tem a seção '{parte}'")
            continue
        if tela in VAZIO:
            if not re.match(r"não se aplica: \S", onde):
                yield achado(f"'{parte}': diga 'não se aplica: <motivo>'")
            feitas[parte].add("")
            continue
        if peca not in pecas[parte]:
            yield achado(f"{tela}: '{parte}' não tem a peça '{peca}'")
            continue
        feitas[parte].add(tela)
        feitas[parte, tela].add(peca)
        if onde.startswith("diverge"):
            decisao = re.match(r"diverge \((D\d+)\): \S", onde)
            if not decisao or decisao[1] not in decisoes:
                yield achado(f"{tela}, '{peca}': diverge sem motivo ou sem decisão do PLAN.md")
            continue
        arquivo, *provas = re.findall(r"`([^`]+)`", onde) or [""]
        fonte = ler_arquivo(arquivo) if arquivo else None
        if fonte is None or not provas:
            yield achado(f"{tela}, '{peca}': cite o arquivo e, depois dele, a classe ou o texto que a cumpre")
            continue
        for prova in provas:
            classe = prova.startswith(".")
            if prova.lstrip(".") not in fonte or (classe and estilos and not re.search(re.escape(prova) + r"(?![\w-])", estilos)):
                yield achado(f"{tela}, '{peca}': {prova} não está em {arquivo}" + (" ou no estilo" if classe else ""))
    for parte, lista in pecas.items():
        if not feitas[parte]:
            yield achado(f"a seção '{parte}' da skill não foi usada nem marcada 'não se aplica'")
        for tela in sorted(feitas[parte] - {""}):
            for falta in [p for p in lista if p not in feitas[parte, tela]]:
                yield achado(f"{tela}: falta a peça '{falta}' de '{parte}'")
    # Uma linha pode valer para várias telas: "Produtos, Usuários".
    cobertas = {t for l in linhas for t in l[0].split(", ")}
    for celulas in tabela(secao(design, "Catálogo de telas")):
        if celulas[0] not in cobertas:
            yield achado(f"a tela '{celulas[0]}' do catálogo não cita nenhuma seção da skill")


def main():
    ap = argparse.ArgumentParser(description="Acusa mudanças que baixam a régua de qualidade.")
    ap.add_argument("--base", default="HEAD", help="commit ou branch de comparação (padrão: último commit)")
    ap.add_argument("--raiz", help="pasta com o CONSTRAINTS.md (padrão: a pasta acima de tools/)")
    opcoes = ap.parse_args()
    if opcoes.raiz:
        global RAIZ
        RAIZ = os.path.abspath(opcoes.raiz)
    pedido = opcoes.base

    base = git("merge-base", pedido, "HEAD").strip()
    novas, removidas, apagados = ler_diff(git(
        "diff", "--relative", "--unified=0", "-M", "--no-color", "--no-ext-diff", "--no-textconv",
        "--src-prefix=a/", "--dst-prefix=b/", base, "--"))
    for nome in filter(None, git("ls-files", "-z", "--others", "--exclude-standard").split("\0")):
        texto = ler_arquivo(nome)
        novas += [Linha(nome, i, t) for i, t in enumerate((texto or "").split("\n"), 1)]

    achados = list(achados_no_codigo(novas, removidas, apagados)) + list(achados_no_padrao())
    avisos = []
    campos = {}
    for l in novas:
        if e_codigo(l.arquivo) and not e_teste(l.arquivo) and CAMPO_NUMERO.search(l.texto):
            campos.setdefault(l.arquivo, l.numero)
    avisos += [f'[campo-numero] {a}:{n} — "1.000" digitado num campo de número do navegador vira 1, sem erro; '
               "leia o texto no formato da pessoa ou confirme que milhar não cabe ali." for a, n in campos.items()]

    texto_antes = git("show", f"{base}:./{LIMITES}", obrigatorio=False)
    texto_agora = ler_arquivo(LIMITES)
    antes, agora = ler_limites(texto_antes), ler_limites(texto_agora)
    if texto_agora is None and texto_antes is not None:
        achados.append(Achado("regra-removida", LIMITES, " (arquivo inteiro)"))
    elif texto_agora is None:
        avisos.append(f"{LIMITES} não existe; só o piso padrão foi conferido.")
    elif texto_antes is None:
        avisos.append(f"{LIMITES} não está no commit de comparação; mudanças nele ainda não são detectadas.")
    if texto_agora is not None:
        for rid, celulas in antes.items():
            if rid[0] == "E" or agora.get(rid) == celulas:
                continue
            if rid not in agora:
                achados.append(Achado("regra-removida", LIMITES, f" {rid}"))
            elif rid[0] in "LM" and afrouxou(celulas[2], agora[rid][2]):
                achados.append(Achado("limite-afrouxado", LIMITES, f" {rid}"))
            else:
                avisos.append(f"{LIMITES} {rid} mudou; confirme que a regra não ficou mais fraca.")

    excecoes = {}
    for rid, celulas in agora.items():
        if rid[0] != "E":
            continue
        if not excecao_valida(celulas):
            achados.append(Achado("excecao-invalida", LIMITES, f" {rid}"))
            continue
        excecoes[rid] = celulas
        if antes.get(rid) != celulas:
            avisos.append(f"exceção {rid} é nova ou mudou; confirme que o usuário a autorizou.")

    erros = 0
    for a in achados:
        rid = next((i for i, c in excecoes.items() if c[1] == a.regra and fnmatch.fnmatchcase(a.caminho, c[2])), None)
        if rid:
            avisos.append(f"[{a.regra}] {a.caminho}{a.detalhe} aceito pela exceção {rid}.")
        else:
            erros += 1
            print(f"ERRO [{a.regra}] {a.caminho}{a.detalhe} — {O_QUE_FAZER[a.regra]}.")
    for aviso in avisos:
        print(f"AVISO {aviso}")

    if erros:
        print(f"\n{erros} erro(s) desde {pedido} ({base[:7]}). Corrija a causa. Se a mudança for mesmo necessária, "
              f"peça autorização ao usuário e registre-a em {LIMITES}, na tabela Exceções.")
        sys.exit(1)
    mudados = {l.arquivo for l in [*novas, *removidas]} | set(apagados)
    if not mudados:
        print(f"AVISO nenhuma mudança para conferir desde {pedido} ({base[:7]}): se você mudou algo, a base está errada "
              "(trabalho já em commit pede --base; GIT_DIR definido aponta para outro repositório).")
    print(f"OK: nada afrouxado desde {pedido} ({base[:7]}), em {len(mudados)} arquivo(s) mudado(s).")


if __name__ == "__main__":
    main()
