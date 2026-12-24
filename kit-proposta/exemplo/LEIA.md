# Exemplo de uso do kit, do pedido à entrega

Projeto mínimo feito seguindo o kit, para ver como os arquivos ficam num uso real. Não é copiado para os projetos.

## O caminho, passo a passo

1. **Pedido.** "Uma função que recebe um CPF e devolve no formato 000.000.000-00; entrada inválida tem que dar erro claro." Fica literal em `PLAN.md` §1.
2. **Planejar** (`planejar-tarefa`). O pedido vira dois critérios verificáveis (C1, C2) com "como verificar". O que não foi dito vira premissa registrada (D1, D2), e a premissa cara de errar vira pergunta ao usuário. Também nasce a régua (`CONSTRAINTS.md`) com o piso e um limite que tem comando.
3. **Quebrar em micro-tarefas.** Três etapas em `PLAN.md` §4: testes primeiro, depois a função, por fim a verificação final. Cada uma tem arquivos permitidos e uma checagem.
4. **Executar** (`executar-tarefa`). `teste_cpf.py` antes de `cpf.py`; a menor função que passa.
5. **Verificar e entregar** (`verificar-e-entregar`). Rodar `python teste_cpf.py`, marcar C1 e C2 como ATENDIDO com a evidência e preencher `PLAN.md` §6 com o que foi e o que não foi verificado.
6. **Checkpoint.** O `STATE.md` diz onde parou e a próxima ação concreta, e o checador confere a coerência:

```powershell
python kit/tools/checar_estado.py exemplo
```

```powershell
python kit/tools/checar_mudancas.py --raiz exemplo
```

```powershell
python exemplo/teste_cpf.py
```

Rode os três a partir da pasta `kit-proposta`. Num projeto de verdade, os arquivos do kit ficam na raiz do projeto e os comandos são `python tools/...`.

## O que observar

- Os critérios dizem **como** verificar, e a evidência aponta o que foi rodado.
- A premissa não confirmada aparece em três lugares: em `PLAN.md` §3, em "Fora de escopo" e em "Aguardando o usuário".
- A régua só tem limite com comando que roda (`python teste_cpf.py`).
- O risco de dado pessoal virou decisão de código: a mensagem de erro não repete o CPF.
