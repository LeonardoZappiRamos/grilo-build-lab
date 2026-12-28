# Auditoria V4 do motor do PQP

27/12/2026, atualizada em 28/12/2026 com o recálculo geral. Base: `5a48c1b`. Ramo local `auditoria-v4`, 23 commits em cima de `7986984`. Enviado ao GitHub em 28/12 como **0.3.5**, por ordem do dono. A versão para baixar foi publicada no mesmo dia, também por ordem dele.

> As pastas `evidencias/`, `testes/` e `comandos/` citadas aqui ficam no pacote entregue ao dono do projeto, não neste repositório.

## Resultado em poucas linhas

- Os três casos pedidos estão corrigidos no motor e na tela.
- Apareceram mais sete defeitos com efeito real, que ninguém tinha pedido. Eles atingiam personagens de várias classes e também estão corrigidos.
- 12 personagens reais foram comparados com os números do site de origem (vida, escudo, armadura, evasão, atributos, resistências e Spirit). Antes, 4 saíam errados. Agora 11 batem em tudo. O 12º difere só em resistência, por um motivo explicado abaixo.
- **Não é cobertura total.** Nada aqui foi medido dentro do jogo. O dano do Squire e de outros companheiros com equipamento próprio continua desconhecido.
- **Depois da primeira entrega, as Affinities entraram também nos guias do zero.** Seção própria abaixo.
- **Recálculo geral feito em 28/12, com a sua autorização.** 397 builds e 26 disputas de endgame, nenhuma falha. 87 builds e 12 endgames mudaram. Nenhum endgame ficou pior que o antigo na mesma regra. Seção própria abaixo.
- **O ponto mais fraco:** Flameblast vence o endgame das 26 ascensões, e o tempo de carregar os 10 estágios nunca foi medido no jogo.

## Os três casos

| Caso | Antes | Agora | Teste |
|---|---|---|---|
| 1. Quem mata (`M.personagem`) | Escolhia pelo tipo da gema e dava valor a habilidade que o cálculo não conhece | Vale a contribuição medida, por ator. "Não sabemos", "falhou", "desligada" e "zero" são coisas diferentes. A escolha da pessoa vale mais que a conta | `testar-atores.js`, 71 ok |
| 2. Ordem das gemas (`gemaAtiva`) | `kn.xml` e `ordem.xml` davam leituras diferentes e perdiam habilidades | As duas ordens dão a mesma leitura: 20 habilidades (eram 16). Com Squire, o app avisa que falta o dano dele e trava compras por dano | `testar-atores.js`, `testar-cobertura.js`, 19 ok |
| 3. Requisitos (`M.desligadas`) | Somava a Força de um conjunto com a Inteligência de outro | Todos os atributos têm de caber no mesmo conjunto, na leitura, no Melhorar, na troca de build e no mercado | `testar-conjuntos.js`, 17 ok |

Controles: Knight sem o escudeiro, três outros Knights (cetro, arco e maça) e um Titan não travam. O código não cita companheiro por nome, e há um teste para isso.

## Defeitos achados além do pedido

1. **Recompensas de missão erradas.** `grilo-mudar.lua`, `abrir`. O arquivo traz essas recompensas como pontos no centro da árvore. O Path of Building instalado não tem os pontos, descarta 16 no Knight e liga todas as recompensas fixas. Um personagem de nível 45 ganhava 40 de Spirit, 32 de vida e 24 de mana que não tem, e perdia 25% de resistência a fogo. Corrigido em `grilo-missoes.lua`.
2. **Peça de base nova sumia inteira.** O amuleto "Enriched Bloodstone Amulet" do Knight era jogado fora sem aviso, com 33 de Força e muita vida. Corrigido em `grilo-pecas.lua`. Se não houver base parecida, a tela diz qual peça ficou fora.
3. **As 97 Affinities valiam zero.** Elas dão bônus conforme quantas peças têm certa etiqueta. Três dos 12 personagens usam a joia. Corrigido em `grilo-afinidades.lua`, com contagem refeita a cada troca medida.
4. **O segundo conjunto de armas não tinha conta** quando a habilidade principal não existe nele. A falha era silenciosa. Corrigido em `grilo-conjuntos.lua`.
5. **Leitura passava do limite de 90 segundos.** O simulador testava milhões de combinações com o código de identificação da peça. O Knight caiu de 99 para 40 segundos, com resultado idêntico.
6. **A frase que explicava a habilidade escolhida se contradizia.** Dizia "maior dano calculado" ao lado de números maiores. Corrigida.
7. **O mercado escondia uma oferta forte.** `motor/ofertas.js`, `escolher`. Uma joia barata "igual ou melhor em tudo" tirava da lista uma espada de +37,9%, e no lugar entrava um anel de +1,8%. Joia e espada cabem juntas. A bateria final pegou isso. Corrigido, com teste que reprova na regra antiga.

## Pedido do dono no meio da V4: Essence Drain com Contagion

- **Faltava foco** porque a busca pulava espaços vazios. Agora mão esquerda, elmo, luvas, cinto e anel vazios entram na busca, na conta e nas ofertas. No personagem dele, o plano de custo-benefício dá +204% de dano e o de alto investimento +288%.
- **A habilidade principal estava errada** (Bonestorm, inflada por uma estimativa de Impale que a build não usa). Agora é Essence Drain.
- **O que potencializa** é achado por medição, habilidade por habilidade, sem lista escrita. Para ele: Dark Effigy, +50% com os suportes certos, porque aproveita o dano contínuo de Essence Drain e Contagion.
- **Despair e Enfeeble:** o limite é de uma maldição. Despair dá +22% e Enfeeble fica em zero. A tela avisa.

## Affinities nos guias do zero (pedido depois da primeira entrega)

Só ligar a conta não mudaria nada: a única peça que dá Affinity é a joia Pale Sovereign's Demand, e o simulador não a tem. Ela passou a disputar com as outras joias únicas do guia, no mesmo encaixe e com a mesma régua. Cada build escolhe as três linhas da joia, medindo todas as opções.

- **397 builds prontas medidas, 0 falhas.** Nenhuma foi recalculada: só a joia foi medida. Fora da lista de joias, os 27 guias são idênticos aos de antes.
- **Aparece em 26 dos 27 guias.** No Disciple of Varashta, quatro joias rendem mais.
- O ganho é quase todo de defesa: de 9,5% a 48,7% de vida efetiva e de 0% a 7,1% de dano, com as três linhas ideais.
- Build que a pessoa já tinha calculado é medida ao abrir (5 segundos na primeira vez).
- Conferido na tela: Titan, Stormweaver e Deadeye.

**Endgame:** o arquivo de regras mudou, e isso fecharia o Endgame dos 27 guias. Comparei o Endgame de uma mesma build no motor de antes e no de agora: na Blood Mage (Reap) o arquivo saiu idêntico; no Titan (Rolling Slam), peças, dano e defesa iguais, e só mudou a ordem em que o simulador escreve os nomes de base de dois itens. São duas builds, não as 27. A validade foi declarada em `otimizador/compativel.json`.

**Achado no caminho:** a primeira medição dava 42,5% de dano na Reap da Blood Mage. Era falso: a build está no limite do "crítico recente", e a joia ligava o estado inteiro. O conserto geral está na próxima seção.

## Estado conta pelo tempo ligado (pedido depois da segunda entrega)

**Defeito.** Crítico recente, Shock, Ignite, Poison, Bleeding, cargas e Rage tinham um corte: abaixo dele valiam zero, acima valiam tudo. Na Reap da Blood Mage, 3% de velocidade rendiam 41,7% de dano.

**Conserto.** Cada estado vale pela fração do tempo em que fica ligado. A conta mede o dano com ele e sem ele. O que depende dele herda a fração. Quando o estado ajuda a si mesmo, vale o ponto de equilíbrio. Nenhum nome de build ou classe no código.

| Medida nas 397 builds, nas duas regras | Resultado |
|---|---|
| Dano muda mais de 0,5% | 65 |
| Dano cai mais de 5% | 16 (a maior queda é 18,0%, Oracle de lança) |
| Dano sobe mais de 5% | 4 (a maior alta é 33,6%, Acolyte of Chayula de besta) |
| Defesa muda mais de 0,5% | 0 |
| Campeã de ascensão que muda | 0 de 27 |
| Lista de joias, amuletos ou únicos com ganho errado em 1 ponto ou mais | 75 |

| Reap da Blood Mage | Antes | Agora |
|---|---|---|
| Flesh Crucible | +104,6% | +52,4% |
| Heart of the Well | +75,3% | +25,8% |

Os 52,4% da Flesh Crucible foram conferidos: ela leva o crítico de 23,8% para 41,9%, e só isso rende 44,6%.

- **Listas:** as 75 foram medidas de novo e estão em `otimizador/estados.json`. As joias de alcance dos guias também. Parte da diferença nos conjuntos de únicos vem da ordem em que as peças entram.
- **Dano gravado das builds:** trocado no recálculo geral de 28/12.
- **Endgame:** os 27 foram medidos nas duas regras. 25 mudam menos de 1%, a Infiltrator cai 1,2% e a Shaman sobe 14,8%. Continuam abertos, com aviso na tela. Uma busca nova pode achar outra build.
- **Teste:** `testar-degrau.js` sobe velocidade e crítico aos poucos em seis builds e reprova salto. No motor antigo ele falha em 6 pontos.
- **Erro meu, corrigido antes de entregar:** quando a conta era refeita com outros estados, a fração vinha da conta anterior. Afetava 8 builds da Oracle.

## Conta do Knight, por fonte

| Número | Base V3 | Agora | Site | Causa |
|---|---|---|---|---|
| Vida | 8147 | 10447 | 10447 | Amuleto perdido e Affinities |
| Força | 375 | 414 | 414 | Amuleto perdido |
| Destreza | 107 | 112 | 112 | Recompensa de missão |
| Armadura | 3439 | 4105 | 4105 | Recompensa de missão |
| Escudo de energia | 438 | 532 | 532 | Recompensa de missão |
| Resistência a frio | 72 | 75 | 75 | Recompensa de missão |
| Regeneração por segundo | -172,28 | 47,02 | 47,02 | Affinities |
| Vida efetiva | 32299 | 45083 | 44130 | Restam 2%, sem causa provada |

Nenhuma constante foi ajustada. Também restam 2 pontos de raio acima do limite (8 contra 6), sem causa provada.

Perda de vida, regeneração e recuperação (recoup) são lidas em separado: Rathpith Globe tira 4% da vida por segundo, e as Affinities somam regeneração.

Uma peça de cada vez, no dano do lacaio (149 com tudo): sem From Nothing 112, sem Bramble Shine 133, sem Pale Sovereign's Demand 142, sem Against the Darkness 149, sem uma Grand Spectrum 149. As duas últimas mexem na vida: 10215 e 9854.

Conjunto II (Viper's Pledge e Rise of the Phoenix), que antes não tinha conta: vida 10085, regeneração 978 por segundo.

## 3, 10, 30 e 60 segundos

Vida sem levar golpe, em `evidencias/tempos.json`. O Knight aparecia com 7630, 6424, 2979 e 0: morto antes de um minuto. Agora fica em 10447 nos quatro tempos.

Mana: o Titan usa a Rampage sem parar por 3 segundos, 55% do tempo em 10, 31% em 30 e 26% em 60, sem contar frasco. O dano mostrado na leitura dele não considera isso. Já era assim antes e continua como falha aberta.

O dano do Squire nesses tempos não existe na conta.

## Escolhas da árvore depois de salvar e reabrir

O **efeito** das 8 escolhas continua: vida, Força, frio, regeneração e armadura saem iguais. O **número do ponto** de 7 delas não é gravado de volta, porque o simulador não tem esses pontos. O arquivo original do personagem não é alterado.

## Melhorar e Mudar, antes e depois

`evidencias/trocas-resumo.json`. Quem já estava lido certo ficou idêntico (Titan e Infiltrator). Quem estava errado mudou de recomendação. No Lich, o plano caro caiu de +39% para +25% de dano, e perde menos defesa (-2% em vez de -4,5%).

Uma conferência minha pareceu mostrar planos que pioravam o personagem. Era erro da minha tabela: o Melhorar mede hoje e depois parado e levando golpes, e a leitura mede em outra condição. Na mesma régua, nenhum plano perde dos dois lados.

## Pilotos da V3

96 candidatas em 6 ascensões, conferidas com o `conferir.cjs` recebido: 0 divergência, 86 válidas. Isso confere os resultados guardados. A busca completa não foi refeita.

## Cobertura

Inventário por identificador em `cobertura.json`: 21.088 registros e 22.449 regras. Lidas 18.407, sem leitura 2.903, ligadas na busca 14.315, **validadas no jogo 0**. As Affinities e as missões estão fora desse inventário. Lacunas de ascensão com mais linhas sem leitura: Master at Arms (41 de 72), Infiltrator (15 de 46), Spirit Walker (13 de 31), Assassin (11 de 26), Knight e Amazon (9 de cada).

São 27 nomes de ascensão e 26 árvores: a Abyssal Lich usa a da Lich.

## Falhas abertas

| Falha | Onde | Causa | Próximo teste |
|---|---|---|---|
| Dano do Squire e de outros aliados com peças próprias | `grilo-atores.lua` | Demonstrada: o arquivo não traz as peças e o simulador não tem o aliado. Peças coladas ficam guardadas, mas não entram na conta | Medir no jogo com peças conhecidas |
| Crusade of Faith, Honourbound e os dois pontos de Glory do Knight | leitura da ascensão | Demonstrada: linhas sem leitura. A tela mostra | Medir Glory por segundo no jogo, ponto ligado e desligado |
| Esteemed Mentor, Glorious Entrance, Emergency Aid e estandartes | ascensão e árvore | Hipótese: dependem do escudeiro ou do momento da luta | Uma medição por ponto, com e sem |
| Linhas de Woe Gnarl, Rathpith Globe, Viper's Pledge e Kaom's Heart | itens | Demonstrada: o simulador não lê | Começar pela Rathpith Globe, que escala com a vida |
| 2% de vida efetiva e 2 de raio do Knight | `abrir` | Desconhecida | Comparar as configurações de inimigo do site |
| Vida efetiva do Infiltrator: 14961 contra 11892 no site | `grilo-mudar.lua` | Desconhecida, já existia | Comparar condição por condição |
| Lich: resistências acima do site (75/75/68 contra 72/67/60) | `grilo-afinidades.lua` | Hipótese: arquivo de formato antigo, de quando o site também ignorava Affinities | Reimportar o mesmo personagem hoje |
| Dano mostrado não desconta falta de mana | leitura | Demonstrada no Titan | Mostrar o dano por tempo de luta na leitura |
| Pontos 34570 e 46213 ligados a Beira e King in the Mists | `gerar-missoes-arvore.mjs` | Hipótese: todos os personagens testados tinham os dois | Personagem que pulou uma das duas |
| Bônus de Affinity para lacaios | `grilo-afinidades.lua` | Parcial: pode não chegar a todo lacaio | Ligar e desligar com lacaio de dano conhecido |
| Tempo dos 10 estágios da Flameblast | endgame das 26 ascensões | A conta foi conferida à mão com o texto do jogo, mas o tempo não foi medido no jogo | Cronometrar no jogo do estágio 1 ao 10 |
| Acolyte of Chayula de cajado conta com 10 chamas roxas | padrão do Path of Building | A Flameblast é carregada parada, e as chamas precisam ser pegas andando. Sem elas, 179.721 em vez de 467.005 | Medir no jogo quantas chamas dá para manter |
| A campeã é escolhida antes do fechamento final | `grilo-otimizar.lua` | Em 40 das 397 uma finalista tem nota maior. Quase todas são de 1 de vida, recusadas por falta de folga. Poucas são diferença do fechamento, de menos de 0,02 na nota | Fechar as finalistas antes de escolher |
| A escolha de equipamento de topo às vezes para num conjunto pior | `itensTopo` em `grilo-otimizar.lua` | Demonstrada em cinco ascensões, até 22% de dano a menos. Ela troca uma peça por vez. Corrigido nos resultados, não no programa | Começar também do conjunto anterior e trocar peças em par |
| Build antiga da campanha some da disputa do endgame quando a nova entra | `rodar-armas.js` | Demonstrada: tirava dano de quatro ascensões. Corrigido à mão nos resultados, não no programa | Pôr a build antiga na disputa por padrão |
| Chill e Freeze ligam por uma parte mínima de frio no golpe | `grilo-ligar.lua`, `parte` | É corte de quantidade, não de tempo. Quantas builds ficam perto dele não foi medido | Medir antes de mexer |
| A joia das Affinities não é sugerida no Melhorar | `grilo-joias.lua` | Demonstrada: quem já tem a joia tem a conta certa, mas ela não entra na lista de compras de personagem importado | Usar `A.joia` como candidata, com preço |

**Não foi feito:** prova de liga e desliga com teste negativo para cada relação do inventário. Existe para as habilidades parceiras, para as peças do Knight e para as Affinities testadas, não para as milhares de relações.

## Testes

47 arquivos de teste, rodados em paralelo. Na primeira passada, 45 passaram e 2 reprovaram:

- `testar-pedidos.mjs`: esperava a vida efetiva antiga, 19.358. O site diz 20.463,8, que é o que o app dá agora. Número corrigido, 24 ok.
- `testar-ofertas-mercado.mjs`: 3 falhas. Uma era o mesmo número antigo. Uma era o defeito 7. Uma era do teste, que lia a memória de uma busca anterior. Agora 39 ok, com mercado simulado.

Na última etapa a bateria inteira rodou de novo: 48 de 49 passaram. O `testar-degrau` falhou porque rodou antes de o arquivo das listas existir; com o arquivo, passou. Outros 21 testes ligados aos guias foram repetidos com os arquivos finais e passaram. As saídas estão em `testes/`.

**Depois do recálculo (28/12):** a bateria inteira rodou com as builds novas, 50 testes. 49 passaram. O `testar-affinity` falhou em 3 pontos porque simulava uma build antiga com uma que agora já traz a joia medida; o teste foi ajustado e passou. Depois da troca dos cinco endgames, repeti os 19 testes que leem as builds, e todos passaram.

Dois testes antigos foram ajustados porque a regra mudou na V4 (`testar-casos.mjs` e `testar-ordem-troca.js`). O `testar-descobrir.js` já reprovava antes da V4: comparava dano com desconto de mana contra dano sem desconto. O erro era do teste.

## Recálculo geral (28/12)

Autorizado pelo dono em 27/12. Rodou numa cópia separada. Dano e defesa são do Path of Building, não do jogo.

| O que foi refeito | Total | Mudaram | Falhas |
|---|---|---|---|
| Builds (390 por arma e 7 de habilidade escolhida) | 397 | 87 | 0 |
| Endgame, por ascensão | 26 | 12 | 0 |
| Caminhos da campanha ao endgame | 19 | refeitos, todos fecham | 0 |

### Endgame: as 12 que mudaram

| Ascensão | Antes | Agora | Dano antes | Dano agora | Mudança | Defesa antes | Defesa agora |
|---|---|---|---|---|---|---|---|
| Oracle | Flameblast (Cajado) | Flameblast (Varinha e foco) | 3.636.539 | 3.547.803 | -2,4% | 119.328 | 144.640 |
| Shaman | Flameblast (Varinha e foco) | Flameblast (Varinha e foco) | 3.314.012 | 3.491.441 | +5,4% | 104.333 | 129.313 |
| Knight | Flameblast (Varinha e foco) | Flameblast (Varinha e foco) | 1.711.745 | 1.701.521 | -0,6% | 123.676 | 123.676 |
| Master at Arms | Flameblast (Varinha e foco) | Flameblast (Varinha e foco) | 1.846.626 | 1.912.096 | +3,5% | 128.628 | 119.051 |
| Tactician | Flameblast (Cajado) | Flameblast (Cajado) | 2.039.979 | 2.028.704 | -0,6% | 55.959 | 55.959 |
| Witchhunter | Flameblast (Varinha e foco) | Flameblast (Varinha e foco) | 2.081.675 | 2.064.522 | -0,8% | 89.986 | 89.986 |
| Acolyte of Chayula | Bonestorm (Varinha e foco) | Flameblast (Cajado) | 1.973.043 | 5.746.165 | +191,2% | 128.763 | 99.511 |
| Martial Artist | Flameblast (Cajado) | Flameblast (Cajado) | 2.743.153 | 2.900.984 | +5,8% | 94.869 | 104.003 |
| Deadeye | Flameblast (Varinha e foco) | Flameblast (Varinha e foco) | 1.678.115 | 1.669.332 | -0,5% | 90.574 | 90.574 |
| Pathfinder | Flameblast (Varinha e foco) | Flameblast (Varinha e foco) | 2.498.841 | 2.594.949 | +3,8% | 128.914 | 112.925 |
| Infiltrator | Flameblast (Varinha e foco) | Flameblast (Cajado) | 2.253.266 | 2.753.314 | +22,2% | 130.841 | 107.230 |
| Disciple of Varashta | Flameblast (Cajado) | Flameblast (Cajado) | 2.801.830 | 3.062.243 | +9,3% | 105.845 | 104.444 |

- **8 com build ou equipamento novo:** Oracle, Shaman, Master at Arms, Acolyte of Chayula, Martial Artist, Pathfinder, Infiltrator e Disciple of Varashta. Na Shaman, a build antiga voltou com equipamento melhor.
- **4 só com o número acertado:** Knight, Tactician, Witchhunter e Deadeye. É a mesma build e o mesmo equipamento, com até 0,8% menos dano, porque o estado agora conta pelo tempo.
- **Oracle:** perde 2,4% de dano e ganha 21% de defesa. A nota do conjunto sobe.

Conferência final: os 26 endgames antigos e os 26 de agora foram medidos do zero, cada um com o próprio equipamento, na mesma regra. Nenhum ficou pior que o antigo.

### Build antiga que ficou, porque rende mais

O recálculo escolhia outra, e a medição na mesma régua mostrou que a antiga ganhava:

- **Por arma (4):** Pathfinder de lança, Knight de adagas, Stormweaver de adagas e Stormweaver de espadas.
- **Endgame, a build antiga tinha saído da disputa (4):** Shaman (3.491.441 contra 2.914.942), Assassin (3.027.978 contra 2.893.374), Warbringer (2.141.209 contra 2.020.685) e Infernalist (3.674.370 contra 3.940.440, com 10% mais defesa; diferença mínima na nota).
- **Endgame, a escolha de equipamento parou num conjunto pior (5):** Gemling Legionnaire (11.632.242 contra 9.020.870), Tactician (2.028.704 contra 1.748.273), Witchhunter (2.064.522 contra 1.611.964), Deadeye (1.669.332 contra 1.360.345) e Lich (4.074.404 contra 4.033.935). As novas tinham mais defesa na maioria, mas perdiam na nota do conjunto.

As duas causas continuam no programa: aqui os resultados foram corrigidos, não a busca. Um próximo recálculo precisa da mesma conferência. Nas três com número acertado do segundo grupo, a lista de troca peça por peça ainda traz as porcentagens da conta antiga, com diferença de até 0,8%.

### Repetição da Flameblast

Ela vence nas 26. Antes vencia em 25. Em 23 das 26, a segunda habilidade fica entre 27% e 64% do dano dela. Os extremos são Gemling (13%), Master at Arms (78%) e Ritualist (91%): nas duas últimas, um erro pequeno no tempo dos estágios já troca a vencedora. A conta foi conferida à mão numa auditoria anterior, e o patch 1.0.0 tirou a recarga. O que não foi provado é o tempo de carregar os 10 estágios no jogo. Se ele for bem maior, muda o endgame de quase todas.

### Acolyte of Chayula

É a maior mudança: Comet de cajado virou Flameblast de cajado, de 132.986 para 467.005 na campanha e de 1.973.043 para 5.746.165 no endgame. Foi medida do zero duas vezes. Ela depende de 10 chamas roxas, que o Path of Building supõe por padrão. Sem elas o dano da campanha é 179.721, ainda acima da Comet sem chamas (54.525). O guia avisa.

### Trocas de habilidade nas builds por arma

- Oracle Besta: Siege Cascade virou Plasma Blast
- Oracle Maça de duas mãos: Boneshatter virou Supercharged Slam
- Oracle Lança e broquel: Spear Throw virou Explosive Spear
- Oracle Espada de duas mãos: Worldcutter virou Bloodied Blade
- Knight Maça de duas mãos: Sunder virou Supercharged Slam
- Amazon Lança e broquel: Rapid Assault virou Explosive Spear
- Ritualist Besta: Rapid Shot virou Plasma Blast
- Ritualist Maça de duas mãos: Supercharged Slam virou Rolling Slam
- Gemling Legionnaire Cetro e foco: Skeletal Sniper virou Skeletal Brute
- Tactician Bastão de combate (quarterstaff): Tempest Bell virou Gathering Storm
- Acolyte of Chayula Cajado: Comet virou Flameblast
- Acolyte of Chayula Varinha e foco: Bonestorm virou Living Bomb
- Assassin Besta: Siege Cascade virou Plasma Blast
- Chronomancer Maça de duas mãos: Supercharged Slam virou Rolling Slam

A Amazon continua de lança, como o dono pediu. Só a habilidade mudou.

### Tempo

As builds levaram cerca de 12 horas e o endgame, 3 horas. Dois consertos de velocidade foram feitos antes, com o mesmo resultado em cerca de 19 mil medidas.

Evidências: `evidencias/recalculo-397-builds.json`, `evidencias/recalculo-endgame-antigas.json`, `evidencias/recalculo-26-endgames-mesma-regra.json`.

## O que eu decidi sozinho

- Gravar as 75 listas corrigidas num arquivo à parte, sem tocar nos arquivos das builds.
- Contar carga e Rage também em parte, e não só os efeitos no inimigo.
- Ler base nova pela base conhecida de nome mais próximo, com aviso.
- Não contar joia, frasco e charm como "peça equipada" nas Affinities.
- Guardar as peças do companheiro sem inventar o dano dele.
- Manter a build antiga em quatro armas e nove endgames, porque ela ganha da nova na mesma régua.
- Aceitar menos dano por mais defesa quando a nota do conjunto sobe, como já era a regra.
- Tratar como duvidosa qualquer habilidade de número maior sem suportes, e dizer isso na tela.

## Tela conferida no navegador

**Recálculo:** a aba Endgame foi aberta nas 27 ascensões, sem erro nem texto quebrado, e lida em três: Titan, Shaman e Acolyte of Chayula. Isso foi antes da troca dos cinco endgames; essa troca foi conferida por teste e pelo app ligado de novo.

Knight com e sem escudeiro, e Titan. A peça colada do companheiro continua lá depois de recarregar. `evidencias/tela-knight.jpg` foi tirada antes da correção 6: a frase sob a habilidade já é outra. O aviso do caso 3 foi conferido por teste, não na tela. Nenhuma busca real no mercado foi feita.

## Como repetir

```
node testes/testar-leitura-completa.js
node testes/testar-atores.js
node testes/testar-conjuntos.js
node testes/testar-cobertura.js
node testes/testar-parceiras.js
node scripts/gerar-cobertura.mjs <pasta>
```

`comandos/` traz os programas das rodadas grandes. Os caminhos neles são desta máquina. Os personagens reais não estão no pacote, por privacidade: só os números, sem nome.

## Commits

- `cbc95fb` Leitura do personagem: todas as habilidades por ator, escolha por contribuição medida e requisitos no mesmo conjunto
- `95a934b` Aviso de leitura incompleta, trava das compras por dano e peças do companheiro guardadas por espaço
- `8e1182f` Trocas recomendadas conferidas em todos os conjuntos de armas
- `3233bed` Inventário de cobertura por identificador, com lacunas contadas e teste próprio
- `490d134` Regras da V4 na lista de pedidos e no guia
- `d67d3cb` Quem mata não é mais inflado por Impale sem extrator, espaço vazio recebe peça, busca do que combina com a habilidade e escolha da pessoa
- `447c6fa` Ofertas reais enxergam espaço vazio, teste da segunda via na régua certa e regras escritas
- `2dc77ba` Como jogar: só habilidade da arma da fase, maldição separada do que fica ligado, limite de maldições e quem espalha o dano; guias gerados de novo e testes antigos na regra da V4
- `97e98e4` V4: missões, peça de base nova e Affinities entram na conta; conjunto de armas sem a habilidade da frente tem conta
- `b56a13b` V4: Affinities também na conta dividida em partes
- `00bc0e4` V4: peça de base desconhecida não trava mais a leitura (99 s para 40 s)
- `2882337` V4: explicação honesta da habilidade escolhida
- `4a25b95` V4: regras da leitura completa escritas
- `4aef8e2` V4: Affinity contada sai da lista de linhas sem conta
- `326d09a` V4: ofertas de espaços diferentes não se eliminam, e testes com a vida efetiva igual à do site
- `ce54384` Affinities nos guias do zero: a joia disputa com as outras, com as linhas que servem a cada build
- `dc9ca09` Estado conta pelo tempo ligado: acaba o ganho exagerado perto do limite de crítico
- `a1c1d66` Atalho dos estados parciais volta a valer: pedido com lista vazia de joias não refaz a conta
- `5a31c34` Teste: estado sem efeito na build não custa conta a mais
- `aae0ad7` Estado que ninguém na build lê não é medido duas vezes
- `bf255b2` Recálculo geral: builds por arma, endgame, caminhos, joias e guias com as regras de agora
- `ee38ef7` Teste das Affinities simula build antiga sem a joia; recálculo escrito nos documentos
- `9cb2ae7` Endgame: cinco ascensões ficam com o equipamento anterior, que rende mais na regra de agora
