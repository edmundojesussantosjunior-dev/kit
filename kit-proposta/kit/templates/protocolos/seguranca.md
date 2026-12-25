# Protocolo de segurança

O método e os controles gerais estão na skill `proteger-sistema`; aqui ficam os **valores deste sistema**. Quem mexe numa linha desta tabela tenta o abuso, não só lê o código.

<!-- Ao copiar: confirme ou troque os valores entre <…>, apague a regra que não se aplica e este comentário. Os valores sugeridos são de um sistema pequeno com entrada por senha própria; com login de terceiros, SG1 a SG3 e SG12 mudam. -->

| ID | Regra | Como verificar |
|---|---|---|
| SG1 | Senha com `<scrypt N=32768, r=8, p=1, sal de 16 bytes; ou argon2id>`, parâmetros guardados junto; comparação em tempo constante | teste do formato e de duas senhas iguais com hash diferente |
| SG2 | Entrada: `<10>` erros em `<15 minutos>` por conta **e** `<50>` por origem → 429. A tentativa conta **antes** de conferir a senha; entrada certa limpa a conta. Trocar a senha tem limite próprio, por pessoa, sem travar a entrada dela | 40 pedidos simultâneos com senha errada: só o limite é conferido |
| SG3 | Conta inexistente, inativa e senha errada: mesma mensagem, mesmo status e mesmo cálculo de senha | teste de resposta e de tempo |
| SG4 | Sessão: 32 bytes aleatórios; o banco guarda só o hash; vale `<12 horas>`; morre ao sair, trocar a senha (as outras), inativar ou mudar o papel da pessoa. Sessão vencida é apagada | teste de cada caso |
| SG5 | Cookie de sessão: `HttpOnly; Secure; SameSite=Strict; Path=/`, com `Max-Age` | teste do cabeçalho |
| SG6 | Pedido que muda algo exige `application/json` (com corpo) e recusa `Origin` de outro endereço, ou `Sec-Fetch-Site` diferente de `same-origin`/`none`, com 403 | teste com origem falsa |
| SG7 | Permissão conferida no servidor em toda rota, e o dono do registro também: `<o que só o dono pode>` | cada papel tenta cada rota que não é dele e o registro de outro |
| SG8 | Cabeçalhos em toda resposta: `Content-Security-Policy: <default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'>`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer` | teste, inclusive em erro |
| SG9 | Arquivo servido só de dentro de `<web/>`; nada de caminho vindo da URL sem conferir | teste com `..`, `%2e%2e`, `\` e byte nulo |
| SG10 | Escuta em `<127.0.0.1>`. Abrir para a rede é decisão do usuário e exige, na frente: HTTPS; endereço real de quem pede vindo só desse proxy (sem isso, os erros de todos somam e travam a entrada); corpo juntado antes de repassar; limite de conexões por endereço | leitura + teste do endereço |
| SG11 | Nenhuma senha ou token em log, erro, URL ou código; o primeiro admin nasce `<por comando, com senha aleatória mostrada uma vez>` | procura no código + teste do log |
| SG12 | Senha esquecida: `<comando na máquina do sistema, ou link de uso único por e-mail>`. Derruba as sessões da pessoa, zera o limite dela e não reativa quem está inativo | teste |

**Abusos que viram teste:** adivinhar senha em paralelo; usar sessão de pessoa inativada; mexer no registro de outro; clicar duas vezes em salvar; `<gastar o mesmo saldo ou vaga>` em dois pedidos ao mesmo tempo; script em nome de item; papel menor chamando rota de papel maior; inativar o último admin; `<abusos deste sistema, do Passo 1 da skill>`.
