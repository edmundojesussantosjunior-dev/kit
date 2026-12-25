#!/usr/bin/env python3
"""Instala o hook de pre-commit do git que roda os checadores do kit antes de cada commit.

Uso (na raiz do projeto, onde ficam STATE.md e PLAN.md):
    python tools/instalar_hook.py            # instala; recusa se já houver outro hook
    python tools/instalar_hook.py --forcar   # substitui um hook que não é do kit

Com o hook, um commit com ERRO em checar_estado.py ou checar_mudancas.py não sai, qualquer que
seja o agente. Pular o hook (git commit --no-verify) é decisão do usuário, nunca do agente.
Só usa a biblioteca padrão (Python 3.8+) e o git.
"""
import os
import subprocess
import sys

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

MARCA = "# hook do kit: checadores antes do commit"


def git(*args):
    r = subprocess.run(["git", *args], capture_output=True, encoding="utf-8")
    if r.returncode != 0:
        print(f"NÃO PÔDE INSTALAR: git {' '.join(args)} falhou: {r.stderr.strip()}")
        sys.exit(2)
    return r.stdout.strip()


def main():
    projeto = os.path.abspath(".")
    ferramentas = os.path.dirname(os.path.abspath(__file__))
    topo = os.path.abspath(git("rev-parse", "--show-toplevel"))
    hooks = git("rev-parse", "--git-path", "hooks")
    hooks = hooks if os.path.isabs(hooks) else os.path.join(os.path.abspath("."), hooks)
    alvo = os.path.join(hooks, "pre-commit")
    if os.path.exists(alvo):
        with open(alvo, encoding="utf-8", errors="replace") as f:
            do_kit = MARCA in f.read()
        if not do_kit and "--forcar" not in sys.argv:
            print(f"Já existe um hook que não é do kit em {alvo}. Não substituí. "
                  "Junte os dois à mão ou rode com --forcar (substitui o atual).")
            sys.exit(1)
    rel_proj = os.path.relpath(projeto, topo).replace(os.sep, "/")
    rel_tools = os.path.relpath(ferramentas, projeto).replace(os.sep, "/")
    py = sys.executable.replace(os.sep, "/")
    script = f"""#!/bin/sh
{MARCA}
# Gerado por instalar_hook.py. Pular com --no-verify é decisão do usuário.
cd "$(git rev-parse --show-toplevel)/{rel_proj}" || exit 1
# Primeiro o Python que instalou o hook; depois o primeiro que de fato roda
# (no Windows, "python3" pode ser um atalho da loja que não executa nada).
PY="{py}"
if ! "$PY" -c "import sys" >/dev/null 2>&1; then
  PY=""
  for c in python3 python py; do
    if "$c" -c "import sys" >/dev/null 2>&1; then PY="$c"; break; fi
  done
fi
if [ -z "$PY" ]; then
  echo "Hook do kit: Python não encontrado; confira o diff à mão (checadores não rodaram)." >&2
  exit 1
fi
if [ -f STATE.md ]; then
  "$PY" "{rel_tools}/checar_estado.py" --pre-commit || {{ echo "Commit barrado: corrija os ERROS de checar_estado.py." >&2; exit 1; }}
else
  echo "Hook do kit: sem STATE.md, checar_estado.py não rodou." >&2
fi
if git rev-parse -q --verify HEAD >/dev/null; then
  "$PY" "{rel_tools}/checar_mudancas.py" || {{ echo "Commit barrado: corrija os ERROS de checar_mudancas.py." >&2; exit 1; }}
fi
"""
    os.makedirs(hooks, exist_ok=True)
    with open(alvo, "w", encoding="utf-8", newline="\n") as f:
        f.write(script)
    os.chmod(alvo, 0o755)
    print(f"OK: hook instalado em {alvo}. Cada commit agora roda checar_estado.py e checar_mudancas.py.")


if __name__ == "__main__":
    main()
