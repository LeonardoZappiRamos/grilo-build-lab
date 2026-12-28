# PQP: tudo o que foi pedido e como está

Conferido em 22 de dezembro de 2026, relendo as mensagens desde 18 de dezembro. Atualizado em 25 de dezembro, na versão 0.3.4.

## FALTANDO

| # | O que você pediu | Como está |
|---|---|---|
| 4 | Itens únicos disputando o endgame (22/12) | Feito na 0.3.3 (24/12), nas 26 ascensões. Joias únicas ainda ficam fora. |
| 10 | Buscar no mercado o item único que melhora a build (19/12 e 22/12) | Publicado na 0.3.4 (25/12). "Melhorar" ganhou a lista "Itens únicos que superam os seus", sem corte de preço e com busca no mercado. |

## PELA METADE

| # | O que você pediu | O que funciona | O que falta |
|---|---|---|---|
| 6 | Entender as interações de cada ascensão | Árvore e ascensão primeiro, itens depois, com os pontos que mudam regra | A mesma habilidade ainda repete em algumas armas. Flameblast, Snipe, Oil Barrage, Rolling Slam e Skewer foram conferidas com os números do jogo: a repetição vem do jogo, não de conta errada. |
| 8 | Summon Squire da Knight | Aba que explica como jogar | Sem número de dano: o Path of Building não simula o Squire. |
| 11 | Tudo em português | Telas, explicações e peça colada em português | As linhas dos itens sugeridos ainda aparecem em inglês. |
| 12 | Mais rápido | As combinações prontas abrem na hora | Uma combinação nova leva de 10 a 20 minutos. |

## PRONTO

**Feito na 0.3.2 (23/12)**
- Itens 1, 2, 3, 5, 7 e 9: todas as combinações recalculadas, com lacaios, duas armas de uma mão, segundo e terceiro conjuntos e habilidades que estavam escondidas.
- Dano corrigido em cada habilidade, com teste que bloqueia a publicação se o erro voltar.

**Começar do zero**
- Classe, ascensão, arma e habilidade à escolha, ou "a melhor para esta ascensão".
- Do nível 1 ao endgame, em fases: árvore, itens, habilidades, suportes e como jogar.
- Pontos que as missões dão, contados.
- Campanha fácil e depois troca para a build de endgame, pagando com ouro.
- Usar a árvore de outra classe quando compensa.
- Cores da árvore iguais às do jogo.
- Explicação simples de cada ponto, com o que se perde sem ele.

**Mudar ou melhorar a build**
- Três caminhos separados na tela inicial, mais "Quanto vale meu item".
- Link do poe.ninja, com a classe fixa.
- Como está, como fica mudando e como fica só melhorando a atual.
- Botão único de melhorar, com custo-benefício e alto investimento.
- Troca de uma peça só, com o valor e a moeda que você escolher.
- Aviso de atributo antes de trocar peça que segura a build, como o Astramentis.
- Atributo que a build não usa, como mana, não conta a favor da peça.

**Mercado**
- Busca preenchida com os atributos sugeridos.
- "Achar a melhor para mim", que diz qual é a peça e o vendedor.
- Peça colada em português.

**App**
- Imagens das gemas e das peças.
- PDF direto na pasta Downloads, sem impressora.
- Guia em PDF para quem baixa, com segurança e avisos.
- Nome PQP, GitHub público e publicação automática.
- Skills da árvore, dos itens e dos personagens.

## Auditoria da 0.3.2 e especialistas (24/12/2026, concluída)

- Relatório dos especialistas: `docs/relatorio-especialistas.md`.
- Relatório da auditoria: `docs/relatorio-auditoria-0.3.2.md`.
- Seis defeitos achados com a ajuda deles, corrigidos no motor. As builds e o endgame foram recalculados em `recalculo/novo`.
- Os 18 conjuntos de testes passaram no resultado novo. Eles acharam três defeitos no guia (ponto grátis, caminho da Ritualist e alternativa inválida), já corrigidos.
- Resultados postos no app e publicados na 0.3.3, por ordem do dono (24/12).

## Mercado e migração (25/12/2026, na branch do GitHub, sem versão publicada)

- Relatório completo: `docs/relatorio-mercado-e-migracao.md`.
- Três compras reais no "Melhorar", raros e únicos juntos. Testado com mercado simulado e com uma busca real do dono em 25/12.
- Peça que quebra a build vai para "Comprar e guardar" ou "A testar". Testes: `testar-ofertas.js` e `testar-ofertas-mercado.mjs`.
- "Melhorar" compara cinco caminhos e pode mandar ficar como está. Teste: `testar-combinar.js`.
- Rota da campanha ao endgame nas 21 ascensões que trocam de build. Teste: `testar-migracao.js`.
- Corrigido em 25/12: peça que tira o roubo de vida de quem paga com vida, ou o Parry que a build usa, vai para "A testar". Teste: `testar-ofertas.js`. Ver a seção 2A do relatório.
- Retirado pelo dono em 25/12: limite de valor e atualização por item no custo-benefício. Não fazer sem novo pedido.
- As 7 etapas pedidas em 25/12: `docs/relatorio-etapas.md`. Motor, começar do zero, migração e mercado feitos; especialistas parcial.
- Falta autorização para refazer as 24 buscas que descartaram uma build mais forte. Comando: `otimizador/recalcular-lista.js`.

## Noite de 25 para 26/12/2026 (na branch, sem publicar)

- **"Quero exatamente isto":** a pessoa escolhe o que quer (velocidade, imunidade, resistência, atributo, vida, armadura, evasão, desvio, Espírito, dano ou qualquer linha do jogo), diz se é obrigatório ou "se der", e o app procura em únicos, raros, runas, joias, unção e árvore. Melhoria de utilidade vale mesmo com dano e vida iguais. Teste: `testar-pedidos.mjs`.
- Imunidade a congelamento (Freeze) e a lentidão do frio (Chill) são pedidos separados. Imunidade com condição não conta como permanente.
- **"Já equipei: recalcular tudo":** depois da compra, o personagem é refeito e árvore, gemas, joias e peças são reavaliadas juntas, sem outro clique.
- Gema que o jogo desliga por falta de atributo sai da conta, com aviso de quanto o dano cai. Teste: `testar-casos.mjs`.
- Parried e Greentusk aparecem como estimativa, nunca dentro do dano. Teste: `testar-casos.mjs`.
- O que o app não consegue provar vai para `docs/interacoes-a-testar.md`, em vez de ser eliminado.
- "Do zero ao endgame" ganhou a etapa intermediária e o investimento máximo. Teste: `testar-caminho.js`.
- Build de gatilho (Cast on...): "Melhorar" mantém a gema de gatilho e a magia dentro dela. Teste: `testar-casos.mjs`.
- O "hoje" e o "depois" usam a mesma régua: remontar a build sem trocar nada tem de dar 0% de ganho. Teste: `testar-casos.mjs`.
- Único que existe mas está sem preço aparece com o motivo, não some calado. Teste: `testar-pedidos.mjs`.
- Recálculo só entra no app onde rende mais. A antiga melhor fica: `otimizador/aplicar-recalculo.js`.
- Build nova que só ganha com o chefe atordoado, com menos dano e quase a mesma vida, não entra. A regra está em `otimizador/aplicar-recalculo.js`; ainda não tem teste próprio.
- O app diz quem faz a maior parte do dano quando há um efeito sempre ligado (Sandblast). Teste: `testar-janelas.js`.
- Guia principal da Amazon é a lança, enquanto ela empatar na nota com a maça. A maça continua na lista de armas. Teste: `testar-caminho.js`.
- Proibido nesta noite: publicar versão e consultar o mercado real por conta própria.

## Segunda via de descoberta (26/12/2026, na branch, sem publicar)

- Procurar builds por combinação (habilidade, gatilho, magia disparada, item que muda regra, ascensão), sem depender da nota de campanha e para qualquer classe. Teste: `testar-descobrir.js`.
- Nenhuma build escrita à mão no motor. A do Anime Princess é só referência de teste. Teste: `testar-descobrir.js`.
- Todo corte tem motivo, e o que é incerto vai para `docs/interacoes-a-testar.md`. Teste: `testar-descobrir.js`.
- Dano disparado só conta com taxa de disparo calculada; a magia usada à mão nunca entra no lugar. Teste: `testar-descobrir.js`.
- Mesma exigência para todas: resistências de elemento em 75, atributos e Espírito fechados. Quem não cumpre aparece com a pendência. Teste: `testar-descobrir.js`.
- A busca antiga não é alterada por esta via. Teste: `testar-descobrir.js`.
- Não recalcular tudo antes de o dono aprovar o piloto.
- Com o jogo ou a live abertos, cálculo pesado roda em prioridade baixa e só com memória sobrando. Ainda sem teste próprio.

## Motor de descoberta V3

- Energia do gatilho com reembolso, sobra perdida, recarga e frequência de cada estado, conferida por simulação independente. Teste: `testar-energia.js`.
- Dano sustentado separado da rajada, em lutas de 3, 10, 30 e 60 segundos. Teste: `testar-exploracao.js`.
- Sem níveis fictícios de amuleto e sem corte fixo de 25% de energia. Testes: `testar-exploracao.js` e `testar-descobrir.js`.
- Ataque, magia, lacaio, cada arma e cada gatilho têm vaga garantida na exploração, e nenhum corte some calado. Teste: `testar-exploracao.js`.
- O número da busca só vale depois de conferido com as peças vestidas. Teste: `testar-exploracao.js`.
- Migração entre duas builds quaisquer sem desligar nada: peças que só funcionam juntas são compradas antes da troca. Astramentis é a regressão. Teste: `testar-migrar-v3.js`.
- Três opções por espaço com preço público, sem inventar vendedor. Teste: `testar-exploracao.js`.
- Correção de uma gema fecha só os guias que usam aquela gema. Teste: `testar-validade.js`.
- O dano de uma habilidade de várias partes com gatilho tem de fechar: a magia disparada nunca multiplica a principal. Teste: `testar-exploracao.js`.
- O efeito da magia disparada (Exposure, Decay) conta só pelo tempo que fica no alvo, e a ficha diz quanto o gatilho acrescenta. Teste: `testar-exploracao.js`.
- Build que não tem atributo para vestir o próprio equipamento não disputa e sai marcada. Teste: `testar-exploracao.js`.
- Migração recusada mostra quanto o dano e a defesa mudam, para o jogador decidir. Teste: `testar-migrar-v3.js`.

## Leitura do personagem e cobertura (V4, 27/12/2026, na branch local)

- Quem mata sai da contribuição medida, seja de ataque, magia, lacaio, totem, gatilho ou habilidade concedida, e nunca do tipo da gema. Teste: `testar-atores.js`.
- Toda habilidade do grupo aparece, com quem usa. Trocar a ordem das gemas não apaga nenhuma. Teste: `testar-atores.js`.
- "Não sabemos", "a conta falhou", "desligada" e "zero" são coisas diferentes na tela. Teste: `testar-cobertura.js`.
- Se quem mata pode ser um aliado que o cálculo não tem, o aviso vem antes de tudo e as compras por dano ficam travadas. Vale para qualquer companheiro, sem nome no código. Teste: `testar-cobertura.js`.
- As peças do companheiro são coladas uma por uma e ficam guardadas por espaço. Atributo de item raro nunca é inventado.
- Todos os requisitos têm de caber no mesmo conjunto de armas, na leitura e em toda troca recomendada. Testes: `testar-atores.js` e `testar-conjuntos.js`.
- Inventário por identificador, com lacunas contadas e nada dado como validado no jogo sem medição. Teste: `testar-inventario.js`.

## Jogar com a habilidade que a pessoa escolheu (27/12/2026, na branch local)

- Espaço vazio também se melhora: mão esquerda (foco, escudo, aljava), elmo, luva, cinto e anel vazios entram na busca, na conta e nas ofertas. Teste: `testar-parceiras.js`.
- O app procura o que combina com a habilidade medindo cada habilidade que o personagem consegue usar, com prova de liga e desliga. Nenhum nome escrito no código. Vale para quem importa e para o guia do zero. Teste: `testar-parceiras.js`.
- Condição (cadáver, carga, esqueleto, congelar) aparece escrita e não entra como ganho garantido. Teste: `testar-parceiras.js`.
- Duas maldições com limite de uma: a que não faz nada é avisada. Teste: `testar-parceiras.js`.
- Dano de Impale só conta quando a build tem quem extraia o Impale. Teste: `testar-parceiras.js`.
- A pessoa pode dizer qual habilidade mata na build dela. Isso vale mais que a conta. Teste: `testar-parceiras.js`.
- "Como jogar" não manda usar habilidade de outra arma, não chama maldição de efeito permanente e respeita o limite de maldições. Quem espalha o dano da principal ao matar (texto do jogo) entra como a habilidade de grupo. Teste: `testar-como-jogar.js`.

## O que vinha no arquivo e o app perdia calado (V4, 27/12/2026, na branch local)

- **Recompensa de missão conta só para quem fez a missão.** O arquivo novo traz as recompensas como pontos no centro da árvore. O Path of Building instalado descarta os pontos e liga todas as fixas. Quem estava no meio da campanha ganhava 40 de Spirit que não tinha, e a escolha de resistência ou armadura sumia. Teste: `testes/testar-leitura-completa.js`.
- **Peça de base nova entra inteira.** Antes a peça sumia da conta sem aviso. Se nenhuma base parecida existe, o app diz qual peça ficou de fora.
- **As 97 Affinities contam**, com as peças de cada comparação. O que delas não dá para calcular aparece na tela.
- **Conjunto de armas sem a habilidade da frente tem conta.** Antes a conta do outro conjunto falhava calada. Teste: `testes/testar-conjuntos.js`.
- **Oferta forte de um espaço não some por causa de outra de espaço diferente**, porque as duas cabem juntas. Teste: `testes/testar-ofertas.js`.
- **A escolha da habilidade principal é explicada sem contradição.** Teste: `testes/testar-cobertura.js`.
- Como os pontos fixos foram ligados às missões: a fonte não dá texto a esses 9 pontos. A ligação foi provada comparando personagens que fizeram missões diferentes com os números do site. Clearfell e Freythorn (pontos 34570 e 46213) são inferidos: todos os personagens testados tinham os dois.

## Affinities nos guias do zero (pedido em 27/12/2026, na branch local)

- **A joia das Affinities disputa com as outras joias únicas do guia**, no mesmo encaixe e com a mesma régua. Cada build escolhe as três linhas dela. Nenhum nome de build no código. Teste: `testes/testar-affinity.js`.
- **O guia diz qual linha importa mais**, com quantas peças contam e o que fica fora da conta.
- **Um estado no limite não vira ganho da joia.** As duas pontas da comparação usam os mesmos estados ligados.
- Build pronta não foi recalculada: só a joia foi medida nela. A medição vale só para aquela build. Build que a própria pessoa calculou é medida ao abrir.

## Estado conta pelo tempo ligado (pedido em 27/12/2026, na branch local)

- **Nada de tudo ou nada.** Crítico recente, Shock, Ignite, Poison, Bleeding, cargas, Rage e o que depende deles contam pela fração do tempo em que ficam ligados. Vale para toda classe, no guia, no Melhorar e no Mudar. Teste: `testes/testar-degrau.js`.
- **Subir um pouco um atributo sobe um pouco o dano.** O teste sobe velocidade e crítico aos poucos em seis builds e reprova qualquer salto.
- **Lista de peça com ganho errado foi medida de novo**, sem mexer na build (75 das 397, mais as joias de alcance dos guias). O dano gravado das builds foi trocado no recálculo geral de 28/12/2026.
- **O cálculo não pode ficar mais lento sem aviso.** Estado que não muda nada na build não custa conta a mais por ponto testado. Teste: `testes/testar-atalho.js`.

## Recálculo geral (autorizado em 27/12/2026, na branch local)

- **As 397 builds foram refeitas** com as regras de agora (390 por arma e 7 de habilidade escolhida): 87 mudaram e 310 continuam a mesma build. As 26 disputas de endgame também: 12 mudaram, 8 com build ou equipamento novo e 4 só com o número acertado.
- **Build antiga só sai se a nova ganhar na mesma régua.** Quatro por arma e nove de endgame voltaram para a antiga, porque ela rendia mais medida com a regra nova.
- **Falta virar automático:** quando a build da campanha muda, a antiga precisa continuar na disputa do endgame, e o equipamento antigo também. A escolha de equipamento às vezes para num conjunto pior. Desta vez foi conferido à parte.
- **Flameblast vence o endgame das 26 ascensões.** A conta foi conferida à mão, mas o tempo dos 10 estágios não foi medido no jogo.

## Número da versão (pedido em 28/12/2026)

- **Cada atualização do GitHub que muda o app ganha um número novo**, com a lista do que foi corrigido em `docs/atualizacoes.md` e `docs/notas-da-versao.md`. Nunca reenviar com o número anterior. Teste: `testes/testar-versao.js`.

## Regra de entrega

- Todo trabalho terminado sai com o arquivo da auditoria anexado na conversa e a frase "Está aqui o arquivo da auditoria", além do texto colado. Sem o dono pedir. Regra de atendimento: não tem teste automático.

## O que não dá para prometer

- O Path of Building não calcula Squire e Impale. Nesses casos o app tem que avisar, não inventar número.
- As builds prontas não foram testadas dentro do jogo.
- Preço exato de item raro não existe. O app mostra anúncios parecidos.
- Consultar o mercado por programa não é autorizado pela Grinding Gear Games e pode parar de funcionar.

## Ordem que falta

1. Conferir no jogo o filtro de drops e a janelinha do Ctrl+C (publicados na 0.3.4).
2. Repetir a busca real com a correção (as 24 buscas já foram refeitas) e publicar, quando o dono mandar.
3. Depois, itens 11 e 12.
