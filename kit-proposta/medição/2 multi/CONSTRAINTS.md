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

<!-- Uma linha por limite que o usuário escolheu. Só entra o que tem comando que roda hoje: número sem comando é desejo.
     Escreva o limite como ">= N" ou "<= N", sem separador de milhar, para o checador saber o que é afrouxar.
     Ferramenta que precisa ser instalada: pergunte ao usuário antes.
| L1 | Cobertura das linhas alteradas | >= 80% | npm run test:cobertura | fim da etapa |
| L2 | Erros de tipo | <= 0 | npx tsc --noEmit | cada mudança |
| L3 | Carregamento da página (LCP) | <= 2500 ms | npm run desempenho | entrega |
-->

| ID | Regra | Limite | Comando | Quando roda |
|---|---|---|---|---|
| L1 | Erros de tipo | <= 0 | npm run tipos | cada mudança |
| L2 | Testes que falham | <= 0 | npm test | cada mudança |

## Medido hoje (não pode piorar)

<!-- Para quando não há número em mente: meça, anote o valor de hoje e não deixe piorar. Melhorou? Atualize o valor.
| M1 | Cobertura do projeto | >= 62,4% | npm run test:cobertura |
| M2 | Tamanho do pacote | <= 184 kB | npm run build |
-->

| ID | Medida | Limite | Comando |
|---|---|---|---|

## Exceções

<!-- Só com autorização do usuário. O checador aceita a exceção completa e a mostra como AVISO; incompleta, vencida ou ampla
     demais, ele recusa. "Regra" é o nome entre colchetes na saída do checador. Validade: AAAA-MM-DD, em geral até 90 dias.
| E1 | verificador-silenciado | src/legado/* | biblioteca sem tipos | usuário, S04: "pode deixar" | 2030-01-31 |
-->

| ID | Regra | Caminho | Motivo | Autorizado por | Validade |
|---|---|---|---|---|---|
