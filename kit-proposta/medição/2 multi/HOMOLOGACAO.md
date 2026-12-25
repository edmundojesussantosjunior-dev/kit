# Roteiro para experimentar o Estoque

Uns 10 minutos. Quem aceita é quem usa: escreva "sim", "não" ou o que estranhou na última coluna.

**Antes:** peça a quem cuida do sistema para abri-lo com dados de teste e lhe dizer o usuário e a senha de um admin. Use a planilha de exemplo `exemplo-de-importacao.csv`, que tem 8 produtos inventados e 3 linhas erradas de propósito.

| # | Situação | Faça | Deve acontecer | Deu certo? |
|---|---|---|---|---|
| 0 | Ver como está o estoque | Entre e olhe o **Início** | Quatro números com cor, o gráfico de saídas por dia e o que acaba primeiro. Os movimentos são dos 30 dias até ontem | |
| 1 | Conferir antes de gravar | **Importar produtos**, escolha a planilha de exemplo, **Conferir** | Mostra quantas linhas foram lidas, quantas entram e quais foram recusadas, com o motivo. Nada foi gravado ainda | |
| 2 | Corrigir o que veio errado | **Baixar recusadas** e abra o arquivo no Excel | Só as linhas erradas, com os acentos certos e uma coluna dizendo o motivo | |
| 3 | Importar | **Importar 8 produtos** | A conta fecha: lidas = gravadas + as que já existiam + recusadas. Os produtos aparecem em **Produtos** com o saldo da planilha | |
| 4 | Importar de novo por engano | Repita com a mesma planilha | Avisa que os 8 já existem; nenhum saldo muda | |
| 5 | O que comprar primeiro | Registre uma saída de um dos produtos e abra **Reposição** | O texto diz o período. A saída de hoje ainda não conta: a previsão usa dias completos | |
| 6 | Levar para o Excel | Em **Reposição**, **Exportar** | A planilha abre com acentos certos e números que somam | |
| 7 | Desistir da importação | Em **Importar produtos**, no ícone de desfazer da linha, **Desfazer** | Os produtos que ninguém mexeu saem da lista. O que teve a saída fica, e a tela diz qual foi | |
| 8 | Endereço errado | Escreva `#/nada` no fim do endereço | "Página não encontrada", com o 404 grande ao fundo e botão para voltar ao início | |
| 10 | Ordenar produtos | Em **Produtos**, clique no título **Saldo**, depois de novo; no celular, use **Ordenar por** | Primeiro os de menor estoque, depois os de maior; o mesmo vale para **SKU** e **Nome** | |
| 9 | Quem não é admin | Entre com uma pessoa operadora | Não vê **Importar produtos**, mas vê **Reposição** | |

**Combinado e fácil de estranhar:** planilha não altera produto que já existe; saldo em branco é recusado, para ninguém virar zero sem querer; produto cadastrado ontem ou hoje aparece como "Produto novo".

**Situação:** homologação pendente.
