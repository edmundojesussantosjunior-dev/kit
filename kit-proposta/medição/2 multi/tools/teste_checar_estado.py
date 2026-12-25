#!/usr/bin/env python3
"""Testes de checar_estado.py. Rode ao mudar o checador: python tools/teste_checar_estado.py

Cada teste monta os três arquivos de estado numa pasta temporária; nada toca o projeto.
Regra nova no checador entra com dois testes: um caso ruim que falha e um caso bom que passa.
"""
import datetime
import os
import shutil
import subprocess
import sys
import tempfile
import unittest

os.environ.pop("CI", None)  # os testes simulam a máquina local, mesmo rodando no CI

SCRIPT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "checar_estado.py")
HOJE = datetime.date.today()

STATE = f"""# STATE

- **Atualizado em:** {HOJE} 10:00
- **Sessão:** S01
- **Modo:** MULTIAGENTE
- **Estado:** EXECUTANDO

## Objetivo

Teste.

## Onde parei

Etapa 1.

## Próxima ação

Rodar os testes.

## Em andamento (pode estar incompleto)

nada

## Aguardando o usuário

nada

## Bloqueios e riscos ativos

nada

## Não confiar sem checar

nada

## Arquivos do projeto

nada
"""

PLAN = f"""# PLAN

## Diário de sessões

### {HOJE} — S01

Feito.
"""


def finding(status, titulo="Título"):
    return f"""#### IMP-001 — {titulo}

- **Status:** {status}
- **Executor:** E1 · S01

| Data | De → Para | Quem decidiu | Motivo |
|---|---|---|---|
| {HOJE} | — → {status} | coordenadora | teste |

"""


def ledger(blocos, no_resumo="VERIFIED"):
    return f"""# IMPROVEMENT_LEDGER

## Resumo (reescrito a cada checkpoint)

- **Execução ativa:** —
- **Próximo ID de finding livre:** IMP-002

| Status | Findings |
|---|---|
| {no_resumo} | IMP-001 |

## RUN-20260101-teste

### Findings

{blocos}"""


class Testes(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.mkdtemp(prefix="checar-estado-")
        self.addCleanup(shutil.rmtree, self.dir, ignore_errors=True)

    def rodar(self, state=STATE, plan=PLAN, blocos=None):
        textos = {"STATE.md": state, "PLAN.md": plan, "IMPROVEMENT_LEDGER.md": ledger(blocos or finding("VERIFIED"))}
        for nome, texto in textos.items():
            with open(os.path.join(self.dir, nome), "w", encoding="utf-8", newline="\n") as f:
                f.write(texto)
        r = subprocess.run([sys.executable, SCRIPT, self.dir], capture_output=True, encoding="utf-8")
        return r.returncode, r.stdout + r.stderr

    def acusa(self, trecho, **arquivos):
        cod, saida = self.rodar(**arquivos)
        self.assertIn(trecho, saida)
        self.assertEqual(cod, 1, saida)

    def test_estado_bom_passa(self):
        cod, saida = self.rodar()
        self.assertEqual(cod, 0, saida)
        self.assertIn("OK:", saida)

    def test_data_que_nao_e_data(self):
        self.acusa("'Atualizado em'", state=STATE.replace(f"{HOJE} 10:00", "ontem"))

    def test_data_impossivel(self):
        self.acusa("'Atualizado em'", state=STATE.replace(f"{HOJE} 10:00", "2026-02-31 10:00"))

    def test_data_no_futuro(self):
        futuro = HOJE + datetime.timedelta(days=9)
        self.acusa("'Atualizado em'", state=STATE.replace(f"{HOJE} 10:00", f"{futuro} 10:00"))

    def test_finding_repetido_nao_esconde_o_que_ficou_aberto(self):
        self.acusa("IMP-001 aparece em 2 blocos", blocos=finding("REOPENED", "Aberto") + finding("VERIFIED", "Fechado"))

    def test_finding_repetido_com_o_mesmo_titulo(self):
        self.acusa("IMP-001 aparece em 2 blocos", blocos=finding("REOPENED") + finding("VERIFIED"))


    def test_arquivo_de_controle_ignorado_pelo_git(self):
        subprocess.run(["git", "init", "-q", self.dir], check=True)
        with open(os.path.join(self.dir, ".gitignore"), "w", encoding="utf-8") as f:
            f.write("STATE.md\nPLAN.md\n")
        self.acusa("está ignorado pelo git")

    def test_arquivo_de_controle_fora_do_commit_so_avisa(self):
        subprocess.run(["git", "init", "-q", self.dir], check=True)
        cod, saida = self.rodar()
        self.assertEqual(cod, 0, saida)
        self.assertIn("ainda não está no git", saida)

    def test_arquivo_citado_que_nao_existe(self):
        self.acusa("`sumiu.html`, que não existe",
                   state=STATE.replace("## Arquivos do projeto\n\nnada", "## Arquivos do projeto\n\n- `sumiu.html` — tela"))

    def test_arquivo_citado_que_existe_ou_a_criar_passa(self):
        s = STATE.replace("## Arquivos do projeto\n\nnada",
                          "## Arquivos do projeto\n\n- `PLAN.md` — plano\n- `novo.py` — a criar\n- <entregáveis>")
        cod, saida = self.rodar(state=s)
        self.assertEqual(cod, 0, saida)

    def _git(self, *a, cwd=None):
        subprocess.run(["git", "-c", "user.name=t", "-c", "user.email=t@t.invalid", *a],
                       cwd=cwd or self.dir, check=True, capture_output=True)

    def _repo_com_remoto(self):
        remoto = tempfile.mkdtemp(prefix="remoto-")
        self.addCleanup(shutil.rmtree, remoto, ignore_errors=True)
        self._git("init", "-q", "--bare", remoto, cwd=remoto)
        self._git("init", "-q")
        self.rodar()
        self._git("add", "-A")
        self._git("commit", "-qm", "base")
        self._git("remote", "add", "origin", remoto)
        self._git("push", "-q", "-u", "origin", "HEAD:main")
        return remoto

    def test_tudo_commitado_com_arquivo_sem_commit(self):
        subprocess.run(["git", "init", "-q", self.dir], check=True)
        open(os.path.join(self.dir, "app.py"), "w").close()
        self.acusa("diz 'tudo commitado'", state=STATE.replace("## Não confiar sem checar\n\nnada",
                                                                "## Não confiar sem checar\n\n- Tudo commitado."))

    def test_tudo_commitado_verdadeiro_passa(self):
        subprocess.run(["git", "init", "-q", self.dir], check=True)
        cod, saida = self.rodar(state=STATE.replace("## Não confiar sem checar\n\nnada",
                                                     "## Não confiar sem checar\n\n- Tudo commitado."))
        self.assertEqual(cod, 0, saida)

    def test_enviado_com_commit_sem_push(self):
        self._repo_com_remoto()
        with open(os.path.join(self.dir, "app.py"), "w") as f:
            f.write("x")
        self._git("add", "app.py")
        self._git("commit", "-qm", "novo")
        self.acusa("commit(s) sem push", state=STATE.replace("## Não confiar sem checar\n\nnada",
                                                             "## Não confiar sem checar\n\n- Enviado ao GitHub."))

    def test_enviado_verdadeiro_passa(self):
        self._repo_com_remoto()
        cod, saida = self.rodar(state=STATE.replace("## Não confiar sem checar\n\nnada",
                                                     "## Não confiar sem checar\n\n- Enviado ao GitHub."))
        self.assertEqual(cod, 0, saida)

    def test_enviado_no_ci_sem_upstream_passa(self):
        subprocess.run(["git", "init", "-q", self.dir], check=True)
        os.environ["CI"] = "true"
        self.addCleanup(os.environ.pop, "CI", None)
        cod, saida = self.rodar(state=STATE.replace("## Não confiar sem checar\n\nnada",
                                                     "## Não confiar sem checar\n\n- Enviado ao GitHub."))
        self.assertEqual(cod, 0, saida)

    def test_ci_de_exemplo_roda_os_checadores(self):
        ci = open(os.path.join(os.path.dirname(SCRIPT), "..", "templates", "ci-github.yml"), encoding="utf-8").read()
        for trecho in ("tools/checar_estado.py", "tools/checar_mudancas.py --base", "fetch-depth: 0", "tools/teste_"):
            self.assertIn(trecho, ci)

    def test_enviado_sem_contexto_de_git_nao_acusa(self):
        subprocess.run(["git", "init", "-q", self.dir], check=True)
        cod, saida = self.rodar(state=STATE.replace("## Não confiar sem checar\n\nnada",
                                                     "## Não confiar sem checar\n\n- Formulário enviado pelo usuário."))
        self.assertEqual(cod, 0, saida)

    def test_commitado_e_sem_push_na_mesma_linha(self):
        subprocess.run(["git", "init", "-q", self.dir], check=True)
        open(os.path.join(self.dir, "app.py"), "w").close()
        self.acusa("diz 'tudo commitado'", state=STATE.replace("## Não confiar sem checar\n\nnada",
                                                                "## Não confiar sem checar\n\n- Tudo commitado no main local; sem push."))

    def test_agents_da_oficina_em_kit_acima_do_orcamento(self):
        os.makedirs(os.path.join(self.dir, "kit"))
        with open(os.path.join(self.dir, "kit", "AGENTS.md"), "w", encoding="utf-8") as f:
            f.write("x" * 24001)
        self.acusa("o orçamento é 24000")

    def test_hook_barra_commit_com_erro_e_deixa_passar_o_certo(self):
        aqui = os.path.dirname(SCRIPT)
        os.makedirs(os.path.join(self.dir, "tools"))
        for nome in ("checar_estado.py", "checar_mudancas.py", "instalar_hook.py"):
            shutil.copy2(os.path.join(aqui, nome), os.path.join(self.dir, "tools"))
        self._git("init", "-q")
        self.rodar()
        r = subprocess.run([sys.executable, "tools/instalar_hook.py"], cwd=self.dir, capture_output=True, encoding="utf-8")
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self._git("add", "-A")
        self._git("commit", "-qm", "base")  # estado bom: passa
        with open(os.path.join(self.dir, "STATE.md"), "w", encoding="utf-8") as f:
            f.write(STATE.replace("**Sessão:** S01", "**Sessão:** um"))
        self._git("add", "-A")
        r = subprocess.run(["git", "-c", "user.name=t", "-c", "user.email=t@t.invalid", "commit", "-qm", "ruim"],
                           cwd=self.dir, capture_output=True, encoding="utf-8")
        self.assertNotEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn("Commit barrado", r.stdout + r.stderr)

    def test_hook_nao_substitui_hook_alheio(self):
        os.makedirs(os.path.join(self.dir, "tools"))
        shutil.copy2(os.path.join(os.path.dirname(SCRIPT), "instalar_hook.py"), os.path.join(self.dir, "tools"))
        self._git("init", "-q")
        with open(os.path.join(self.dir, ".git", "hooks", "pre-commit"), "w") as f:
            f.write("#!/bin/sh\necho meu\n")
        r = subprocess.run([sys.executable, "tools/instalar_hook.py"], cwd=self.dir, capture_output=True, encoding="utf-8")
        self.assertEqual(r.returncode, 1, r.stdout)
        with open(os.path.join(self.dir, ".git", "hooks", "pre-commit")) as f:
            self.assertIn("echo meu", f.read())

    def test_texto_corrompido_no_state(self):
        self.acusa("texto corrompido", state=STATE.replace("Rodar os testes.", "Rodar os testes da sessÃ£o."))

    def test_exemplo_de_corrompido_entre_crases_passa(self):
        cod, saida = self.rodar(state=STATE.replace("Rodar os testes.", "Rodar os testes (se aparecer `Ã£`, releia)."))
        self.assertEqual(cod, 0, saida)

    def test_historico_registra_e_resumo_mostra(self):
        self.rodar()
        self.rodar(state=STATE.replace("**Sessão:** S01", "**Sessão:** um"))
        with open(os.path.join(self.dir, ".checkpoint", "historico.csv"), encoding="utf-8") as f:
            linhas = f.read().splitlines()
        self.assertEqual(len(linhas), 3, linhas)
        self.assertTrue(linhas[2].split(";")[3] != "0", linhas)
        r = subprocess.run([sys.executable, SCRIPT, self.dir, "--resumo"], capture_output=True, encoding="utf-8")
        self.assertIn("Checagens registradas", r.stdout)
        self.assertIn("com erro: 1", r.stdout)

    def test_metrica_da_sessao(self):
        self.rodar()
        self.rodar(plan=PLAN.replace("S01", "S09"))  # erro: Diário sem a sessão atual
        r = subprocess.run([sys.executable, SCRIPT, self.dir, "--metrica"], capture_output=True, encoding="utf-8")
        self.assertIn("2 checagens nesta sessão, 1 com erro", r.stdout)
        self.assertIn("PLAN.md (1)", r.stdout)

    def test_sessao_concluida_sem_metrica_avisa(self):
        cod, saida = self.rodar(state=STATE.replace("EXECUTANDO", "CONCLUÍDO"))
        self.assertEqual(cod, 0, saida)
        self.assertIn("não tem a linha '- **Métrica:**'", saida)

    def test_sessao_concluida_com_metrica_nao_avisa(self):
        cod, saida = self.rodar(state=STATE.replace("EXECUTANDO", "CONCLUÍDO"),
                                plan=PLAN.replace("Feito.", "Feito.\n- **Métrica:** 1 checagens nesta sessão."))
        self.assertNotIn("Métrica", saida)

    def _iniciar(self, *extra):
        os.makedirs(os.path.join(self.dir, "tools"))
        aqui = os.path.dirname(SCRIPT)
        for nome in ("checar_estado.py", "iniciar_projeto.py"):
            shutil.copy2(os.path.join(aqui, nome), os.path.join(self.dir, "tools"))
        shutil.copytree(os.path.join(os.path.dirname(aqui), "templates"), os.path.join(self.dir, "templates"))
        return subprocess.run([sys.executable, "tools/iniciar_projeto.py", "--nome", "Agenda",
                               "--pedido", "agenda de contatos", *extra],
                              cwd=self.dir, capture_output=True, encoding="utf-8")

    def test_iniciar_projeto_cria_arquivos_que_passam_no_checador(self):
        r = self._iniciar()
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn("OK:", r.stdout)
        with open(os.path.join(self.dir, "STATE.md"), encoding="utf-8") as f:
            state = f.read()
        self.assertIn("agenda de contatos", state)
        self.assertNotIn("<", state)

    def test_iniciar_projeto_multiagente_abre_a_execucao_e_passa(self):
        r = self._iniciar("--modo", "MULTIAGENTE")
        self.assertNotIn("ERRO", r.stdout + r.stderr)
        self.assertIn("OK:", r.stdout)
        with open(os.path.join(self.dir, "IMPROVEMENT_LEDGER.md"), encoding="utf-8") as f:
            ledger = f.read()
        self.assertRegex(ledger, r"\*\*Execução ativa:\*\* RUN-\d{8}-agenda\n")
        self.assertRegex(ledger, r"\n## RUN-\d{8}-agenda\n")
        self.assertNotIn("RUN-AAAAMMDD-slug", ledger)

    def test_iniciar_projeto_nao_sobrescreve(self):
        with open(os.path.join(self.dir, "PLAN.md"), "w", encoding="utf-8") as f:
            f.write("meu plano")
        r = self._iniciar()
        self.assertIn("já existe, não mexi: PLAN.md", r.stdout)
        with open(os.path.join(self.dir, "PLAN.md"), encoding="utf-8") as f:
            self.assertEqual(f.read(), "meu plano")

    def _skills(self, *extra):
        aqui = os.path.dirname(SCRIPT)
        if not os.path.isdir(os.path.join(self.dir, "tools")):
            os.makedirs(os.path.join(self.dir, "tools"))
            shutil.copy2(os.path.join(aqui, "instalar_skills.py"), os.path.join(self.dir, "tools"))
            os.makedirs(os.path.join(self.dir, ".claude", "skills", "1-X", "skills", "fazer-x"))
            with open(os.path.join(self.dir, ".claude", "skills", "1-X", "skills", "fazer-x", "SKILL.md"), "w") as f:
                f.write("---\nname: fazer-x\n---\nv1\n")
        return subprocess.run([sys.executable, "tools/instalar_skills.py", *extra],
                              cwd=self.dir, capture_output=True, encoding="utf-8")

    def test_instalar_skills_copia_para_as_pastas_padrao(self):
        r = self._skills()
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        for base in (".agents", ".claude"):
            self.assertTrue(os.path.isfile(os.path.join(self.dir, base, "skills", "fazer-x", "SKILL.md")))

    def test_instalar_skills_nao_sobrescreve_pasta_alheia(self):
        self._skills()
        alheia = os.path.join(self.dir, ".cursor", "skills", "fazer-x")
        os.makedirs(alheia)
        with open(os.path.join(alheia, "SKILL.md"), "w") as f:
            f.write("minha")
        r = self._skills("--para", "cursor")
        self.assertIn("não é cópia do kit", r.stdout)
        with open(os.path.join(alheia, "SKILL.md")) as f:
            self.assertEqual(f.read(), "minha")

    def test_instalar_skills_conferir_acusa_copia_velha(self):
        self._skills()
        self.assertEqual(self._skills("--conferir").returncode, 0)
        with open(os.path.join(self.dir, ".claude", "skills", "1-X", "skills", "fazer-x", "SKILL.md"), "a") as f:
            f.write("v2\n")
        r = self._skills("--conferir")
        self.assertEqual(r.returncode, 1, r.stdout)
        self.assertIn("diferente da fonte", r.stdout)

    def test_metrica_conta_reaberturas_do_ledger(self):
        bloco = finding("VERIFIED").replace(
            "| — → VERIFIED | coordenadora | teste |",
            "| — → REVIEW_PENDING | coordenadora | teste |\n| {0} | REVIEW_PENDING → REOPENED | revisor | FAIL |\n"
            "| {0} | REOPENED → VERIFIED | revisor | PASS |".format(HOJE))
        self.rodar(blocos=bloco)
        r = subprocess.run([sys.executable, SCRIPT, self.dir, "--metrica"], capture_output=True, encoding="utf-8")
        self.assertIn("1 finding(s), 1 VERIFIED, 1 reabertura(s) antes do PASS", r.stdout)

    def _papeis(self, status, autor, executor, revisor="—"):
        return finding(status).replace("- **Executor:** E1 · S01",
                                       f"- **Autor:** {autor}\n- **Executor:** {executor}\n- **Revisor:** {revisor}")

    A, B = "general-purpose a1b2c3d4e5f60718 (S01)", "F2 (a99999999e5f60718)"

    def test_quem_achou_nao_corrige(self):
        cod, saida = self.rodar(blocos=self._papeis("REVIEW_PENDING", "F1 (a1b2c3d4e5f60718)", self.A))
        self.assertIn("ERRO [IMPROVEMENT_LEDGER.md] IMP-001: Autor e Executor são a mesma instância", saida)
        self.assertEqual(cod, 1, saida)

    def test_quem_achou_e_corrigiu_no_passado_so_avisa(self):
        saida = self.rodar(blocos=self._papeis("VERIFIED", self.A, self.A, self.B))[1]
        self.assertIn("AVISO [IMPROVEMENT_LEDGER.md] IMP-001: Autor e Executor são a mesma instância", saida)

    def test_quem_corrigiu_nao_revisa(self):
        self.acusa("IMP-001: Executor e Revisor são a mesma instância",
                   blocos=self._papeis("VERIFIED", self.B, "opencode · ses_xyz · S01", "opencode · ses_xyz · S02"))

    def test_instancias_diferentes_do_mesmo_modelo_passam(self):
        cod, saida = self.rodar(blocos=self._papeis("VERIFIED", "claude-opus-5-6 · a1 · S01", "claude-opus-5-6 · a2 · S01", self.B))
        self.assertEqual(cod, 0, saida)
        self.assertNotIn("mesma instância", saida)

    def test_metrica_nao_conta_o_cabecalho_como_atribuicao(self):
        self.rodar(blocos=finding("VERIFIED"))
        caminho = os.path.join(self.dir, "IMPROVEMENT_LEDGER.md")
        with open(caminho, encoding="utf-8") as f:
            texto = f.read().replace("**Execução ativa:** —", "**Execução ativa:** RUN-20260101-teste")
        tabela = ("### Atribuições\n\n| Frente | Escopo | Tipo | ID | Sessão | Isolamento | Estado | Data |\n"
                  "|---|---|---|---|---|---|---|---|\n| F1 | x | t | a1 | S01 | — | ENTREGUE | hoje |\n\n")
        self.assertIn("### Findings", texto)
        with open(caminho, "w", encoding="utf-8") as f:
            f.write(texto.replace("### Findings", tabela + "### Findings", 1))
        r = subprocess.run([sys.executable, SCRIPT, self.dir, "--metrica"], capture_output=True, encoding="utf-8")
        self.assertIn("; 1 atribuição(ões)", r.stdout)

    def _escrever(self, caminho, texto):
        p = os.path.join(self.dir, caminho)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "w", encoding="utf-8") as f:
            f.write(texto)

    REGRA = "Antes de apagar qualquer arquivo do projeto, confirme com o usuário e registre a decisão no plano.\n"

    def test_regra_duplicada_no_nucleo_avisa_sem_reprovar(self):
        self._escrever("AGENTS.md", self.REGRA)
        self._escrever("EVOLUIR_KIT.md", "# Título\n\n" + self.REGRA.replace("qualquer", "algum"))
        cod, saida = self.rodar()
        self.assertEqual(cod, 0, saida)
        self.assertIn("AVISO [EVOLUIR_KIT.md:3] regra parecida com AGENTS.md:1", saida)

    def test_regra_duplicada_entre_skill_e_referencia_avisa(self):
        self._escrever(".claude/skills/1-X/skills/x/SKILL.md", self.REGRA)
        self._escrever(".claude/skills/1-X/skills/x/references/a.md", self.REGRA)
        self.assertIn("regra parecida", self.rodar()[1])

    def test_regra_repetida_onde_o_leitor_e_outro_passa(self):
        self._escrever("AGENTS.md", self.REGRA)
        self._escrever(".claude/skills/1-X/skills/x/SKILL.md", self.REGRA)  # skill é lida sozinha
        self._escrever(".claude/skills/x/SKILL.md", self.REGRA)
        self._escrever(".claude/skills/x/.copia-do-kit", "")
        self._escrever("templates/delegation-prompts.md", self.REGRA)
        self.assertNotIn("regra parecida", self.rodar()[1])

    def test_metadados_da_skill_nao_sao_regra_duplicada(self):
        self._escrever(".claude/skills/1-X/skills/x/SKILL.md", "---\ndescription: " + self.REGRA + "---\n" + self.REGRA)
        self.assertNotIn("regra parecida", self.rodar()[1])

    def test_codigo_parecido_nao_e_regra_duplicada(self):
        self._escrever("AGENTS.md", "```\n" + self.REGRA + "```\n- `" + self.REGRA.strip() + "`\n" + self.REGRA)
        self.assertNotIn("regra parecida", self.rodar()[1])

    def test_agents_acima_do_orcamento(self):
        with open(os.path.join(self.dir, "AGENTS.md"), "w", encoding="utf-8") as f:
            f.write("x" * 24001)
        self.acusa("o orçamento é 24000")

    def test_agents_dentro_do_orcamento_passa(self):
        with open(os.path.join(self.dir, "AGENTS.md"), "w", encoding="utf-8") as f:
            f.write("x" * 24000)
        cod, saida = self.rodar()
        self.assertEqual(cod, 0, saida)


if __name__ == "__main__":
    unittest.main()
