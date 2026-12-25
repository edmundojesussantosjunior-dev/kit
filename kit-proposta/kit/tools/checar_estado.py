#!/usr/bin/env python3
"""Checa a coerência de STATE.md, PLAN.md e IMPROVEMENT_LEDGER.md.

Uso (na raiz do projeto):
    python tools/checar_estado.py            # checa (ou: py ... / python3 ...)
    python tools/checar_estado.py --resumo   # contexto do projeto em poucas linhas
    python tools/checar_estado.py --metrica  # linha "Métrica" da sessão atual, para o Diário do fechamento

--resumo: rode ANTES de ler qualquer outra coisa. Dá sessão, estado, próxima ação, findings
abertos e perguntas pendentes sem precisar ler o Ledger inteiro.

Checagem: rode no fim da retomada e em todo checkpoint. Cada linha ERRO diz o que corrigir.
Corrija e rode de novo até sair "OK". Quando sai OK, uma cópia dos três arquivos é guardada em
.checkpoint/ e serve de referência para detectar histórico apagado na próxima checagem
(sem .checkpoint/, a referência é o último commit do git, se houver).
Só usa a biblioteca padrão (Python 3.8+).
Saída: código 0 = OK, 1 = há erros, 2 = arquivo essencial ausente.
"""
import datetime
import os
import re
import shutil
import subprocess
import sys

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
RESUMO = "--resumo" in sys.argv
METRICA = "--metrica" in sys.argv  # linha da métrica da sessão atual, para o Diário do fechamento
PRE_COMMIT = "--pre-commit" in sys.argv  # chamado pelo hook: o que está no índice vai entrar no commit
RAIZ = ARGS[0] if ARGS else "."
SNAP = os.path.join(RAIZ, ".checkpoint")
ARQUIVOS = ["STATE.md", "PLAN.md", "IMPROVEMENT_LEDGER.md"]
ESTADOS_STATE = {"NÃO_INICIADO", "PLANEJANDO", "EXECUTANDO", "VERIFICANDO",
                 "AGUARDANDO_USUÁRIO", "BLOQUEADO", "PAUSADO", "CONCLUÍDO"}
SECOES_STATE = ["Objetivo", "Onde parei", "Próxima ação", "Em andamento (pode estar incompleto)",
                "Aguardando o usuário", "Bloqueios e riscos ativos", "Não confiar sem checar",
                "Arquivos do projeto"]
STATUS = ["IDENTIFIED", "APPROVED", "IN_PROGRESS", "REVIEW_PENDING", "VERIFIED",
          "REOPENED", "REJECTED", "DEFERRED"]
VAZIO = {"", "—", "-", "nada", "nada.", "n/a"}

erros = []
avisos = []
perguntas_abertas = []   # do Ledger, para o --resumo
atribuicoes_abertas = []
estados_atr = {}         # Estado das atribuições da execução ativa, para o --metrica


def erro(arquivo, msg):
    erros.append(f"ERRO [{arquivo}] {msg}")


def aviso(arquivo, msg):
    avisos.append(f"AVISO [{arquivo}] {msg}")


def ler(nome):
    caminho = os.path.join(RAIZ, nome)
    if not os.path.exists(caminho):
        return None
    with open(caminho, encoding="utf-8-sig") as f:
        texto = f.read()
    # acentos corrompidos: conferidos mais abaixo, em "texto corrompido"
    return texto


def campo(texto, nome):
    m = re.search(r"^- \*\*" + re.escape(nome) + r":\*\*\s*(.*)$", texto, re.M)
    return m.group(1).strip() if m else None


def instancias(texto):
    """IDs de instância num campo do Ledger: os inconfundíveis e o do formato 'tipo · ID · sessão'."""
    ids = set(re.findall(r"\b(?=[a-f-]*\d)[0-9a-f][0-9a-f-]{11,}\b", texto))
    partes = [p.strip() for p in texto.split("·")]
    if len(partes) == 3 and partes[1] not in ("", "—", "-"):
        ids.add(partes[1])
    return ids


def secoes(texto, nivel):
    """Divide o texto em {título: corpo} pelos cabeçalhos do nível dado (2 = '## ')."""
    marca = "#" * nivel + " "
    partes, atual, corpo = {}, None, []
    for linha in texto.splitlines():
        if linha.startswith(marca) and not linha.startswith(marca + "#"):
            if atual is not None:
                partes[atual] = "\n".join(corpo)
            atual, corpo = linha[len(marca):].strip(), []
        elif atual is not None:
            corpo.append(linha)
    if atual is not None:
        partes[atual] = "\n".join(corpo)
    return partes


def linhas_tabela(corpo):
    """Linhas de dados de tabelas markdown (sem cabeçalho, separador e placeholders)."""
    out = []
    for linha in corpo.splitlines():
        s = linha.strip()
        if not s.startswith("|") or re.match(r"^\|[\s\-:|]+\|$", s):
            continue
        cels = [c.strip() for c in s.strip("|").split("|")]
        # Placeholder do template: uma célula inteira como "<data>". Código como `Pick<X>` não conta.
        if any(re.fullmatch(r"<[^<>]+>", c) for c in cels):
            continue
        out.append(cels)
    return out


def sem_comentarios(texto):
    return re.sub(r"<!--.*?-->", "", texto, flags=re.S)


# ----------------------------------------------------------------- STATE.md
state = ler("STATE.md")
if state is None:
    print("STATE.md não existe. Se o projeto está começando, crie-o a partir de templates/state.md.")
    sys.exit(2)
state = sem_comentarios(state)
sessao = (campo(state, "Sessão") or "").split()[0] if campo(state, "Sessão") else ""
modo = (campo(state, "Modo") or "").upper()
ESTADOS_ATRIBUICAO = {"ATRIBUÍDA", "ENTREGUE", "DEVOLVIDA", "CONCLUÍDA", "VERIFICADA", "PARCIAL",
                      "ABORTADA", "SUBSTITUÍDA", "ÓRFÃ"}
estado = campo(state, "Estado") or ""

if not re.fullmatch(r"S\d{2,}", sessao):
    erro("STATE.md", f"campo 'Sessão' deve ser S<NN> (ex.: S02); está '{sessao}'. "
                     "Numa retomada, use o número seguinte ao da sessão anterior.")
if estado not in ESTADOS_STATE:
    erro("STATE.md", f"campo 'Estado' deve ter UM valor de {sorted(ESTADOS_STATE)}; está '{estado}'. "
                     "Nuances vão em 'Onde parei'.")
try:
    atualizado = datetime.date.fromisoformat((campo(state, "Atualizado em") or "")[:10])
    # Um dia de folga: a máquina que gravou pode estar em outro fuso.
    data_ok = atualizado <= datetime.date.today() + datetime.timedelta(days=1)
except ValueError:
    data_ok = False
if not data_ok:
    erro("STATE.md", "'Atualizado em' deve ser a data e a hora reais, no formato AAAA-MM-DD HH:MM, e não pode estar "
                     "no futuro. Pegue do relógio: Get-Date -Format \"yyyy-MM-dd HH:mm\" ou date \"+%Y-%m-%d %H:%M\".")

sec_state = secoes(state, 2)
for s in SECOES_STATE:
    if s not in sec_state:
        erro("STATE.md", f"falta a seção '## {s}' do template.")
extras = [s for s in sec_state if s not in SECOES_STATE]
if extras:
    erro("STATE.md", f"seções fora do template: {extras}. Reescreva o arquivo inteiro com as seções do "
                     "template; não acrescente seções como 'Checkpoint S02'.")
proxima = sec_state.get("Próxima ação", "").strip()
if proxima.lower() in VAZIO:
    erro("STATE.md", "'Próxima ação' está vazia. Escreva o primeiro passo concreto depois deste checkpoint.")
aguardando = sec_state.get("Aguardando o usuário", "")
em_andamento = linhas_tabela(sec_state.get("Em andamento (pode estar incompleto)", ""))

# ----------------------------------------------------------------- PLAN.md
plan = ler("PLAN.md")
if plan is None:
    erro("PLAN.md", "não existe. Crie-o a partir de templates/plan.md.")
elif sessao:
    diario = plan.split("Diário de sessões", 1)[-1]
    entradas = re.findall(r"^### .*?\b(S\d{2,})\b", diario, re.M)
    if sessao not in entradas:
        erro("PLAN.md", f"o Diário não tem entrada da sessão atual {sessao}. Acrescente '### <data> — {sessao}' "
                        "com Feito / Verificado / Decidido / Ficou para a próxima.")
    num = lambda s: int(s[1:])
    if entradas and re.fullmatch(r"S\d{2,}", sessao) and max(map(num, entradas)) > num(sessao):
        erro("STATE.md", f"campo 'Sessão' é {sessao}, mas o Diário já tem a sessão S{max(map(num, entradas)):02d}. "
                         "Atualize 'Sessão' para a sessão atual.")
    # No fechamento, o Diário da sessão leva a métrica das checagens (python tools/checar_estado.py --metrica).
    blocos_sessao = [b for b in re.split(r"^### ", diario, flags=re.M) if re.match(rf".*\b{sessao}\b", b)]
    if estado == "CONCLUÍDO" and blocos_sessao and not any("**Métrica:**" in b for b in blocos_sessao):
        aviso("PLAN.md", f"a sessão {sessao} está CONCLUÍDA, mas o Diário não tem a linha '- **Métrica:**'. "
                         "Rode python tools/checar_estado.py --metrica e cole a linha na entrada da sessão.")

# ----------------------------------------------------------------- IMPROVEMENT_LEDGER.md
ledger = ler("IMPROVEMENT_LEDGER.md")
if ledger is None:
    if "MULTIAGENTE" in modo:
        erro("IMPROVEMENT_LEDGER.md", "STATE.md diz Modo: MULTIAGENTE, mas o Ledger não existe.")
else:
    ledger = sem_comentarios(ledger)
    sec2 = secoes(ledger, 2)

    # --- findings (blocos ####)
    findings = {}
    cabecalhos = re.findall(r"^#### (IMP-\d+)", ledger, re.M)
    for fid in sorted({c for c in cabecalhos if cabecalhos.count(c) > 1}):
        erro("IMPROVEMENT_LEDGER.md", f"{fid} aparece em {cabecalhos.count(fid)} blocos; um esconde o outro. "
                                      "Junte os históricos num bloco só ou dê um ID novo ao segundo.")
    for titulo, corpo in secoes(ledger, 4).items():
        m = re.match(r"(IMP-\d+)", titulo)
        if not m:
            continue
        fid = m.group(1)
        st = (campo(corpo, "Status") or "").split()[0] if campo(corpo, "Status") else ""
        destinos = []
        for cels in linhas_tabela(corpo):
            if len(cels) >= 2 and "→" in cels[1]:
                destino = cels[1].split("→")[-1].strip().split()[0] if cels[1].split("→")[-1].strip() else ""
                if destino in STATUS:
                    destinos.append(destino)
        executor = campo(corpo, "Executor") or ""
        revisor = campo(corpo, "Revisor") or ""
        findings[fid] = {"status": st, "ultimo": destinos[-1] if destinos else None,
                         "executor": executor, "revisor": revisor, "reaberturas": destinos.count("REOPENED")}
        autor = campo(corpo, "Autor") or ""
        if instancias(executor) & instancias(revisor):
            erro("IMPROVEMENT_LEDGER.md", f"{fid}: Executor e Revisor são a mesma instância; peça a revisão a outra.")
        if instancias(autor) & instancias(executor):
            # Trabalho já revisado não se desfaz: aí o registro só pode ser explicado.
            (aviso if st == "VERIFIED" else erro)(
                "IMPROVEMENT_LEDGER.md", f"{fid}: Autor e Executor são a mesma instância; quem acha não corrige "
                                         "(§1 do protocolo).")
        if st not in STATUS:
            erro("IMPROVEMENT_LEDGER.md", f"{fid}: campo Status inválido '{st}'.")
        elif destinos and destinos[-1] != st:
            erro("IMPROVEMENT_LEDGER.md", f"{fid}: campo Status é {st}, mas a última linha do Histórico leva a "
                                          f"{destinos[-1]}. Atualize o campo Status ou acrescente a linha de "
                                          "Histórico que falta.")

    # --- Resumo
    resumo = sec2.get("Resumo (reescrito a cada checkpoint)") or next(
        (c for t, c in sec2.items() if t.startswith("Resumo")), None)
    if resumo is None:
        erro("IMPROVEMENT_LEDGER.md", "falta o bloco '## Resumo' no topo.")
    else:
        vistos, no_resumo = {}, {}
        for cels in linhas_tabela(resumo):
            if len(cels) >= 2 and cels[0] in STATUS:
                if cels[0] in vistos:
                    erro("IMPROVEMENT_LEDGER.md", f"Resumo tem mais de uma linha para {cels[0]}. Use uma linha "
                                                  "por status e mova o ID para a linha do status novo.")
                vistos[cels[0]] = True
                for fid in re.findall(r"IMP-\d+", cels[1]):
                    if fid in no_resumo:
                        erro("IMPROVEMENT_LEDGER.md", f"Resumo lista {fid} em dois status "
                                                      f"({no_resumo[fid]} e {cels[0]}).")
                    no_resumo[fid] = cels[0]
        for fid, f in findings.items():
            if fid not in no_resumo:
                erro("IMPROVEMENT_LEDGER.md", f"Resumo não lista {fid} (Status {f['status']}).")
            elif no_resumo[fid] != f["status"]:
                erro("IMPROVEMENT_LEDGER.md", f"Resumo põe {fid} em {no_resumo[fid]}, mas o bloco diz "
                                              f"{f['status']}.")
        ativa = campo(resumo, "Execução ativa") or ""
        livre = re.search(r"IMP-(\d+)", campo(resumo, "Próximo ID de finding livre") or "")
        if findings and livre and int(livre.group(1)) <= max(int(k[4:]) for k in findings):
            erro("IMPROVEMENT_LEDGER.md", "'Próximo ID de finding livre' não é maior que o último ID usado.")

        # --- execução ativa
        run_id = re.search(r"RUN-[\w-]+", ativa)
        run = sec2.get(run_id.group(0)) if run_id else None
        if run_id and run is None:
            erro("IMPROVEMENT_LEDGER.md", f"o Resumo aponta {run_id.group(0)}, mas não há seção '## {run_id.group(0)}'.")
        if run is not None and sessao:
            linhas_sessoes = re.findall(r"^- \*\*Sessões que trabalharam nesta execução:\*\*.*$", run, re.M)
            if len(linhas_sessoes) != 1:
                erro("IMPROVEMENT_LEDGER.md", f"'Sessões que trabalharam' aparece {len(linhas_sessoes)} vezes na "
                                              "execução; deve ser uma linha só.")
            if not any(re.search(r"\b" + sessao + r"\b", l) for l in linhas_sessoes):
                erro("IMPROVEMENT_LEDGER.md", f"a sessão atual {sessao} não está em 'Sessões que trabalharam'.")
            sec3 = secoes(run, 3)
            mec = next((c for t, c in sec3.items() if t.startswith("Mecanismos")), "")
            if not any(c and c[0] == sessao for c in linhas_tabela(mec)):
                erro("IMPROVEMENT_LEDGER.md", f"falta a linha da sessão {sessao} em 'Mecanismos de delegação "
                                              "verificados' (refaça a verificação nesta sessão).")
            # atribuições órfãs
            atr = next((c for t, c in sec3.items() if t.startswith("Atribuições")), "")
            for cels in linhas_tabela(atr):
                if len(cels) >= 7 and cels[6].strip():
                    est = cels[6].split()[0].upper().strip("*`")
                    if est not in ESTADOS_ATRIBUICAO and est != "ESTADO" and not est.startswith("<"):
                        erro("IMPROVEMENT_LEDGER.md", f"atribuição '{cels[0]}' tem Estado '{est}', que não é um de "
                                                      f"{sorted(ESTADOS_ATRIBUICAO)}.")
                if len(cels) >= 7 and cels[6].strip() and not cels[6].startswith("<"):
                    e = cels[6].split()[0].upper().strip("*`")
                    if e != "ESTADO":  # cabeçalho da tabela
                        estados_atr[e] = estados_atr.get(e, 0) + 1
                if len(cels) >= 7 and "ATRIBUÍDA" in cels[6].upper() and "ÓRF" not in cels[6].upper():
                    atribuicoes_abertas.append(f"{cels[0]} ({cels[3]}, {cels[4]})")
                if len(cels) >= 7 and "ATRIBUÍDA" in cels[6].upper() and "ÓRF" not in cels[6].upper() \
                        and cels[4] != sessao:
                    erro("IMPROVEMENT_LEDGER.md", f"atribuição '{cels[0]}' ({cels[3]}, sessão {cels[4]}) está "
                                                  "ATRIBUÍDA, mas é de outra sessão: marque o Estado como ÓRFÃ e "
                                                  "ponha a reatribuição na Próxima ação do STATE.md.")
            # delegação em STATE.md e no Ledger: uma sem a outra some na retomada
            abertas = " ".join(atribuicoes_abertas)
            abertas += "".join(f" F{n}" for a, b in re.findall(r"\bF(\d+) a F(\d+)\b", abertas)
                               for n in range(int(a), int(b) + 1))
            for cels in em_andamento if "MULTIAGENTE" in modo else []:
                faltam = [i for i in re.findall(r"\bF\d+\b", cels[0]) if not re.search(rf"\b{i}\b", abertas)]
                if faltam:
                    erro("IMPROVEMENT_LEDGER.md", f"STATE.md tem {', '.join(faltam)} em andamento, mas não há "
                                                  "atribuição ATRIBUÍDA no Ledger. Registre a delegação ou tire a "
                                                  "frente de 'Em andamento'.")
            # perguntas sem resposta
            perg = next((c for t, c in sec3.items() if t.startswith("Perguntas")), "")
            for cels in linhas_tabela(perg):
                if len(cels) >= 5 and cels[4].lower() in VAZIO and cels[3].lower() not in VAZIO:
                    perguntas_abertas.append(f"{cels[0]}: {cels[3]}")
                    ids = sorted(set(re.findall(r"IMP-\d+", cels[2] + " " + cels[3])))
                    if aguardando.strip().lower() in VAZIO or (ids and not any(i in aguardando for i in ids)):
                        erro("STATE.md", f"pergunta sem resposta no Ledger ({cels[0]}, {', '.join(ids) or 'sem ID'}) "
                                         "não aparece em 'Aguardando o usuário'.")

    # --- findings em andamento de outra sessão
    for fid, f in findings.items():
        if f["status"] == "IN_PROGRESS" and sessao and sessao not in f["executor"]:
            erro("IMPROVEMENT_LEDGER.md", f"{fid} está IN_PROGRESS com executor de outra sessão "
                                          f"('{f['executor']}'). Na retomada ele vira APPROVED, com linha no "
                                          "Histórico: 'órfão da sessão <a que atribuiu>'.")

# --- STATE: em andamento não pode citar instâncias de outra sessão
for cels in em_andamento:
    if cels and cels[0] not in VAZIO and sessao and len(cels) >= 2 and re.search(r"\bS\d{2,}\b", cels[1]) \
            and sessao not in cels[1]:
        erro("STATE.md", f"'Em andamento' ainda lista '{cels[0]}' de outra sessão ({cels[1]}). Órfãos tratados "
                         "saem dessa tabela e vão para 'Próxima ação' ou 'Não confiar sem checar'.")

# ----------------------------------------------------------------- histórico apagado?
def referencia(nome):
    """Versão de referência: última checagem OK (.checkpoint/) ou, sem ela, o último commit."""
    snap = os.path.join(SNAP, nome)
    if os.path.exists(snap):
        with open(snap, encoding="utf-8-sig") as f:
            return f.read(), f".checkpoint/{nome}"
    try:
        r = subprocess.run(["git", "-C", RAIZ, "show", "HEAD:" + nome], capture_output=True, timeout=20)
        if r.returncode == 0:
            return r.stdout.decode("utf-8", "replace"), f"git show HEAD:{nome}"
    except (OSError, subprocess.SubprocessError):
        return None, None  # sem git ou sem resposta: não há referência para comparar
    return None, None


def marcas_ledger(texto):
    ids = set(re.findall(r"^#### (IMP-\d+)", texto, re.M))
    runs = set(re.findall(r"^## (RUN-[\w-]+)", texto, re.M))
    hist = {}
    for titulo, corpo in secoes(sem_comentarios(texto), 4).items():
        m = re.match(r"(IMP-\d+)", titulo)
        if m:
            hist[m.group(1)] = sum(1 for c in linhas_tabela(corpo) if len(c) >= 2 and "→" in c[1])
    return ids, runs, hist


def marcas_plan(texto):
    diario = texto.split("Diário de sessões", 1)[-1]
    return (set(re.findall(r"^### .*?\b(S\d{2,})\b", diario, re.M)),
            set(re.findall(r"^\|\s*([CD]\d+)\s*\|", texto, re.M)))


restaurar = ("Restaure a versão de referência ({ref}) e reaplique por edição pontual só as mudanças "
             "desta sessão. Nunca recrie o arquivo a partir do template quando ele já existe.")
if ledger is not None:
    ref, origem = referencia("IMPROVEMENT_LEDGER.md")
    if ref:
        ids0, runs0, hist0 = marcas_ledger(ref)
        ids1, runs1, hist1 = marcas_ledger(ledger)
        sumiu = sorted(ids0 - ids1) + sorted(runs0 - runs1)
        if sumiu:
            erro("IMPROVEMENT_LEDGER.md", f"histórico apagado: sumiram {', '.join(sumiu)}. " +
                 restaurar.format(ref=origem))
        encolheu = [f for f in hist0 if f in hist1 and hist1[f] < hist0[f]]
        if encolheu:
            erro("IMPROVEMENT_LEDGER.md", f"linhas de Histórico apagadas em {', '.join(sorted(encolheu))}. " +
                 restaurar.format(ref=origem))
if plan is not None:
    ref, origem = referencia("PLAN.md")
    if ref:
        (s0, c0), (s1, c1) = marcas_plan(ref), marcas_plan(plan)
        sumiu = sorted(s0 - s1) + sorted(c0 - c1)
        if sumiu:
            erro("PLAN.md", f"conteúdo apagado: sumiram {', '.join(sumiu)} (entradas do Diário, critérios ou "
                            "decisões). " + restaurar.format(ref=origem))


# ----------------------------------------------------------------- --resumo
if RESUMO:
    def bloco(titulo):
        return " ".join(l.strip() for l in sec_state.get(titulo, "").splitlines() if l.strip()) or "—"
    print(f"Sessão anterior: {sessao or '?'} · Modo: {modo or '?'} · Estado: {estado or '?'} · "
          f"Atualizado em: {campo(state, 'Atualizado em') or '?'}")
    print(f"Objetivo: {bloco('Objetivo')}")
    print(f"Onde parei: {bloco('Onde parei')}")
    print(f"Próxima ação (segundo o STATE.md): {bloco('Próxima ação')}")
    print(f"Aguardando o usuário: {bloco('Aguardando o usuário')}")
    print(f"Não confiar sem checar: {bloco('Não confiar sem checar')}")
    if plan is not None:
        crit = [f"{c[0]}={c[3]}" for c in linhas_tabela(plan.split('## 2.', 1)[-1].split('## 3.', 1)[0])
                if len(c) >= 4 and re.fullmatch(r"C\d+", c[0])]
        if crit:
            print(f"Critérios: {', '.join(crit)}")
    if ledger is not None:
        abertos = [f"{k} {v['status']}" for k, v in sorted(findings.items())
                   if v["status"] not in ("VERIFIED", "REJECTED", "DEFERRED")]
        print(f"Execução ativa: {campo(ledger, 'Execução ativa') or '—'} · "
              f"Fase/iteração: {campo(ledger, 'Fase / iteração') or '—'}")
        print(f"Findings abertos: {', '.join(abertos) or 'nenhum'} · total: {len(findings)}")
        print(f"Atribuições sem relatório (Ledger): {'; '.join(atribuicoes_abertas) or 'nenhuma'}")
        print(f"Perguntas sem resposta (Ledger): {'; '.join(perguntas_abertas) or 'nenhuma'}")
    hist = os.path.join(SNAP, "historico.csv")
    if os.path.exists(hist):
        with open(hist, encoding="utf-8") as f:
            regs = [l.rstrip("\n").split(";") for l in f.readlines()[1:] if l.count(";") >= 5]
        if regs:
            com_erro = [r for r in regs if r[3] != "0"]
            barrados = [r for r in com_erro if r[2] == "pre-commit"]
            print(f"Checagens registradas desde {regs[0][0][:10]}: {len(regs)} · com erro: {len(com_erro)} · "
                  f"commits barrados pelo hook: {len(barrados)}")
    print(f"\nInconsistências encontradas: {len(erros)}"
          + (" (rode sem --resumo para ver e corrigir)" if erros else ""))
    print("Para detalhes, leia só a seção necessária (o bloco do finding, a §2 do PLAN), não o arquivo inteiro.")
    sys.exit(0)

# ----------------------------------------------------------------- --metrica
if METRICA:
    hist = os.path.join(SNAP, "historico.csv")
    regs = []
    if os.path.exists(hist):
        with open(hist, encoding="utf-8") as f:
            regs = [l.rstrip("\n").split(";") for l in f.readlines()[1:] if l.count(";") >= 5]
    regs = [r for r in regs if r[1] == sessao]
    com_erro = [r for r in regs if r[3] != "0"]
    barrados = sum(1 for r in com_erro if r[2] == "pre-commit")
    contagem = {}
    for r in com_erro:
        contagem[r[5] or "?"] = contagem.get(r[5] or "?", 0) + 1
    comuns = ", ".join(f"{k} ({v})" for k, v in sorted(contagem.items(), key=lambda kv: -kv[1])[:3]) or "nenhum"
    print(f"- **Métrica:** {len(regs)} checagens nesta sessão, {len(com_erro)} com erro, "
          f"{barrados} commit(s) barrado(s) pelo hook; onde mais errou: {comuns}."
          + (f" Ledger: {len(findings)} finding(s), {sum(1 for f in findings.values() if f['status'] == 'VERIFIED')} "
             f"VERIFIED, {sum(f['reaberturas'] for f in findings.values())} reabertura(s) antes do PASS; "
             f"{sum(estados_atr.values())} atribuição(ões) na execução ativa, {estados_atr.get('ABORTADA', 0)} "
             f"abortada(s) por timebox, {estados_atr.get('SUBSTITUÍDA', 0)} substituída(s)." if ledger is not None else ""))
    sys.exit(0)

# ----------------------------------------------------------------- arquivos de controle no git
def git(*args):
    try:
        return subprocess.run(["git", "-C", RAIZ, *args], capture_output=True, timeout=20).returncode
    except Exception:
        return None

if git("rev-parse", "--is-inside-work-tree") == 0:
    for nome in ARQUIVOS + ["CONSTRAINTS.md"]:
        if not os.path.exists(os.path.join(RAIZ, nome)):
            continue
        if git("check-ignore", "-q", nome) == 0:
            erro(nome, "está ignorado pelo git (.gitignore). Os arquivos de controle são a memória do projeto e "
                       "precisam ser versionados: tire-os do .gitignore.")
        elif git("ls-files", "--error-unmatch", nome) != 0:
            aviso(nome, "ainda não está no git. Inclua-o no próximo commit, junto com o trabalho que ele descreve.")

# ----------------------------------------------------------------- commit e push declarados
# "Tudo commitado" e "enviado" no STATE são afirmações sobre o git: conferidas aqui, não acreditadas.
# Os próprios arquivos de controle ficam de fora: eles mudam justamente ao escrever o checkpoint.
def git_saida(*args):
    try:
        r = subprocess.run(["git", "-C", RAIZ, "-c", "core.quotepath=off", *args],
                           capture_output=True, timeout=20, encoding="utf-8")
        return r.stdout if r.returncode == 0 else None
    except Exception:
        return None

if git_saida("rev-parse", "--is-inside-work-tree") is not None:
    # Avalia trecho a trecho: "Tudo commitado; sem push." afirma o commit e nega o push.
    trechos = [t for t in re.split(r"[;.\n]", state) if not re.search(r"\b(sem|não|nao|falta)\b", t, re.I)]
    if any(re.search(r"\btudo commitado\b", t, re.I) for t in trechos):
        controle = set(ARQUIVOS + ["CONSTRAINTS.md"])
        linhas = (git_saida("status", "--porcelain", "--", ".") or "").splitlines()
        if PRE_COMMIT:  # no hook, o que já está no índice entra neste commit
            linhas = [l for l in linhas if l[1:2] != " "]
        sujos = [l[3:].strip('"') for l in linhas]
        sujos = [s for s in sujos if os.path.basename(s) not in controle and not s.startswith(".checkpoint")]
        if sujos:
            erro("STATE.md", f"diz 'tudo commitado', mas o git mostra {len(sujos)} arquivo(s) sem commit "
                             f"(ex.: {sujos[0]}). Faça o commit ou corrija o STATE.")
    if any(re.search(r"\bpush feito\b", t, re.I) or (re.search(r"\benviad[oa]s?\b", t, re.I)
           and re.search(r"github|origin|remoto|push|gitlab", t, re.I)) for t in trechos) \
            and not os.environ.get("CI"):  # no CI o commit testado já está no servidor e não há upstream
        frente = git_saida("rev-list", "--count", "@{u}..HEAD")
        if frente is None:
            erro("STATE.md", "diz que o trabalho foi enviado, mas o branch não tem remoto (upstream). "
                             "Corrija o STATE ou configure o remoto.")
        elif frente.strip() != "0":
            erro("STATE.md", f"diz que o trabalho foi enviado, mas há {frente.strip()} commit(s) sem push. "
                             "Faça o push ou corrija o STATE.")

# ----------------------------------------------------------------- texto corrompido (codificação)
# UTF-8 lido como Latin-1/1252 vira "Ã£", "Ã§", "â€": quem grava esse texto corrompe o arquivo em silêncio.
MOJIBAKE = re.compile(r"Ã[£§ª©¡³µ­º¢¼‰“]|â€[™œ\x9d“”˜¦]|Â[ºª°]")
alvos = [n for n in ARQUIVOS + ["CONSTRAINTS.md"]]
for base in ["", "kit"]:
    for raiz_md, _, arqs in os.walk(os.path.join(RAIZ, base, ".claude")) if os.path.isdir(os.path.join(RAIZ, base, ".claude")) else []:
        alvos += [os.path.relpath(os.path.join(raiz_md, a), RAIZ) for a in arqs if a.endswith(".md")]
    for pasta in [base, os.path.join(base, "templates")]:
        d = os.path.join(RAIZ, pasta)
        if os.path.isdir(d):
            alvos += [os.path.join(pasta, a) for a in os.listdir(d) if a.endswith(".md")]
for nome in sorted(set(os.path.normpath(a) for a in alvos)):
    p = os.path.join(RAIZ, nome)
    if not os.path.isfile(p):
        continue
    with open(p, encoding="utf-8", errors="replace") as f:
        for n, linha in enumerate(f, 1):
            if MOJIBAKE.search(re.sub(r"`[^`]*`", "", linha)):  # exemplos entre crases são permitidos
                erro(nome, f"linha {n} tem texto corrompido (ex.: 'Ã£' no lugar de 'ã'): o arquivo foi lido ou gravado "
                           "com a codificação errada. Restaure a linha do git ou de .checkpoint/ e grave em UTF-8.")
                break

# ----------------------------------------------------------------- caminhos citados no STATE
# Todo arquivo listado em "Arquivos do projeto" precisa existir: arquivo movido ou apagado
# deixa a próxima sessão procurando o que não está lá.
for linha in sec_state.get("Arquivos do projeto", "").splitlines():
    if "a criar" in linha.lower():
        continue
    for cam in re.findall(r"`([^`<>]+\.[A-Za-z0-9]{1,5})`", linha):
        if cam == "IMPROVEMENT_LEDGER.md" and "MULTI" not in modo:
            continue
        if not os.path.exists(os.path.join(RAIZ, cam)):
            erro("STATE.md", f"'Arquivos do projeto' cita `{cam}`, que não existe. Corrija o caminho, "
                             "tire a linha ou escreva 'a criar' nela.")

# ----------------------------------------------------------------- orçamento do kit
# O kit cresce a cada fechamento; sem teto, o custo de toda sessão só aumenta.
# Passou do teto: para entrar uma regra, junte duas ou tire a menos útil. Subir o teto é decisão do usuário.
ORCAMENTO = {  # caracteres
    "AGENTS.md": 24000,
    "EVOLUIR_KIT.md": 5000,
    "MULTIAGENT_IMPROVEMENT_PROTOCOL.md": 35000,
    "templates/delegation-prompts.md": 22000,
}
# Na oficina do kit, o pacote fica em kit/: mede os dois lugares.
for base in [RAIZ, os.path.join(RAIZ, "kit")]:
    for nome, teto in ORCAMENTO.items():
        p = os.path.join(base, nome)
        if os.path.exists(p):
            n = len(open(p, encoding="utf-8").read())
            if n > teto:
                erro(os.path.relpath(p, RAIZ), f"tem {n} caracteres; o orçamento é {teto}. "
                                               "Junte ou tire regras antes de acrescentar.")
    skills = os.path.join(base, ".claude", "skills")
    if os.path.isdir(skills):
        for pasta, _, arqs in os.walk(skills):
            if os.path.basename(pasta) == "references":  # lidas sob demanda: teto por arquivo
                for a in arqs:
                    p = os.path.join(pasta, a)
                    n = len(open(p, encoding="utf-8").read()) if a.endswith(".md") else 0
                    if n > 20000:
                        erro(os.path.relpath(p, RAIZ), f"tem {n} caracteres; o orçamento de uma referência é 20000. "
                                                       "Divida por tela ou componente.")
            if "SKILL.md" in arqs:
                p = os.path.join(pasta, "SKILL.md")
                teto = 30000 if "padrao-design" in pasta else 15000
                n = len(open(p, encoding="utf-8").read())
                if n > teto:
                    erro(os.path.relpath(p, RAIZ), f"tem {n} caracteres; o orçamento é {teto}. "
                                                   "Junte ou tire regras antes de acrescentar.")

# ----------------------------------------------------------------- regra duplicada no kit
# A mesma regra em dois lugares engorda o kit e, quando só um é editado, vira contradição.
# Compara só o que o mesmo leitor lê junto: skills e prompts de delegação são lidos sozinhos e
# repetem algumas regras de propósito. É AVISO: acha frase parecida, não regra igual dita de outro jeito.
def frases(caminho):
    """[(linha, texto, palavras)] das frases com 8 palavras distintas ou mais, sem código nem metadados."""
    achadas, em_codigo, em_meta = [], False, False
    with open(caminho, encoding="utf-8") as f:
        for n, linha in enumerate(f, 1):
            if linha.strip() == "---" and (n == 1 or em_meta):  # frontmatter: a descrição repete o corpo
                em_meta = n == 1
                continue
            if linha.lstrip().startswith("```"):
                em_codigo = not em_codigo
            if em_codigo or em_meta:
                continue
            for frase in re.split(r"(?<=[.!?:;])\s+", re.sub(r"`[^`]*`", " ", linha)):
                palavras = set(re.findall(r"[^\W\d_]{3,}", frase.lower()))
                if len(palavras) >= 8:
                    achadas.append((n, frase.strip(" -*|\n"), palavras))
    return achadas


def duplicadas(caminhos):
    todas = [(os.path.relpath(c, RAIZ), *f) for c in caminhos for f in frases(c)]
    for i, (arq, n, texto, pal) in enumerate(todas):
        for arq2, n2, _, pal2 in todas[i + 1:]:
            if len(pal & pal2) >= 0.75 * len(pal | pal2):
                aviso(f"{arq2}:{n2}", f"regra parecida com {arq}:{n} (\"{texto[:60]}\"). "
                                      "Deixe em um lugar só e aponte para ele.")


for base in [RAIZ, os.path.join(RAIZ, "kit")]:
    nucleo = [os.path.join(base, n) for n in ("AGENTS.md", "EVOLUIR_KIT.md", "MULTIAGENT_IMPROVEMENT_PROTOCOL.md")]
    duplicadas([c for c in nucleo if os.path.exists(c)])
    for pasta, _, arqs in os.walk(os.path.join(base, ".claude", "skills")):
        if "SKILL.md" in arqs and ".copia-do-kit" not in arqs:
            ref = os.path.join(pasta, "references")
            extras = sorted(os.listdir(ref)) if os.path.isdir(ref) else []
            duplicadas([os.path.join(pasta, "SKILL.md")] + [os.path.join(ref, a) for a in extras if a.endswith(".md")])

# ----------------------------------------------------------------- métrica: histórico das checagens
# Cada checagem vira uma linha em .checkpoint/historico.csv (local, fora do git). O --resumo e o
# fechamento usam isso para medir se o kit funciona: quantas checagens, quantas com erro, quantas barradas.
def registrar():
    try:
        os.makedirs(SNAP, exist_ok=True)
        caminho = os.path.join(SNAP, "historico.csv")
        novo = not os.path.exists(caminho)
        with open(caminho, "a", encoding="utf-8", newline="") as f:
            if novo:
                f.write("data;sessao;origem;erros;avisos;primeiro_erro\n")
            primeiro = erros[0].split("]")[0].replace("ERRO [", "").replace(";", ",") if erros else ""
            f.write(f"{datetime.datetime.now():%Y-%m-%d %H:%M};{sessao};"
                    f"{'pre-commit' if PRE_COMMIT else 'manual'};{len(erros)};{len(avisos)};{primeiro}\n")
    except OSError as e:
        avisos.append(f"AVISO [.checkpoint] não foi possível gravar o histórico das checagens: {e}")

registrar()

# ----------------------------------------------------------------- saída
for linha in erros + avisos:
    print(linha)
if erros:
    print(f"\n{len(erros)} erro(s). Corrija e rode de novo: python tools/checar_estado.py")
    sys.exit(1)
os.makedirs(SNAP, exist_ok=True)
for nome in ARQUIVOS:
    if os.path.exists(os.path.join(RAIZ, nome)):
        shutil.copy2(os.path.join(RAIZ, nome), os.path.join(SNAP, nome))
with open(os.path.join(SNAP, "LEIA.txt"), "w", encoding="utf-8") as f:
    f.write("Cópia automática do último checkpoint OK, gravada por tools/checar_estado.py.\n"
            "Serve para detectar e restaurar histórico apagado. Não edite.\n")
print(f"OK: STATE.md, PLAN.md e Ledger coerentes para a sessão {sessao or '?'}. Cópia de referência em .checkpoint/.")
sys.exit(0)
