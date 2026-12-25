---
name: "tratar-dados"
description: "Importa, migra, limpa, exporta e resume dados sem perder nem inventar nada, e prova que os totais batem com a origem. Use ao carregar CSV, planilha ou base antiga, migrar dados entre sistemas, corrigir ou juntar cadastros, montar indicador, relatório ou painel, e quando um número não bate."
---

# /tratar-dados — Mover e resumir dados com prova

A regra central: **toda linha que entrou tem um destino conhecido, e todo número tem uma definição.** Erro de dado raramente aparece como erro: o programa termina bem e o total sai errado.

## Quando usar

- Importar, exportar ou migrar dados
- Limpar, corrigir, juntar ou tirar repetidos
- Montar indicador, relatório ou painel (Passo 6)

**Não usar quando:**
- É cadastro digitado na tela, um por vez → bastam o protocolo de backend e `/testar-sistema`
- Só mudou o esquema do banco → `protocolos/banco.md` (BD1 e BD2) e o Passo 5 daqui

## Passo 1 — Conhecer a origem

**O original não se altera:** trabalhe numa cópia. Se a origem precisa ser marcada (registro já importado, por exemplo), isso é regra pedida pelo usuário, com cópia de segurança antes.

Meça em código, sem abrir e salvar numa planilha, que muda os dados sozinha:

- quantas linhas e colunas; codificação (UTF-8, Latin-1, UTF-16), separador, cabeçalho, quebra de linha dentro de campo;
- por coluna: vazios, valores distintos, menor e maior, formatos que aparecem;
- o que identifica cada registro e quantos se repetem;
- os totais que vão servir de prova no Passo 5.

**Dado pessoal** não vai para o git, para a conversa, para o log nem para serviço externo. Para mostrar um problema, cite a linha e a coluna, não o valor. O resto segue `/proteger-sistema`.

## Passo 2 — Combinar o mapa

Antes do código, uma linha por campo, em `PLAN.md` §3 ou no protocolo de banco:

| Origem | Destino | Transformação | Se vier vazio ou inválido |
| --- | --- | --- | --- |
| `NASC` | `nascimento` | `dd/mm/aaaa` → data | recusa a linha |
| `FONE` | `telefone` | só dígitos | grava vazio e avisa |

Decida com o usuário, porque é regra dele: o que recusa a linha e o que só avisa; qual registro vale quando há dois; o que acontece com quem já existe no destino (pular, completar ou substituir).

**Nada é corrigido em silêncio.** Correção automática só com regra combinada, e contada no relatório. Valor duvidoso vai para uma lista que a pessoa resolve.

## Passo 3 — Transformar sem estragar

| Dado | Cuidado |
| --- | --- |
| Código, CPF, CEP, telefone | É texto: como número, perde o zero da frente |
| Número | "1.000" é mil em português e um em inglês. Descubra o formato da coluna; não adivinhe por linha |
| Data | `03/04` pode ser março ou abril. Procure um dia acima de 12 na coluna para provar a ordem |
| Dinheiro | Centavos inteiros; arredonde uma vez só, no fim, com regra dita |
| Texto | Mesma palavra com outro acento, espaço ou maiúscula parece outra. Compare normalizado e guarde o original |
| Vazio | Vazio, zero e "não informado" são coisas diferentes |

Arquivo grande se lê por partes, sem carregar tudo na memória.

## Passo 4 — Rodar em três tempos

1. **Ensaio:** processa tudo e **não grava**. Mostra quantas entrariam, quantas seriam recusadas e por quê.
2. **Amostra:** numa cópia do destino, grava um pedaço que inclua os casos estranhos e confere na tela.
3. **Carga:** com cópia de segurança conferida e o sim do usuário para mexer na base real.

A carga precisa aguentar o que vai acontecer:

- **Rodar duas vezes dá o mesmo resultado.** A chave do registro impede a repetição.
- **Parar no meio tem saída:** ou volta tudo, ou continua de onde parou, e o relatório diz onde. Se o pedido à API tem limite de tamanho, a carga vai em blocos: cada bloco grava inteiro ou nada, tem chave própria e pode ser reenviado.
- **Dá para desfazer:** saiba quais registros vieram desta carga e o que valia antes dela. Onde o histórico não se apaga (regra BD5), desfazer é lançar o contrário e arquivar; o que alguém mexeu depois fica como está, e a tela diz qual foi. Prove também carregar, desfazer, carregar e desfazer de novo.
- **Linha recusada não some:** vai para um arquivo com o número da linha e o motivo, que a pessoa corrige e reenvia. Esse arquivo também tem dado pessoal.

## Passo 5 — Provar que bate

- **Linhas:** lidas = gravadas + recusadas + puladas. Diferença de uma linha é defeito, não arredondamento.
- **Totais:** a soma de cada valor importante, na origem e no destino, calculada por caminhos separados. Some também as recusadas.
- **Chaves:** a quantidade de registros distintos dos dois lados.
- **Amostra:** compare campo a campo a primeira linha, a última, algumas do meio e as que têm acento, aspas, zero na frente e campo vazio.
- **De novo:** rode a carga outra vez na cópia; nada muda.

Teste com um arquivo ruim de propósito: vazio, só cabeçalho, coluna faltando, codificação errada, cortado no meio. Recusar com mensagem clara é passar.

**Exportar** tem a mesma prova: importe de volta o que saiu e compare. Para abrir em planilha em português, use `;` e UTF-8 com BOM; o cuidado com fórmula está em `/proteger-sistema`.

## Passo 6 — Indicadores e relatórios

Cada número tem uma ficha antes da consulta:

| Campo | Exemplo |
| --- | --- |
| Pergunta que responde | Estamos vendendo mais que no ano passado? |
| Conta | soma do valor dos pedidos pagos, sem frete |
| O que entra e o que não entra | exclui cancelados e pedidos de teste |
| Data que vale | a do pagamento, no fuso local |
| Comparação | mesmo período do ano anterior, só com dias completos |
| De onde vem e até quando | base de pedidos, atualizada em `<data>` |

Erros que saem com cara de certo:

- **Juntar tabelas multiplica linhas:** pedido com três itens soma o frete três vezes. Confira a contagem antes e depois da junção.
- **Período incompleto parece queda:** o mês atual, até hoje, contra o mês passado inteiro.
- **Média de médias** não é a média; volte aos valores de origem.
- **Divisão por zero e grupo vazio:** mostre "sem dados", não 0%.
- **Filtro que sumiu com alguém:** quem está vazio na coluna filtrada sai da conta sem aviso.

Confira cada número por um segundo caminho e um caso pequeno contado à mão. Ao lado do número, mostre o período e a data da atualização. Para o desenho do painel, siga `padrao-design-sistemas`.

## Registro e entrega

O mapa e as fichas ficam em `PLAN.md` §3; a prova do Passo 5, como evidência no §2; carga pela metade ou lista de recusados aberta, em `STATE.md`. Os scripts passam pela régua de `CONSTRAINTS.md`. Subagente não edita esses arquivos: devolve no relatório, sem dado pessoal.

Entregue: lidas, gravadas, recusadas e puladas; os totais dos dois lados; o que foi corrigido por regra; onde está a lista de recusados; como desfazer; e o que não foi conferido.
