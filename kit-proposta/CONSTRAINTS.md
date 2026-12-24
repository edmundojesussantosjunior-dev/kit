# CONSTRAINTS — a régua de qualidade do projeto

- **Revisado em:** 2026-12-24

> Vale para **toda** mudança. Os critérios de `PLAN.md` §2 dizem se foi feita a coisa certa; este arquivo diz se ela está boa o bastante.
> Apertar a régua é livre. **Afrouxar exige autorização do usuário**, registrada em "Exceções". Nunca mude este arquivo para uma entrega passar.
> `python tools/checar_mudancas.py` compara este arquivo com o último commit e acusa regra removida ou limite afrouxado.

## Piso (sempre vale, sem instalar nada)

| ID | Regra | Quem confere |
|---|---|---|
| P1 | Nenhum teste pulado, apagado ou com menos asserções | checador |
| P2 | Nenhum comentário novo que silencie verificador (`@ts-ignore`, `eslint-disable`, `# noqa`…) | checador |
| P3 | Nenhum trecho inacabado (`TODO:`, "not implemented", `catch` vazio) | checador |
| P4 | Nenhuma regra ou limite deste arquivo afrouxado | checador |
| P5 | Nenhum segredo no código (senha, token, chave) | checador, nos formatos conhecidos; revisor, no resto |

## Limites com número

| ID | Regra | Limite | Comando | Quando roda |
|---|---|---|---|---|

## Medido hoje (não pode piorar)

| ID | Medida | Limite | Comando |
|---|---|---|---|

## Exceções

| ID | Regra | Caminho | Motivo | Autorizado por | Validade |
|---|---|---|---|---|---|
