# Oficina do kit (versão 2.0)

Esta pasta é onde o kit é **evoluído**. O pacote que se copia para os projetos fica em `kit/`. Aqui ficam só os arquivos de controle do trabalho no próprio kit (`STATE.md`, `PLAN.md`, `CONSTRAINTS.md`) e o `exemplo/`.

Siga integralmente `kit/AGENTS.md`, com estas traduções:

- `tools/`, `templates/`, `.claude/skills/` e `MULTIAGENT_IMPROVEMENT_PROTOCOL.md` ficam sob `kit/`.
- `STATE.md`, `PLAN.md`, `CONSTRAINTS.md` e o Ledger ficam aqui, na raiz da oficina. Nunca dentro de `kit/`.
- Comandos, rodados daqui:
  - `python kit/tools/checar_estado.py --resumo` e `python kit/tools/checar_estado.py`
  - `python kit/tools/checar_mudancas.py` (acha o `CONSTRAINTS.md` desta pasta sozinho)
  - `python kit/tools/teste_checar_estado.py` e `python kit/tools/teste_checar_mudancas.py`
- Na evolução do fim de sessão, o kit deste projeto **é** a pasta `kit/` e não há kit de origem para onde levar: a versão 1.0, na raiz do repositório, está congelada (decisão D8 do `PLAN.md`).
- `exemplo/` mostra um uso ponta a ponta e não é copiado para os projetos.
