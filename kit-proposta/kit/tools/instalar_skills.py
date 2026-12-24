"""Copia as skills do kit para as pastas que cada ferramenta procura.

As skills ficam em `.claude/skills/<N-Nome>/skills/<nome>/` (formato de plugin do Claude Code),
que as ferramentas não descobrem sozinhas. Este script copia cada uma para `<destino>/<nome>/`:

    python tools/instalar_skills.py                 # .agents/skills e .claude/skills (padrão)
    python tools/instalar_skills.py --para cursor   # uma ferramenta
    python tools/instalar_skills.py --conferir      # só diz se alguma cópia ficou velha

Destinos (conferidos nas documentações em 2026-12):
  agents   .agents/skills    Codex, Gemini CLI, opencode e Cursor
  claude   .claude/skills    Claude Code
  gemini   .gemini/skills    Gemini CLI
  cursor   .cursor/skills    Cursor
  opencode .opencode/skills  opencode

A fonte é sempre `.claude/skills/`: edite lá e rode de novo. Cada cópia leva o arquivo
`.copia-do-kit`; pasta sem ele não é do kit e nunca é sobrescrita (salvo com --forcar).
"""
import argparse
import filecmp
import os
import shutil
import sys

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
FONTE = os.path.join(RAIZ, ".claude", "skills")
DESTINOS = {"agents": ".agents/skills", "claude": ".claude/skills", "gemini": ".gemini/skills",
            "cursor": ".cursor/skills", "opencode": ".opencode/skills"}
MARCA = ".copia-do-kit"


def skills():
    """{nome: pasta de origem} das skills no formato de plugin."""
    achadas = {}
    for grupo in sorted(os.listdir(FONTE)) if os.path.isdir(FONTE) else []:
        interna = os.path.join(FONTE, grupo, "skills")
        if not os.path.isdir(interna):
            continue
        for nome in sorted(os.listdir(interna)):
            if os.path.isfile(os.path.join(interna, nome, "SKILL.md")):
                achadas[nome] = os.path.join(interna, nome)
    return achadas


def diferentes(a, b):
    c = filecmp.dircmp(a, b, ignore=[MARCA, "__pycache__"])
    if c.left_only or c.right_only or c.diff_files or c.funny_files:
        return True
    return any(diferentes(os.path.join(a, d), os.path.join(b, d)) for d in c.common_dirs)


def main():
    ap = argparse.ArgumentParser(description="Copia as skills do kit para as pastas de cada ferramenta.")
    ap.add_argument("--para", action="append", choices=sorted(DESTINOS) + ["todos"],
                    help="destino (repita para vários; padrão: agents e claude)")
    ap.add_argument("--conferir", action="store_true", help="não copia; só acusa cópia velha (sai 1)")
    ap.add_argument("--forcar", action="store_true", help="sobrescreve pasta que não é cópia do kit")
    a = ap.parse_args()
    alvos = a.para or ["agents", "claude"]
    if "todos" in alvos:
        alvos = sorted(DESTINOS)
    origem = skills()
    if not origem:
        print(f"ERRO: nenhuma skill em {FONTE}")
        return 1
    velhas, recusadas = [], []
    for alvo in dict.fromkeys(alvos):
        base = os.path.join(RAIZ, DESTINOS[alvo])
        for nome, src in origem.items():
            dst = os.path.join(base, nome)
            rel = os.path.relpath(dst, RAIZ)
            existe = os.path.isdir(dst)
            if a.conferir:
                if existe and os.path.isfile(os.path.join(dst, MARCA)) and diferentes(src, dst):
                    velhas.append(rel)
                continue
            if existe and not os.path.isfile(os.path.join(dst, MARCA)) and not a.forcar:
                recusadas.append(rel)
                continue
            if existe:
                shutil.rmtree(dst)
            shutil.copytree(src, dst, ignore=shutil.ignore_patterns("__pycache__"))
            with open(os.path.join(dst, MARCA), "w", encoding="utf-8") as f:
                f.write("Cópia gerada por tools/instalar_skills.py. Edite a fonte em .claude/skills/ e rode de novo.\n")
            print(f"copiada: {rel}")
    for r in recusadas:
        print(f"AVISO: {r} já existe e não é cópia do kit; não mexi (use --forcar).")
    if a.conferir:
        for v in velhas:
            print(f"ERRO: {v} está diferente da fonte. Rode python tools/instalar_skills.py")
        print("OK: cópias em dia." if not velhas else f"{len(velhas)} cópia(s) velha(s).")
        return 1 if velhas else 0
    return 0


if __name__ == "__main__":
    sys.exit(main())
