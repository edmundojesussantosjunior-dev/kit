# Operação do Estoque

Para quem cuida da máquina onde o sistema roda, mesmo sem ter feito o sistema. Todos os comandos são do PowerShell, na pasta do projeto. O banco é o arquivo `estoque.db`, salvo se `BANCO` apontar para outro (`LEIA.md`, "Ajustes"). Instalar e criar o primeiro admin, e trocar a senha de quem esqueceu, estão no `LEIA.md` ("Abrir pela primeira vez" e "Senha esquecida").

**Dono da operação:** a definir. É essa pessoa que faz as cópias, atualiza e é chamada quando o sistema cai.

## Iniciar e parar

```powershell
npm.cmd run iniciar
```

A janela precisa ficar aberta. Para parar, Ctrl+C nela. Depois de uma queda de energia, alguém precisa iniciar de novo: nada faz isso sozinho.

## Está funcionando?

```powershell
Invoke-RestMethod http://127.0.0.1:3210/api/saude
```

`ok: True` quer dizer que o sistema respondeu **e** leu o banco. Erro ou demora: vá para "Quando cair".

## Cópia de segurança

Todo dia de uso, com o sistema aberto ou não:

```powershell
npm.cmd run copia -- "estoque-$(Get-Date -Format yyyy-MM-dd-HHmm).db"
```

Confira a cópia que acabou de fazer:

```powershell
npm.cmd run conferir -- (Get-ChildItem estoque-*.db | Sort-Object LastWriteTime | Select-Object -Last 1).Name
```

Tem de dizer que está íntegra, e o último movimento tem de ser o de hoje. Depois leve a cópia para **outro disco**: a que fica na mesma máquina some junto com ela. O que entrou depois da última cópia se perde numa pane; se um dia inteiro é demais, copie mais vezes.

## Restaurar uma cópia

1. Confira a cópia com `npm.cmd run conferir -- <arquivo>`. Se não estiver íntegra, use a anterior.
2. Pare o sistema (Ctrl+C).
3. Crie uma pasta `guardado` e mova para ela `estoque.db` e, se existirem, `estoque.db-wal` e `estoque.db-shm`. Não apague: podem ter o que entrou depois da cópia.
4. **Copie** a cópia de segurança para a pasta do projeto com o nome `estoque.db`.
5. Inicie, confira `/api/saude`, entre e veja se o último movimento é o esperado.
6. Avise as pessoas de que o registrado depois da cópia precisa ser refeito.

## Atualizar a versão

Antes, num horário sem ninguém usando:

1. Anote a versão que está no ar e **guarde a pasta dela inteira**: é por ela que se volta.
2. Faça uma cópia de segurança e confira.
3. **Ensaie:** na pasta da versão nova, `npm.cmd ci`; com uma cópia do banco, `$env:BANCO = "ensaio.db"; $env:PORTA = "3999"`, inicie, entre e percorra o fluxo principal. Feche a janela, para os ajustes não ficarem valendo.

Depois:

4. Pare a versão antiga (Ctrl+C) e faça **mais uma** cópia: é a que serve para voltar.
5. Copie essa cópia para a pasta nova com o nome `estoque.db` e inicie. O banco é atualizado sozinho ao abrir.
6. Confira **nela**: `/api/saude`, entrar, ver um produto e o histórico dele, recarregar. Não registre movimento de teste aqui: ele não pode ser apagado. Entrada e saída se testam no ensaio (passo 3).

## Voltar a versão

Volte, sem investigar antes, se ninguém consegue entrar, se um saldo aparece errado ou se a tela principal não abre.

A versão antiga **recusa** um banco já atualizado pela nova. Por isso a volta é sempre: parar a nova, abrir a pasta da antiga (que ainda tem o banco de antes da atualização) e iniciar. **O que foi registrado na versão nova não volta junto:** guarde o banco dela e refaça à mão a partir do histórico.

## Quando cair

1. Está gravando errado? Pare o sistema já.
2. Guarde antes de reiniciar: a hora, o texto da janela (é o log; fechou, perdeu) e o espaço livre em disco.
3. Reinicie. A mensagem diz a causa quando ele não sobe:

| A mensagem diz que | O que fazer |
|---|---|
| a porta "já está em uso ou é reservada" | O sistema já está aberto em outra janela, ou outro programa usa a porta: `PORTA` no `LEIA.md` |
| o banco "está danificado" | Restaurar a última cópia íntegra |
| o banco está numa versão "mais nova que a deste programa" | Pasta errada: abra a versão nova |
| "outro programa está usando o banco" | Feche o programa que abriu o arquivo |

4. Diga a quem usa o que parou e o que fazer enquanto isso: anotar as saídas em papel e lançar depois.
5. Voltou? Confira o último movimento e pergunte se falta algo do período.
6. Só então procure a causa, numa **cópia** do banco.

Na tela, erro inesperado diz só "Algo deu errado aqui". Pergunte a hora e o que a pessoa fazia, e procure no texto da janela a linha dessa hora: ela tem a página pedida e a causa. A hora da janela é UTC (termina em `Z`): 3 horas à frente da de Brasília.

## Rotina

| Quando | O quê |
|---|---|
| Todo dia de uso | Cópia, conferência e outro disco |
| Todo mês | Restaurar uma cópia de verdade, em outra pasta e outra porta; inativar em **Usuários** quem saiu |
| Ao atualizar o Node | Repetir o ensaio de "Atualizar a versão" |

Ninguém é avisado sozinho quando o sistema para ou a cópia deixa de ser feita: depende da rotina acima.
