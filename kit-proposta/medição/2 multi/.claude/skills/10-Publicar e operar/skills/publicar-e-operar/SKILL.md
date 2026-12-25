---
name: "publicar-e-operar"
description: "Coloca um sistema no ar com volta garantida, confere depois de publicar, acompanha e age quando ele cai. Use ao preparar deploy, instalar ou atualizar o sistema na máquina ou no servidor de quem usa, planejar backup e volta de versão, configurar log, monitoramento ou alerta, e quando o sistema em uso cair ou falhar."
---

# /publicar-e-operar — Pôr no ar e manter no ar

A regra central: **não publique o que você não sabe desfazer.** Vale para servidor na internet e também para o programa instalado na máquina de uma pessoa: a partir do uso real, há dado real.

**Publicar, reiniciar, migrar a base real e voltar versão só com pedido explícito do usuário**, para aquela vez. Senhas, chaves e contas do provedor quem digita é ele.

## Quando usar

- Primeira publicação, ou atualização de um sistema em uso
- Definir cópia de segurança, log e alerta
- O sistema em uso caiu ou está falhando → vá direto ao Passo 6

**Não usar quando:**
- Ninguém usa o sistema ainda e ele só roda no desenvolvimento → use `/verificar-e-entregar`

## Passo 1 — Saber onde ele vai viver

| Onde | O mínimo |
| --- | --- |
| Uma máquina só | Como instalar, atualizar e abrir; cópia de segurança **fora** daquele disco |
| Rede interna | O de cima, mais entrada com senha, HTTPS e quem liga de novo depois de uma queda de energia |
| Internet | O de cima, mais limite de pedidos, alerta fora do próprio servidor e alguém que responda por ele |

Registre em `PLAN.md` §3 as respostas do usuário: quem usa e em que horário; quanto tempo pode ficar parado; quanto dado aceita perder (é isso que define a frequência da cópia); quanto quer gastar. Se há `protocolos/seguranca.md`, a regra SG10 vem antes de abrir para a rede.

Escolha o mais simples que atende. Serviço novo, conta e custo são decisão do usuário.

## Passo 2 — Conferir antes

Não publique com um item em aberto:

- [ ] A versão é um commit identificado, com os testes e a régua de `CONSTRAINTS.md` em ordem
- [ ] Ela sobe num **clone novo**, só com o que está documentado
- [ ] Configuração e segredos vêm do ambiente; o que falta é recusado ao iniciar, com o nome da variável e nunca o valor
- [ ] Dados e contas de teste não vão junto
- [ ] A migração rodou numa **cópia da base real**, com o tempo medido, sem que os dados saiam do ambiente protegido
- [ ] A cópia de segurança foi feita **e aberta de volta**
- [ ] A volta está escrita e foi ensaiada (Passo 4)
- [ ] Quem usa sabe do horário e do que muda

## Passo 3 — Publicar

1. Anote a hora e a versão que está no ar.
2. Faça a cópia de segurança e confira.
3. Publique pelo caminho de sempre (script ou CI). Nada de editar arquivo direto no servidor: a próxima publicação apaga a correção.
4. Migre a base, se houver.
5. **Confira no ar**, não no terminal: a versão certa responde; uma conta de teste entra e percorre o fluxo principal; uma gravação aparece depois de recarregar; o log não tem erro novo; o tempo de resposta não piorou.
6. Acompanhe de perto pelo menos um ciclo de uso real. "O comando terminou sem erro" não é "está funcionando".

Uma mudança por vez: se algo quebrar, você sabe o que foi. Evite publicar quando não haverá ninguém para acompanhar.

## Passo 4 — Saber voltar

Decida **antes** o que faz voltar: ninguém consegue entrar, dado gravado errado, erro acima de `<limite>`. Passou do limite, volte primeiro e investigue depois; a decisão é do usuário, que pode autorizá-la de antemão.

| O que mudou | Como volta |
| --- | --- |
| Só o programa | Publica a versão anterior, que continua guardada |
| Programa e base, com coluna ou tabela **a mais** | A versão anterior ignora o que não conhece, se foi testada assim e o programa não recusa base mais nova (BD2) |
| Base com algo **removido ou trocado** | Só pela cópia de segurança, perdendo o que entrou depois dela |

Para evitar a última linha, divida: numa versão, acrescente o novo e grave nos dois; em outra, passe a ler do novo; só numa terceira, remova o antigo.

Programa que recusa base mais nova que ele (regra BD2) não volta só trocando a versão, nem quando a mudança só acrescentou: a volta inclui a base de antes, e o que entrou depois se perde. Por isso a última cópia se faz com o sistema já parado. Ensaie numa cópia.

## Passo 5 — Acompanhar

O que precisa ser visto, com o recurso mais simples que houver:

| Sinal | Por que |
| --- | --- |
| Está respondendo? Verificado de fora, numa rota que toca o banco | Processo ligado não quer dizer sistema funcionando |
| Erros por hora, comparados ao normal | Um erro é ruído; um salto é defeito |
| Data e tamanho da última cópia de segurança | Cópia que parou de rodar só é notada no dia em que faz falta |
| Espaço em disco, validade do certificado e do domínio | Derrubam o sistema com data marcada |

- **Alerta tem dono e ação.** Alerta que ninguém atende é desligado ou corrigido, senão o importante se perde no meio.
- **Log** diz quando, o quê e em que registro, com um código que a pessoa pode informar; sem senha, token nem dado pessoal. Defina por quanto tempo fica, para não encher o disco.
- **Com rotina marcada:** abrir uma cópia de segurança de volta, revisar contas de quem saiu e atualizar dependências com falha conhecida (`/proteger-sistema`). A frequência é do usuário.

Escreva um `OPERACAO.md` curto no projeto: iniciar, parar, atualizar, copiar, restaurar, onde está o log e quem avisar. O teste: alguém que não fez o sistema consegue restaurá-lo só com ele; um subagente que recebe só esse arquivo e uma cópia do sistema serve para o ensaio. Mensagem citada no manual é copiada do código, não lembrada, e movimento de teste fica no ensaio: na base real ele pode não ter como ser apagado. Segredo não entra ali; diga onde fica guardado.

## Passo 6 — Quando cair

1. **Pare o estrago.** Se está gravando errado, impedir a gravação vem antes de manter no ar.
2. **Guarde a evidência** antes de reiniciar: hora, log, versão, o que mudou por último, espaço em disco.
3. **Volte a funcionar** pelo caminho mais seguro, quase sempre a versão anterior. Correção às pressas direto no ar costuma virar a segunda queda.
4. **Avise quem usa**, pelo usuário: o que parou, o que fazer enquanto isso e quando haverá notícia. Não prometa hora que não sabe.
5. **Confira os dados** do período: algo ficou pela metade, repetido ou perdido?
6. **Só então ache a causa**, com `/depurar-falha`, numa cópia.

Depois, registre em poucas linhas: o que as pessoas sentiram, a linha do tempo, a causa provada, por que ninguém viu antes e **uma** mudança que impede a volta ou avisa mais cedo. Sem procurar culpado. Vazou dado pessoal? Avise o usuário na hora: pode haver obrigação legal de comunicar, e essa avaliação é dele com quem entende.

## Registro e entrega

Versão no ar, data e resultado da conferência vão para o Diário do `PLAN.md`; publicação pela metade, volta pendente ou alerta sem dono, para `STATE.md`. Subagente não publica nem edita esses arquivos: prepara e devolve no relatório.

Diga qual versão está no ar, o que foi conferido **nela**, como voltar e o que ficou sem acompanhamento.
