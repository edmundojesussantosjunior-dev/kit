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
