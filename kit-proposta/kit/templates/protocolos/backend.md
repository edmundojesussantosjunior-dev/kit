# Protocolo de backend

Vale para `<src/>`. Regra de negócio mora em `<src/regras/>`; a API só traduz HTTP e o banco só guarda.

<!-- Ao copiar: troque tudo entre <…>, apague a regra que não se aplica e este comentário. Regra sem conferência que rode hoje é desejo: ajuste a coluna ou tire a linha. -->

| ID | Regra | Como verificar |
|---|---|---|
| BE1 | Camadas: `api` → `regras` → `banco`. `regras` não conhece HTTP; `banco` não conhece regra; ninguém importa de `api` | teste que lê os imports |
| BE2 | Toda entrada chega às regras sem tipo garantido e passa por um validador só: `<arquivo>` | teste com campo errado, faltando, a mais e de outro tipo |
| BE3 | Recusa esperada é um erro próprio, com código de uma lista única: `<arquivo de erros>`. O resto é defeito e vira 500 | testes conferem o código, não só que lançou |
| BE4 | O que lê e depois grava fica numa transação só, sem espera (`await`, rede, arquivo) dentro | teste com pedidos simultâneos |
| BE5 | Dependência em produção: `<nenhuma / lista fechada>`. Outra exige pedido do usuário | teste que lê o arquivo de dependências |
| BE6 | Contratos comuns (`<tipos, erros, validador>`) só mudam por quem coordena, avisando quem os usa | diff |
| BE7 | O relógio entra como parâmetro onde o tempo muda o resultado | teste sem esperar de verdade |

## Assinaturas combinadas

<!-- Uma linha por função que outra parte chama: nome, entrada, saída e erros. Decida antes de dividir o trabalho. -->

## Regras de negócio

<!-- Uma linha por coisa do sistema, com número e código de erro. Responda o que se aplica:
- Campos: tamanho mínimo e máximo, formato, o que é único e o que não muda depois.
- Editar: exige a versão lida? O que acontece com quem salva uma tela aberta antes?
- Apagar: some ou arquiva? O que impede? O nome fica livre? E o histórico dele?
- Repetir: o que identifica a mesma intenção (chave), e o que devolve quem envia duas vezes?
- Desfazer: quem pode, quantas vezes, e o que já não dá para desfazer?
- Nunca pode acontecer: por exemplo, ficar sem administrador ativo.
- Texto: caractere invisível conta como conteúdo?
- Listas: quantos por página, em que ordem (com acento), o que devolve a página que não existe, o que a busca olha e como trata `%` e `_`. -->
