# CONSTRAINTS — a régua de qualidade do projeto

- **Revisado em:** 2026-12-24

> Vale para **toda** mudança. Afrouxar exige autorização do usuário, registrada em "Exceções".

## Piso (sempre vale, sem instalar nada)

| ID | Regra | Quem confere |
|---|---|---|
| P1 | Nenhum teste pulado, apagado ou com menos asserções | checador |
| P2 | Nenhum comentário novo que silencie verificador | checador |
| P3 | Nenhum trecho inacabado | checador |
| P4 | Nenhuma regra ou limite deste arquivo afrouxado | checador |
| P5 | Nenhum segredo no código | checador, nos formatos conhecidos; revisor, no resto |

## Limites com número

| ID | Regra | Limite | Comando | Quando roda |
|---|---|---|---|---|
| L1 | Testes falhando | <= 0 | python teste_cpf.py | cada mudança |

## Medido hoje (não pode piorar)

| ID | Medida | Limite | Comando |
|---|---|---|---|

## Exceções

| ID | Regra afrouxada | Motivo | Autorizado por | Data |
|---|---|---|---|---|
