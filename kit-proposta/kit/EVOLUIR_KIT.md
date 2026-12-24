# Evoluir o kit (lido só no fechamento da sessão)

Este arquivo é o passo 4 do "Fim da sessão" do `AGENTS.md`. Numa pausa, pule-o. Usar o kit está no `AGENTS.md`; aqui está como melhorá-lo com o que a sessão ensinou. Só entra o que vale para qualquer projeto; o que é deste projeto fica no `PLAN.md`.

- Comece pela métrica: `python tools/checar_estado.py --metrica` dá a linha da sessão (vai para o Diário) e o `--resumo`, o acumulado: quantas checagens houve, quantas deram erro e quantos commits o hook barrou. O primeiro erro de cada checagem fica em `.checkpoint/historico.csv`; erro que se repete é a melhor pista do que o kit precisa mudar.
- Escolha os aprendizados que mudariam a próxima sessão, com evidência do que aconteceu. Se não houver, diga isso e siga.
- Escreva-os **primeiro no kit deste projeto** (`AGENTS.md`, `MULTIAGENT_IMPROVEMENT_PROTOCOL.md`, `templates/`, as skills em `.claude/skills/` e o checador em `tools/`): edições pontuais, sem citar projeto, dado pessoal, caminho absoluto nem nome ou preferência de modelo: descreva o que a função exige, não quem a ocupa. Melhore uma regra existente antes de criar outra. Os arquivos do kit têm orçamento de tamanho, conferido por `checar_estado.py`: acima do teto, junte ou tire regras; subir o teto é decisão do usuário.
- Depois leve-os **ao kit de origem**, a pasta de onde este kit foi copiado (registrada em `PLAN.md` §3; se não estiver, pergunte uma vez e registre). Compare os arquivos antes: se a origem tiver mudanças que este projeto não tem, junte as duas, nunca sobrescreva.
- As skills recebem também a **forma de raciocinar** que funcionou (desconfiar do relatório, olhar a evidência, separar erro do teste de erro da entrega), não só regras. O checador recebe toda regra nova que dá para conferir no arquivo (um estado novo numa tabela, um campo obrigatório); teste-o neste projeto antes de levá-lo à origem.
- **`depurar-falha` e `proteger-sistema` são conferidas em todo encerramento.** Pergunte: que causa foi provada ou que brecha apareceu nesta sessão, e a skill teria levado até ela mais rápido? Se não teria, melhore a skill:
  - defeito: o sintoma, onde estava a causa e o passo que a revelou. Segurança: a entrada, o abuso que passou e o controle que fecha;
  - o aprendizado entra em "O que a prática mostrou", no fim da skill, em uma linha que sirva a qualquer projeto. Se já houver uma linha parecida, melhore-a. A seção tem no máximo **10 linhas**; para entrar outra, junte duas ou tire a menos útil;
  - nunca descreva uma brecha ainda aberta nem cite o projeto;
  - se um padrão de texto no código revela o problema, ele vai para `tools/checar_mudancas.py`, com um teste em `tools/teste_checar_mudancas.py`. O que a máquina confere não depende de o agente lembrar.
- **`padrao-design-sistemas` é conferida em todo encerramento que tocou tela.** Pergunte: que tela ou componente novo surgiu, que decisão de design a skill não cobria, que regra falhou na prática (ilegível, quebrou no escuro ou no celular)? Faça a rodada da §16 dela: regra concreta (classe + medida, claro e escuro) na seção certa, status no catálogo §15, tela de validação atualizada e, se servir para qualquer sistema, uma linha em "O que a prática mostrou" (máximo 10).
- **Skill mudou?** Se o projeto usa cópias (`.agents/skills`, `.cursor/skills` etc.), rode `python tools/instalar_skills.py` e confira com `--conferir`: cópia velha ensina a regra antiga.
- Registre o resultado no Diário de `PLAN.md`, em uma linha por skill: o que entrou, ou "nada novo" e por quê.
- Diga ao usuário o que mudou no kit.
- Se mudar um checador, comece por um caso ruim que hoje passa e um caso bom que precisa continuar passando, em `tools/teste_checar_mudancas.py` ou `tools/teste_checar_estado.py`, e rode os dois.
