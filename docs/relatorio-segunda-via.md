# Segunda via de descoberta: piloto da Stormweaver

26/12/2026. Branch `mercado-e-migracao`, código no commit `4197b47`, só no computador (o GitHub ainda está em `d33dd48`). Nada publicado, nenhum recálculo geral. Todo dano é por segundo, contra chefe, estimado pelo Path of Building. Nada foi testado em jogo.

## 1. Veredito

A via funciona e corrigiu a campanha. No endgame ela ainda não está provada. **Recomendo não fazer o recálculo geral agora.**

- O motor antigo só levava ao endgame o que já ia bem na campanha e media cada habilidade sozinha. Isso está confirmado.
- A nova via achou sozinha Ember Fusillade com Orb of Storms, que passa a Essence Drain a partir do nível 30.
- Ela viu a interação do guia (Spark, Cast on Elemental Ailment, Comet, Call of the Brotherhood), mas não a levou adiante. O pacote foi montado porque o auditor pediu, não porque o motor escolheu.
- Montado por completo, o pacote do guia rende bem menos que Flameblast e Comet neste cálculo.

## 2. Cobertura

| Classe | Combinações de habilidade e arma | Seguiram para a conta funda | Cortes, todos com motivo | Erros |
|---|---|---|---|---|
| Stormweaver, completa | 394 | 76 | 8.661 na primeira escolha, mais 219 na final | 0 |
| Monk Invoker, 1 em cada 3 | 131 | 67 | 2.963 | 0 |
| Warrior Titan, 1 em cada 3 | 131 | 67 | 3.163 | 0 |
| Ranger Deadeye, 1 em cada 3 | 131 | 68 | 3.159 | 0 |

Cada habilidade foi cruzada com 3 gatilhos (Cast on Critical, Cast on Elemental Ailment e Elemental Invocation) e 117 itens únicos que mudam regras.

- `node PQP-Stormweaver.cjs --exigir`, o arquivo original: **continua falhando** (saída 1). Ele lê os resultados publicados, que não alterei.
- `node testes/cobertura-pacotes.cjs --exigir`, a mesma exigência lida no arquivo do piloto: passa, com 3 pacotes. Isso só prova presença.

## 3. O motor descobriu a build do guia?

Em parte. Com a Spark de cajado, ele escolheu a Comet sozinho. Entre 117 itens, o Call of the Brotherhood ficou em 2º na energia gerada: de 54,6 para 66,1 por segundo, 21% a mais. O 1º foi Painter's Servant, com 120,3.

A cota para seguir por item pede 25% a mais de energia. Não baixei a cota. A montagem completa confirmou que o corte não perdeu uma vencedora, neste cálculo.

**Aviso de método:** ajustei a via três vezes enquanto olhava este caso (a força do personagem de teste, a cota por item e a medida por energia). Por isso a Stormweaver não serve sozinha como prova.

## 4. Campanha

Mesmo cajado, nível e itens. A dupla conta 1 infusão por rajada.

| Nível | Ember + Orb of Storms | Ember sozinha | Essence Drain | Líder da lista |
|---|---|---|---|---|
| 14 | 277 | 176 | 256 | Essence Drain, por pouco, na nota que soma defesa |
| 30 | 1.250 | 685 | 1.044 | Ember + Orb of Storms |
| 44 | 3.025 | 2.456 | 2.113 | Bonestorm, 4.362 |
| 58 | 11.293 | 4.851 | 7.129 | Flameblast, 30.697 (abre no 52) |

- Lightning Warp deu mais no 44 (7.600), mas só explode inimigo quase morto. Não vale como líder.
- Custo de mana no nível 30: 38 por segundo a dupla, 2 a Essence Drain.
- A velocidade de limpeza não foi medida.

## 5. Endgame

Três investimentos: entrada (itens comuns iguais para todas), médio (melhores raros, e de único só o do pacote) e avançado (melhor item em cada peça). Spark com 1 acerto por uso.

| Build | Entrada | Médio | Avançado |
|---|---|---|---|
| Flameblast sozinha | 163 mil | **3,0 milhões** | 4,3 milhões * |
| Flameblast, Elemental Invocation, Frost Bomb | 321 mil * | 3,0 milhões * | 6,1 milhões * |
| Comet sozinha | 113 mil * | 1,1 milhão | 4,1 milhões * |
| Comet, Elemental Invocation, Frost Bomb | 270 mil * | 2,7 milhões * | **6,2 milhões** |
| Spark sem gatilho | 17 mil * | 229 mil | 298 mil * |
| Spark, gatilho e Comet, sem anel | 14 mil * | 207 mil | 940 mil |
| Spark, gatilho, Comet e anel (guia) | 12 mil * | 221 mil | 415 mil |
| Spark, gatilho, Comet e Painter's Servant | 12 mil * | 452 mil | 632 mil * |
| Spark e anel, sem gatilho | 13 mil * | 171 mil | 169 mil * |

\* Alguma resistência de elemento ficou abaixo de 75, então não cumpre a exigência. No médio falta 1 ponto. A Flameblast de 6,1 milhões tem 40, -5 e -5: esse número não vale para comparar.

### Quanto cada parte da build do guia soma, no avançado

| Situação | Dano |
|---|---|
| Completa | 415 mil |
| Mesma build, anel trocado por um raro | 258 mil |
| Mesma build, sem o gatilho | 60 mil |
| Mesma build, com 2 acertos por uso | 641 mil |

- Gatilho: 0,73 Comet por segundo, 125 de energia por segundo, 240 de energia por Comet. Reserva os 100 de Espírito.
- A Spark sem anel chegou a 940 mil por outro caminho de itens e árvore. Trocar o anel dentro da mesma build ajuda, então a diferença vem da montagem. O teto do pacote com anel não está provado.
- Estados depois da conversão, com o anel, no médio: choque 41% e congelamento presente, sem fogo. No avançado, o capacete escolhido (The Three Dragons) trocou o congelamento por fogo.

### Mana: nenhuma das líderes se sustenta sem frasco

| Build | Dano mostrado | A mana dura | Só com regeneração |
|---|---|---|---|
| Flameblast, médio | 3,0 milhões | 4 s | 734 mil |
| Comet com Elemental Invocation, avançado | 6,2 milhões | 1,6 s | 296 mil |
| Spark do guia, avançado | 415 mil | 1,5 s | 42 mil |
| Bone Blast com Elemental Invocation, médio * | 1,1 milhão | não acaba | 1,1 milhão |

A coluna mostrada é rajada, não dano sustentado. O frasco de mana não entrou na conta.

### Custo

Pelo poe.ninja, o anel, a Painter's Servant, a Ming's Heart e a Atsak's Sight custam cerca de 1 Exalted cada. O avançado passa de 450 Divine em todas, quase tudo da Mageblood (454). O preço dos raros não existe em fonte confiável, então o orçamento total não foi igualado.

## 6. Outras classes

Uma habilidade sozinha contra o melhor pacote, no investimento médio.

| Classe | Sozinha | Pacote | Melhor na nota |
|---|---|---|---|
| Invoker | Comet, 885 mil | Ember, Elemental Invocation e Comet, 940 mil | Sozinha |
| Titan | Comet, 589 mil | Comet, Cast on Elemental Ailment e Frost Bomb, 728 mil | Pacote, por pouco |
| Deadeye | Comet, 521 mil | Comet, Cast on Elemental Ailment e Frost Bomb, 509 mil | Sozinha |

A via roda em qualquer classe, mas **indica Comet para as três**. A Flameblast nem entrou nessa amostra. A busca já publicada tem o mesmo padrão: indica Flameblast para Stormweaver, Invoker, Titan e Deadeye.

Pode ser real ou pode ser vício das duas buscas. Na nova via há um suspeito claro: o personagem de teste ganha +12 níveis em todas as habilidades, e magia cresce mais com nível do que ataque de arma. Isso precisa ser investigado antes de qualquer recálculo.

## 7. O que mudou no código

- `pob/grilo-combinar.lua`: a nova via.
- `pob/grilo-via2.lua`: a entrada dela. O motor antigo está idêntico ao de antes, byte por byte.
- `otimizador/combinar.js`: conduz os passos, as cotas e os motivos de corte. Roda em prioridade baixa e espera memória livre.
- `testes/testar-descobrir.js` e `testes/cobertura-pacotes.cjs`.
- `otimizador/combina/piloto-Sorceress-Stormweaver.json`: as candidatas com `ativa`, `gatilho`, `disparada` e `anel`.
- `docs/lista-de-pedidos.md`, `docs/interacoes-a-testar.md` e `GUIA-PARA-IA.md`.

**Erro meu no caminho:** primeiro pus o modo novo dentro do motor antigo. Isso tirou o endgame dos guias da minha cópia por alguns minutos. Restaurei, separei os arquivos e criei um teste que impede repetir.

## 8. Testes

- Bateria completa: 35 arquivos, 35 passaram.
- Nova via: 32 verificações, 32 passaram. Incluem nenhuma build escrita à mão, todo corte com motivo, mesma conta com mesmo número, disparo limitado pela energia e uso separado de cada peça.

## 9. Não feito

1. Quando migrar, lista e ordem de compras que preservam atributos e resistências. Não fiz porque a vencedora ainda não está provada. Por ora, vale continuar farmando com a build atual.
2. Tempo de limpeza e chefe em movimento. O Path of Building não calcula, e os números que saíram não eram confiáveis.
3. Orçamento total igual, por falta de preço de raros.
4. Segunda largada só em 8 montagens: as três Spark com gatilho no médio e no avançado, e dois pacotes no avançado.
5. Dez gatilhos que disparam magia ficaram sem taxa calculada, e Cast on Dodge ficou fora da disputa. Todos estão em `docs/interacoes-a-testar.md`.

## 10. Defeitos achados no motor antigo, não corrigidos

- Ele supõe 3 acertos da Spark por uso. Pela regra do jogo, o teto é 2. Os números antigos da Spark estão inflados.
- Ao procurar por nome, pode pegar a Spark que um item dispara no lugar da comum. Há outros nomes repetidos.

Corrigir qualquer um dos dois exige recalcular, então espera autorização.
