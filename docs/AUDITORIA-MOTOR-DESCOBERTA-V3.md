# AUDITORIA: motor de descoberta V3

27/12/2026. Ramo local `mercado-e-migracao`.

- **Commit inicial:** `b7183e9`
- **Commit final:** `74f7764`
- **Publicado:** nada. Sem envio ao GitHub, sem junção na principal, sem versão nova e sem recálculo das 27 ascensões.

## 1. Resumo

O motor novo está pronto e testado em seis ascensões. Os maiores resultados:

| Ascensão | Mais forte em 60 s | 3 s | 30 s | 60 s | Vida efetiva | Melhor com outra habilidade (60 s) |
|---|---|---:|---:|---:|---:|---|
| Stormweaver | Flameblast + Cast on Elemental Ailment + Frost Bomb (staff) | 4.169.279 | 6.259.864 | 6.259.486 | 91.778 | Bone Blast + Spellslinger + Essence Drain (wand), 2.188.211 |
| Master at Arms | Flameblast + Elemental Invocation + Frost Bomb (staff) | 2.569.250 | 3.087.527 | 3.215.990 | 127.539 | Plasma Blast + Cast on Elemental Ailment + Frost Bomb (crossbow), 1.137.015 |
| Invoker | Flameblast + Cast on Elemental Ailment + Frost Bomb (staff) | 2.325.109 | 3.727.259 | 3.843.559 | 194.785 | Plasma Blast + Cast on Elemental Ailment + Frost Bomb (crossbow), 1.623.573 |
| Titan | Hammer of the Gods + Thundergod's Wrath + Arc (mace2) | 4.687.692 | 4.922.112 | 3.398.605 | 21.034 | Flameblast + Cast on Elemental Ailment + Frost Bomb (staff), 2.462.797 |
| Deadeye | Flameblast + Cast on Elemental Ailment + Frost Bomb (staff) | 2.223.110 | 2.897.442 | 3.009.522 | 215.524 | Snipe + Cast on Critical + Frost Bomb (bow), 2.137.419 |
| Lich | Flameblast + Elemental Invocation + Frost Bomb (staff) | 7.109.678 | 10.680.698 | 10.679.633 | 128.261 | Reap + Spellslinger + Ember Fusillade (staff), 1.888.883 |

São contas do Path of Building corrigidas por nós, com peças raras muito boas. **Nenhuma build foi testada dentro do jogo.**

**Recomendação: ainda não fazer o recálculo geral.** O que falta antes está na seção 15.

## 2. O que foi corrigido

| Defeito | Efeito antes | Conserto | Prova |
|---|---|---|---|
| Spark contava 3 acertos | Dano triplicado | Conta 1, com teto informado de 2 (uma vez por segundo, 2 s de duração) | testar-exploracao |
| Busca de gema por nome | Onze nomes têm mais de uma gema e podia vir a errada, inclusive a de item | Vale a que o jogador encaixa | testar-exploracao |
| Corte fixo de 25% de energia | Item que dava 24% sumia | Sai só quem é pior em tudo (total, disparo e energia) | testar-descobrir |
| 12 níveis fictícios de habilidade | Inflavam a comparação | Troca por equipamento e amuleto de verdade em cada contexto | testar-exploracao |
| Energia média dos gatilhos | Taxa 6,9% acima da simulação | Conta exata, com sobra perdida e reembolso | testar-energia |
| Mana ignorada | Rajada aparecia como dano contínuo | Custo da habilidade e do disparo, regeneração, roubo e frasco | testar-energia |
| **Multiplicador falso em habilidade de várias partes com gatilho** | **Até 148 vezes maior (Solar Orb)** | O fator só é medido com a habilidade certa na conta | testar-exploracao |
| Joia rara sem nenhum atributo | A árvore nunca pegava encaixe | Tabela de atributos própria e teste em todos os encaixes | testar-exploracao |
| Efeito da magia disparada contava sempre | Exposure de Cast on Block valia 100% do tempo; cobria 31% | Conta pelo tempo coberto | testar-exploracao |
| Build sem atributo para o próprio equipamento disputava | Servia até de base para orçamento | Sai da disputa e fica marcada | testar-exploracao |
| Resistências abertas nas avançadas | Reap com 13/58/13 | Etapa que fecha resistências trocando peças | conferir-v3 |
| Migração travava com 74% de resistência | Recusa sem explicação | Aceita 74% e mostra quanto dano e defesa mudam | testar-migrar-v3 |
| Conferidor contava pontos grátis da Master at Arms | 16 falsos alarmes | Reconhece os dois pontos grátis | testar-exploracao |

## 3. O multiplicador falso

Ao medir a magia disparada, o motor guardava o fator das partes da habilidade errada. Só afetava habilidades de várias partes testadas com gatilho.

| Habilidade | Ascensão | Antes | Depois | Erro |
|---|---|---:|---:|---:|
| Solar Orb (sceptre) | Titan | 794.545 | 5.379 | 147,7 vezes |
| Haemorrhage (sword1) | Titan | 380.206 | 13.741 | 27,7 vezes |
| Solar Orb (wand) | Titan | 839.762 | 35.818 | 23,4 vezes |
| Haemorrhage (sword1d) | Titan | 444.016 | 19.441 | 22,8 vezes |
| Solar Orb (staff) | Titan | 824.222 | 46.081 | 17,9 vezes |
| Solar Orb (sceptre) | Master at Arms | 798.626 | 5.536 | 144,3 vezes |
| Haemorrhage (sword1) | Master at Arms | 404.612 | 15.453 | 26,2 vezes |
| Solar Orb (wand) | Master at Arms | 850.553 | 36.799 | 23,1 vezes |
| Haemorrhage (sword1d) | Master at Arms | 481.699 | 21.963 | 21,9 vezes |
| Solar Orb (staff) | Master at Arms | 835.592 | 47.255 | 17,7 vezes |

- Refiz as buscas inteiras: o melhor resultado mudou em 48 de 377 habilidades na Master at Arms e em 47 de 377 na Titan.
- Na Stormweaver, 0 de 377. Na Invoker, 0 das 79 comparadas.
- **Os resultados da segunda via entregues em auditorias anteriores podem ter esse erro.** Não os use.
- Sobraram somas acima de 1,35 vez a base em três casos: Plasma Blast com Frost Bomb (1,53), que se explica por Exposure mais Shock; e Dark Effigy e Soul Extraction com Essence Drain (1,4 a 2,0), que contam o Decay como constante. Nenhuma das duas últimas chegou à final.

## 4. Energia dos gatilhos

Caso pedido: Spark com Cast on Elemental Ailment, Comet e Call of the Brotherhood. 125 de energia por segundo, 240 de custo.

**De onde vem o reembolso.** Cada disparo tem chance r (aqui 60%) de devolver metade da energia. O custo de um ciclo é 240 com chance 1 − r, ou 120 com chance r.

**Fórmulas**
- Conta média (Path of Building): taxa = eventos por segundo ÷ [ (1 − r) × C/e + r × (C/2)/e ].
- Conta exata: E(x) = 1 + Σ pᵢ × E(x − eᵢ), com E(x ≤ 0) = 0. Taxa = eventos por segundo ÷ [ (1 − r) × E(C) + r × E(C/2) ].
- pᵢ é a chance de cada evento (choque, queima, gelo) e eᵢ a energia dele. A sobra acima do custo se perde, menos nas Invocations.
- Teto: a taxa nunca passa de 1 ÷ recarga.

**O que há nas linhas 494 a 526 e 559.** O Path of Building sorteia, para cada disparo, devolver metade da energia. Nas Invocations sorteia também gastar só metade; se as duas acontecem, economiza três quartos. A taxa final é o menor valor entre energia e recarga. O próprio código arredonda para eventos inteiros, mas desliga isso no Cast on Elemental Ailment, porque os eventos têm tamanhos diferentes. Daí vem o exagero.

**Inconsistência confirmada na nossa `taxaReal`.** Com o gatilho preso na recarga, ela dividia energia por custo cheio e **esquecia o reembolso**. Fora desse caso, aceitava a taxa média sem descontar a sobra. As duas partes agora usam a conta exata. A `CalcTriggers.lua` não foi alterada.

| Conta | Comet por segundo |
|---|---:|
| Path of Building | 0,7302 |
| Fórmula média refeita por nós | 0,7310 |
| **Conta exata do motor** | **0,6709** |
| Simulação independente | 0,683 |
| Sem reembolso | perto de 0,49 |
| 125 ÷ 240 | 0,521 |

**O valor certo não é 0,521.** Essa divisão ignora o reembolso, que sobe a taxa, e a sobra perdida, que desce. O resultado fica entre 0,67 e 0,68. O Path of Building exagera de 7% a 9%.

O pacote de Spark, em 30 s: 415.057 de rajada, 120.372 com a mana e **112.009** com a energia exata.

## 5. Quanto o gatilho rende

Medi cada build pronta com e sem a magia disparada. Em 41 builds avançadas com gatilho, **29 ganham menos de 2%** com ele.

Exceções:

- Titan, Flameblast + Cast on Elemental Ailment + Frost Bomb (staff): 25,9%
- Invoker, Flameblast + Elemental Invocation + Frost Bomb (staff): 21,3%
- Deadeye, Flameblast + Elemental Invocation + Frost Bomb (staff): 15,6%
- Master at Arms, Flameblast + Elemental Invocation + Frost Bomb (staff): 14,4%
- Master at Arms, Flameblast + Cast on Elemental Ailment + Frost Bomb (wand): 10,1%
- Deadeye, Flameblast + Cast on Elemental Ailment + Frost Bomb (staff): 10,1%
- Invoker, Plasma Blast + Cast on Elemental Ailment + Frost Bomb (crossbow): 10,1%
- Master at Arms, Plasma Blast + Cast on Elemental Ailment + Frost Bomb (crossbow): 9,8%
- Titan, Flameblast + Elemental Invocation + Frost Bomb (staff): 9,5%
- Stormweaver, Spear of Solaris + Cast on Elemental Ailment + Frost Bomb (spear): 8,8%
- Invoker, Plasma Blast + Elemental Invocation + Frost Bomb (crossbow): 8,4%
- Deadeye, Plasma Blast + Cast on Elemental Ailment + Frost Bomb (crossbow): 7,3%

Ou seja: na maioria das builds prontas o gatilho é quase enfeite. A ficha avisa quando ele pode ficar de fora. A montagem não refaz a escolha da magia disparada no fim.

## 6. Bone Blast com Elemental Invocation

- O 1,1 milhão antigo **não era válido**: usava um cajado que não dá a habilidade.
- Versão que funciona (varinha, joias, resistências fechadas): 3 s 1.443.155, 10 s 1.496.473, 30 s 1.502.956, **60 s 1.489.019**. Vida efetiva 115.017.
- Sem as peças especiais: 858.831 em 60 s. Com peças de entrada: 74.076.
- É sustentável, porque a Bone Blast não gasta mana. Quase todo o dano é dela, não da Comet.

## 7. Busca em etapas contra busca completa

Catorze peças por habilidade, todas as combinações de até três, com o motor já consertado:

| Ascensão | Habilidade | Completa | Tempo | Etapas | Tempo | Perda |
|---|---|---:|---:|---:|---:|---:|
| Deadeye | Bonestorm (wand) | 349 | 52,4 s | 128 | 4,3 s | 0,00% |
| Deadeye | Skeletal Sniper (sceptre) | 359 | 28,3 s | 115 | 1,8 s | 0,00% |
| Deadeye | Seismic Cry (mace2) | 442 | 61,2 s | 175 | 5,7 s | 0,00% |
| Deadeye | Reap (staff) | 373 | 57,2 s | 109 | 2,9 s | 0,00% |
| Invoker | Plasma Blast (crossbow) | 301 | 66,6 s | 68 | 5,4 s | 0,00% |
| Invoker | Eye of Winter (staff) | 382 | 48,2 s | 124 | 3,6 s | 0,00% |
| Invoker | Tempest Bell (quarterstaff) | 428 | 76,6 s | 133 | 5,0 s | 1,19% |
| Invoker | Flameblast (staff) | 349 | 66,4 s | 89 | 4,6 s | 0,00% |
| Titan | Hammer of the Gods (mace2) | 452 | 65,1 s | 163 | 8,3 s | 0,00% |
| Titan | Snipe (bow) | 439 | 69,8 s | 143 | 6,1 s | 0,00% |
| Titan | Spear of Solaris (spear) | 419 | 67,9 s | 185 | 6,2 s | 0,00% |
| Titan | Bone Blast (wand) | 382 | 40,3 s | 140 | 5,4 s | 0,00% |

Achou a melhor em 11 de 12. Fez 3,0 vezes menos contas e foi 11,8 vezes mais rápida.

**Limite da prova:** vale para grupos pequenos e até três peças. Não prova a busca inteira nem a montagem final.

## 8. Seis ascensões

Regras congeladas no commit `9877ea8`, antes da validação. **Depois disso houve consertos**, iguais para as seis: joias, resistências, multiplicador falso, tempo de efeito e atributo. Eles nasceram de defeitos vistos nos próprios pilotos, então a validação não é totalmente cega.

- 96 builds montadas, 10 inválidas por falta de atributo, todas marcadas.
- 5 avançadas ainda têm alguma resistência de elemento abaixo de 74%.
- Negrito: ninguém é melhor em todas as medidas ao mesmo tempo.
- "Entrada" usa peças simples e quase sempre tem resistência aberta. **Não é build pronta para mapa.**
- CoEA é Cast on Elemental Ailment; E. Invocation é Elemental Invocation.

### Stormweaver

| Build | Invest. | 3 s | 10 s | 30 s | 60 s | Limpeza | Vida efetiva | Vel. | Resistências | Gatilho rende |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|---:|
| **Flameblast + CoEA + Frost Bomb (staff)** | avançada | 4.169.279 | 6.258.600 | 6.259.864 | 6.259.486 | 7.153.534 | 91.778 | 0.998 | 80/80/80/27 | 0,2% |
| **Flameblast + E. Invocation + Frost Bomb (staff)** | avançada | 3.803.547 | 5.709.268 | 5.710.458 | 5.900.606 | 6.400.089 | 183.340 | 0.998 | 82/82/82/44 | 0,2% |
| Bone Blast + Spellslinger + Essence Drain (wand) | avançada | 2.027.519 | 2.173.080 | 2.173.719 | 2.188.211 | 2.297.292 | 179.732 | 0.989 | 80/80/80/27 | 1,1% |
| Reap + Spellslinger + Essence Drain (staff) | avançada | 1.325.516 | 1.590.936 | 1.635.344 | 1.635.446 | 2.210.941 | 118.196 | 0.978 | 75/75/75/54 | 0,5% |
| **Hammer of the Gods + Fire Spell on Hit + Firestorm (mace2)** | avançada | 1.102.930 | 1.325.899 | 1.381.703 | 1.215.960 | 1.131.715 | 40.976 | 1.009 | 75/75/75/5 | 0,4% |
| Snipe (bow) | avançada | 1.202.332 | 1.262.448 | 1.262.448 | 991.924 | 1.191.863 | 66.213 | 0.988 | 75/75/75/5 | - |
| **Skeletal Sniper (sceptre)** | avançada | 290.262 | 391.854 | 420.881 | 428.137 | 435.394 | 111.463 | 1.133 | 75/75/75/75 | - |
| **Flameblast + CoEA + Frost Bomb (staff)** | entrada | 220.694 | 266.546 | 311.325 | 311.490 | 306.597 | 8.428 | 1.2 | 30/-10/30/60 | 2,0% |
| **Flameblast + E. Invocation + Frost Bomb (staff)** | entrada | 158.279 | 190.923 | 223.171 | 223.072 | 357.421 | 17.592 | 1.2 | 53/33/73/60 | 23,8% |
| **Reap + Spellslinger + Essence Drain (staff)** | entrada | 110.365 | 132.662 | 132.918 | 132.982 | 181.149 | 7.457 | 1.216 | 50/-10/30/73 | 3,6% |
| Skeletal Sniper (sceptre) | entrada | 90.077 | 121.604 | 130.612 | 132.864 | 135.116 | 13.354 | 1.133 | 30/75/45/40 | - |
| **Bone Blast + Spellslinger + Essence Drain (wand)** | entrada | 82.880 | 85.060 | 85.230 | 86.066 | 80.326 | 10.889 | 1.258 | 25/-15/25/73 | 5,3% |
| Spear of Solaris + CoEA + Frost Bomb (spear) | avançada | 0 | 0 | 80.595 | 100.743 | 128.945 | 106.446 | 0.96 | 82/82/82/54 | 8,8% |
| **Spear of Solaris + CoEA + Frost Bomb (spear)** | entrada | 0 | 0 | 13.721 | 17.151 | 23.694 | 15.795 | 1.219 | 33/33/73/40 | 15,7% |
| Hammer of the Gods + Fire Spell on Hit + Firestorm (mace2) (INVÁLIDA, faltam 9 de atributo) | entrada | 381.457 | 574.631 | 652.545 | 595.139 | 647.348 | 7.343 | 1.242 | -12/23/28/40 | 0,7% |
| Snipe (bow) (INVÁLIDA, faltam 18 de atributo) | entrada | 147.670 | 177.204 | 184.588 | 132.903 | 170.920 | 6.567 | 1.226 | 20/20/25/65 | - |

Do zero: nível 4 Chaos Bolt (36), nível 9 Chaos Bolt (92), nível 16 Chaos Bolt (191), nível 28 Chaos Bolt (623), nível 40 Chaos Bolt (1.270), nível 50 Chaos Bolt (3.092), nível 58 Flameblast (30.698), nível 65 Flameblast (44.089).

| Migração | Dano | Defesa | Usar já | Juntar antes | Pontos devolvidos | Segura |
|---|---|---|---:|---:|---:|---|
| Flameblast + CoEA + Frost Bomb (staff) (entrada) para Flameblast + CoEA + Frost Bomb (staff) | 314.397 para 6.369.479 | 8.428 para 91.778 | 5 | 0 | 78+0 | sim |
| Flameblast + E. Invocation + Frost Bomb (staff) (entrada) para Flameblast + E. Invocation + Frost Bomb (staff) | 227.769 para 6.026.955 | 17.592 para 183.340 | 2 | 3: Ravenous Staff, Solar Amulet, Grip of Kulemak | 82+4 | sim |
| Bone Blast + Spellslinger + Essence Drain (wand) (avancado) para Flameblast + CoEA + Frost Bomb (staff) | 2.191.238 para 6.369.479 | 179.732 para 91.778 | 0 | 0 | 70+4 | NÃO: dano muda +191% e defesa muda -49%. Só troque se aceitar essa perda |
| Bone Blast + Spellslinger + Essence Drain (wand) (entrada) para Bone Blast + Spellslinger + Essence Drain (wand) | 86.267 para 2.191.238 | 10.889 para 179.732 | 3 | 2: Tasalian Focus, Grip of Kulemak | 84+4 | sim |

Orçamento a partir de o-2-entrada.json (base 314.397 de dano, 8.428 de defesa, resistências 30/-10/30/60):

| Limite (Divine) | Gasto | Dano | Defesa | Resistências | Peças |
|---|---:|---:|---:|---|---|
| 1 | 0,065 | 243.067 | 23.268 | 70/70/70/20 | Silks of Veneration, Ventor's Gamble, Nightscale, Perfidy, Meginord's Girdle, Scold's Bridle |
| 5 | 0,065 | 243.067 | 23.268 | 70/70/70/20 | as mesmas |
| 10 | 0,065 | 243.067 | 23.268 | 70/70/70/20 | as mesmas |
| 25 | 0,065 | 243.067 | 23.268 | 70/70/70/20 | as mesmas |
| 50 | 49,265 | 421.893 | 22.324 | 75/75/75/0 | Silks of Veneration, Ventor's Gamble, Nightscale, Perfidy, Meginord's Girdle, Scold's Bridle, Kalandra's Touch, Fireflower |
| 100 | 49,265 | 421.893 | 22.324 | 75/75/75/0 | as mesmas |
| ilimitado | 49,265 | 421.893 | 22.324 | 75/75/75/0 | as mesmas |

Barradas: Mageblood (454 Div, daria +13,5%): resistência a raio cai para 40%; Yoke of Suffering (0,076 Div, daria +6,9%): resistência a raio cai para 55%; The Taming (3,6 Div, daria +5,9%): resistência a fogo cai para 70%; Atziri's Disdain (0,003 Div, daria +0,0%): faltam 3 de Inteligência.

Orçamento a partir de o-5-entrada.json (base 227.769 de dano, 17.592 de defesa, resistências 53/33/73/60):

| Limite (Divine) | Gasto | Dano | Defesa | Resistências | Peças |
|---|---:|---:|---:|---|---|
| 1 | 0,131 | 232.190 | 33.380 | 75/74/75/0 | Perfidy, Ventor's Gamble, Serpent's Egg, Berek's Pass, Goregirdle, Stone of Lazhwar |
| 5 | 0,131 | 232.190 | 33.380 | 75/74/75/0 | as mesmas |
| 10 | 0,131 | 232.190 | 33.380 | 75/74/75/0 | as mesmas |
| 25 | 0,131 | 232.190 | 33.380 | 75/74/75/0 | as mesmas |
| 50 | 0,131 | 232.190 | 33.380 | 75/74/75/0 | as mesmas |
| 100 | 0,131 | 232.190 | 33.380 | 75/74/75/0 | as mesmas |
| ilimitado | 460,827 | 442.682 | 36.252 | 75/75/75/45 | Perfidy, Ventor's Gamble, Serpent's Egg, Berek's Pass, Goregirdle, Stone of Lazhwar, Mageblood, Eshtera's Path, Fireflower, The Taming |

Barradas: Yoke of Suffering (0,076 Div, daria +23,2%): faltam 62 de Inteligência; Xoph's Blood (0,12 Div, daria +16,1%): faltam 46 de Inteligência; Stone of Lazhwar (0,002 Div, daria +8,5%): faltam 46 de Inteligência; Eventide Petals (0,04 Div, daria +6,5%): faltam 24 de Inteligência.

Segunda arma (Flameblast): Comet limpa 321.474, 4% da principal. Não vale trocar.

Segunda arma (Flameblast): nenhuma cabe nos atributos. Não vale trocar.

Joia que solta pontos: melhor caso +10,8% estimado (The Winter Owl, Bond of the Viper).

Joia que solta pontos: melhor caso +11,6% estimado (Lasting Toxins, Crippling Toxins).

### Master at Arms

| Build | Invest. | 3 s | 10 s | 30 s | 60 s | Limpeza | Vida efetiva | Vel. | Resistências | Gatilho rende |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|---:|
| **Flameblast + E. Invocation + Frost Bomb (staff)** | avançada | 2.569.250 | 3.086.421 | 3.087.527 | 3.215.990 | 5.353.821 | 127.539 | 0.989 | 82/82/82/35 | 14,4% |
| **Flameblast + CoEA + Frost Bomb (wand)** | avançada | 1.641.989 | 1.975.356 | 2.141.211 | 2.141.472 | 3.445.190 | 320.074 | 0.96 | 82/82/82/13 | 10,1% |
| **Plasma Blast + CoEA + Frost Bomb (crossbow)** | avançada | 649.410 | 974.482 | 1.104.484 | 1.137.015 | 1.540.773 | 157.297 | 0.989 | 82/82/82/13 | 9,8% |
| Snipe + Cast on Block + Frost Bomb (bow) | avançada | 436.212 | 785.183 | 785.189 | 610.704 | 779.796 | 104.616 | 0.95 | 75/75/75/0 | 0,0% |
| Hammer of the Gods + Thundergod's Wrath + Arc (mace2) | avançada | 517.697 | 621.343 | 621.379 | 647.277 | 567.328 | 134.588 | 0.97 | 75/75/75/0 | 0,0% |
| Reap + Spellslinger + Essence Drain (staff) | avançada | 450.164 | 540.379 | 555.516 | 555.577 | 952.144 | 110.565 | 0.96 | 82/82/82/27 | 0,8% |
| Hammer of the Gods + Fire Spell on Hit + Firestorm (mace2) | avançada | 355.325 | 376.235 | 396.098 | 405.505 | 212.276 | 51.155 | 0.97 | 75/75/75/0 | 1,5% |
| **Skeletal Sniper + Cast on Block + Comet (sceptre)** | avançada | 149.475 | 201.791 | 216.738 | 220.476 | 224.225 | 277.672 | 1.162 | 75/75/75/75 | 0,0% |
| **Snipe + Cast on Block + Frost Bomb (bow)** | entrada | 185.820 | 167.279 | 185.924 | 130.151 | 149.382 | 9.903 | 1.226 | -10/30/72/40 | 0,4% |
| **Flameblast + E. Invocation + Frost Bomb (staff)** | entrada | 0 | 98.797 | 98.797 | 104.250 | 176.211 | 13.050 | 1.229 | 33/-7/33/68 | 26,3% |
| **Flameblast + CoEA + Frost Bomb (wand)** | entrada | 0 | 75.203 | 75.387 | 75.479 | 79.369 | 23.259 | 1.2 | 25/-15/25/60 | 1,1% |
| Skeletal Sniper + Cast on Block + Comet (sceptre) | entrada | 45.915 | 61.988 | 66.633 | 67.793 | 68.984 | 21.913 | 1.133 | 18/75/53/48 | 0,1% |
| **Reap + Spellslinger + Essence Drain (staff)** | entrada | 45.438 | 61.487 | 61.817 | 61.900 | 83.960 | 17.664 | 1.229 | 25/-15/25/60 | 7,8% |
| **Plasma Blast + CoEA + Frost Bomb (crossbow)** | entrada | 40.315 | 36.401 | 44.496 | 46.531 | 70.931 | 16.533 | 1.267 | -2/38/78/61 | 16,1% |
| Hammer of the Gods + Fire Spell on Hit + Firestorm (mace2) (INVÁLIDA, faltam 45 de atributo) | entrada | 644.882 | 970.497 | 1.037.101 | 1.069.874 | 1.074.031 | 5.106 | 1.213 | -20/20/25/40 | 0,5% |
| Hammer of the Gods + Thundergod's Wrath + Arc (mace2) (INVÁLIDA, faltam 21 de atributo) | entrada | 332.982 | 600.643 | 600.643 | 617.292 | 323.974 | 10.354 | 1.242 | -2/40/75/48 | 0,2% |

Do zero: nível 4 Explosive Spear (30), nível 9 Explosive Spear (96), nível 16 Explosive Spear (430), nível 28 Explosive Spear (1.589), nível 40 Explosive Spear (6.981), nível 50 Explosive Spear (13.609), nível 58 Explosive Spear (25.148), nível 65 Explosive Spear (35.116).

| Migração | Dano | Defesa | Usar já | Juntar antes | Pontos devolvidos | Segura |
|---|---|---|---:|---:|---:|---|
| Flameblast + E. Invocation + Frost Bomb (staff) (entrada) para Flameblast + E. Invocation + Frost Bomb (staff) | 109.996 para 3.287.864 | 13.050 para 127.539 | 3 | 0 | 47+0 | sim |
| Flameblast + CoEA + Frost Bomb (wand) (entrada) para Flameblast + CoEA + Frost Bomb (wand) | 79.185 para 2.170.822 | 23.259 para 320.074 | 2 | 2: Tasalian Focus, Grip of Kulemak | 105+0 | sim |
| Snipe + Cast on Block + Frost Bomb (bow) (entrada) para Flameblast + E. Invocation + Frost Bomb (staff) | 194.674 para 3.287.864 | 9.903 para 127.539 | 2 | 4: Ravenous Staff, Doedre's Tenure, Corona Amulet, Grip of Kulemak | 96+0 | sim |
| Plasma Blast + CoEA + Frost Bomb (crossbow) (avancado) para Flameblast + E. Invocation + Frost Bomb (staff) | 1.158.107 para 3.287.864 | 157.297 para 127.539 | 0 | 7: Ravenous Staff, Doedre's Tenure, Blacksteel Sabatons, Mageblood, Corona Amulet, Grip of Kulemak, Biostatic Ring | 58+0 | sim |
| Plasma Blast + CoEA + Frost Bomb (crossbow) (entrada) para Plasma Blast + CoEA + Frost Bomb (crossbow) | 47.746 para 1.158.107 | 16.533 para 157.297 | 2 | 3: Polished Bracers, Silk Slippers, Grip of Kulemak | 84+0 | sim |

Orçamento a partir de o-2-entrada.json (base 109.996 de dano, 13.050 de defesa, resistências 33/-7/33/68):

| Limite (Divine) | Gasto | Dano | Defesa | Resistências | Peças |
|---|---:|---:|---:|---|---|
| 1 | 0,241 | 86.585 | 125.981 | 74/75/73/8 | Perfidy, Maligaro's Virtuosity, Ventor's Gamble, Goregirdle, Decree of Acuity, Meginord's Girdle, Berek's Pass |
| 5 | 0,241 | 86.585 | 125.981 | 74/75/73/8 | as mesmas |
| 10 | 0,241 | 86.585 | 125.981 | 74/75/73/8 | as mesmas |
| 25 | 0,241 | 86.585 | 125.981 | 74/75/73/8 | as mesmas |
| 50 | 0,241 | 86.585 | 125.981 | 74/75/73/8 | as mesmas |
| 100 | 0,241 | 86.585 | 125.981 | 74/75/73/8 | as mesmas |
| ilimitado | 454,438 | 119.147 | 142.033 | 75/75/75/53 | Perfidy, Maligaro's Virtuosity, Ventor's Gamble, Goregirdle, Decree of Acuity, Meginord's Girdle, Berek's Pass, Mageblood, Fireflower, Hand of Wisdom and Action |

Barradas: Maligaro's Virtuosity (0,08 Div, daria +42,3%): faltam 25 de Inteligência; Blackflame (0,04 Div, daria +37,0%): resistência a fogo cai para 43%, resistência a frio cai para 38%; Snakebite (0,011 Div, daria +22,7%): faltam 45 de Inteligência; Xoph's Blood (0,12 Div, daria +18,7%): faltam 45 de Inteligência.

Orçamento a partir de o-7-entrada.json (base 194.674 de dano, 9.903 de defesa, resistências -10/30/72/40):

| Limite (Divine) | Gasto | Dano | Defesa | Resistências | Peças |
|---|---:|---:|---:|---|---|
| 1 | 0,232 | 85.414 | 101.717 | 30/35/75/0 | Perfidy, Murkshaft, Decree of Acuity, Ryslatha's Coil, Ventor's Gamble, Ironbound |
| 5 | 1,231 | 85.414 | 120.455 | 30/35/75/0 | Perfidy, Murkshaft, Decree of Acuity, Ryslatha's Coil, Ventor's Gamble, Ironbound, Astramentis |
| 10 | 1,231 | 85.414 | 120.455 | 30/35/75/0 | as mesmas |
| 25 | 1,231 | 85.414 | 120.455 | 30/35/75/0 | as mesmas |
| 50 | 1,231 | 85.414 | 120.455 | 30/35/75/0 | as mesmas |
| 100 | 1,231 | 85.414 | 120.455 | 30/35/75/0 | as mesmas |
| ilimitado | 1,231 | 85.414 | 120.455 | 30/35/75/0 | as mesmas |

Barradas: Venopuncture (0,003 Div, daria +61,1%): resistência a fogo cai para 35%, resistência a frio cai para 40%; Icefang Orbit (0,003 Div, daria +45,4%): resistência a fogo cai para 35%, resistência a frio cai para 40%; Kalandra's Touch (49 Div, daria +45,4%): resistência a fogo cai para 35%, resistência a frio cai para 40%; Voltaxic Rift (0,04 Div, daria +41,0%): .

Segunda arma (Flameblast): nenhuma cabe nos atributos. Não vale trocar.

Segunda arma (Flameblast): Comet limpa 370.415, 11% da principal. Não vale trocar.

Joia que solta pontos: melhor caso +7,3% estimado (Alchemical Oil, Stopping Power).

Joia que solta pontos: melhor caso +9,3% estimado (Lasting Toxins, Crippling Toxins, Flashy Parrying).

### Invoker

| Build | Invest. | 3 s | 10 s | 30 s | 60 s | Limpeza | Vida efetiva | Vel. | Resistências | Gatilho rende |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|---:|
| **Flameblast + CoEA + Frost Bomb (staff)** | avançada | 2.325.109 | 3.493.030 | 3.727.259 | 3.843.559 | 4.244.759 | 194.785 | 1.027 | 80/80/80/40 | 0,4% |
| **Flameblast + E. Invocation + Frost Bomb (staff)** | avançada | 2.543.650 | 3.055.381 | 3.565.556 | 3.565.596 | 6.304.432 | 111.043 | 0.998 | 82/82/82/27 | 21,3% |
| **Plasma Blast + CoEA + Frost Bomb (crossbow)** | avançada | 1.202.519 | 1.443.154 | 1.563.433 | 1.623.573 | 2.452.750 | 132.378 | 1.046 | 82/82/82/40 | 10,1% |
| Hammer of the Gods + Fire Spell on Hit + Ember Fusillade (mace2) | avançada | 1.341.138 | 1.408.197 | 1.542.323 | 1.575.847 | 1.423.718 | 38.527 | 1.019 | 75/75/70/5 | 0,8% |
| Snipe + Cast on Critical + Frost Bomb (bow) | avançada | 959.095 | 1.294.967 | 1.343.034 | 927.060 | 1.164.102 | 39.730 | 1.038 | 51/51/51/5 | 0,1% |
| **Plasma Blast + E. Invocation + Frost Bomb (crossbow)** | avançada | 691.902 | 1.246.182 | 1.315.232 | 1.315.232 | 1.912.684 | 274.287 | 0.989 | 82/82/82/54 | 8,4% |
| Hammer of the Gods + Thundergod's Wrath + Arc (mace2) | avançada | 586.331 | 615.908 | 615.936 | 615.944 | 525.782 | 98.295 | 1.009 | 75/75/75/0 | 0,1% |
| **Skeletal Sniper (sceptre)** | avançada | 340.408 | 459.551 | 493.592 | 502.102 | 510.613 | 121.672 | 1.2 | 75/75/75/59 | - |
| **Flameblast + CoEA + Frost Bomb (staff)** | entrada | 146.717 | 132.810 | 162.650 | 162.764 | 229.872 | 10.036 | 1.267 | 30/-10/30/60 | 20,9% |
| Snipe + Cast on Critical + Frost Bomb (bow) | entrada | 90.649 | 108.779 | 113.315 | 76.285 | 121.737 | 7.780 | 1.251 | -15/20/25/40 | 0,6% |
| **Flameblast + E. Invocation + Frost Bomb (staff)** | entrada | 77.646 | 70.790 | 86.333 | 86.470 | 129.264 | 18.391 | 1.248 | 30/30/70/82 | 22,2% |
| Plasma Blast + CoEA + Frost Bomb (crossbow) | entrada | 38.837 | 46.726 | 46.791 | 48.759 | 67.321 | 14.720 | 1.238 | 28/43/78/53 | 12,3% |
| **Skeletal Sniper (sceptre)** | entrada | 30.068 | 40.591 | 43.598 | 44.350 | 45.101 | 27.983 | 1.203 | -5/70/46/66 | - |
| **Plasma Blast + E. Invocation + Frost Bomb (crossbow)** | entrada | 34.107 | 30.743 | 37.620 | 39.356 | 51.159 | 18.416 | 1.238 | 46/46/81/60 | 11,4% |
| Hammer of the Gods + Thundergod's Wrath + Arc (mace2) (INVÁLIDA, faltam 17 de atributo) | entrada | 707.874 | 638.329 | 709.434 | 585.333 | 662.411 | 7.282 | 1.242 | -5/30/70/45 | 0,2% |
| Hammer of the Gods + Fire Spell on Hit + Ember Fusillade (mace2) (INVÁLIDA, faltam 39 de atributo) | entrada | 309.531 | 371.807 | 387.378 | 294.408 | 359.582 | 8.271 | 1.251 | -15/20/25/45 | 1,0% |

Do zero: nível 4 Explosive Spear (31), nível 9 Explosive Spear (77), nível 16 Explosive Spear (358), nível 28 Explosive Spear (1.547), nível 40 Explosive Spear (4.432), nível 50 Explosive Spear (8.634), nível 58 Explosive Spear (15.504), nível 65 Explosive Spear (23.524).

| Migração | Dano | Defesa | Usar já | Juntar antes | Pontos devolvidos | Segura |
|---|---|---|---:|---:|---:|---|
| Flameblast + CoEA + Frost Bomb (staff) (entrada) para Flameblast + CoEA + Frost Bomb (staff) | 166.667 para 3.929.277 | 10.036 para 194.785 | 4 | 0 | 88+2 | sim |
| Flameblast + E. Invocation + Frost Bomb (staff) (entrada) para Flameblast + E. Invocation + Frost Bomb (staff) | 89.997 para 3.659.499 | 18.391 para 111.043 | 4 | 2: Polished Bracers, Zaida's Longevity | 86+4 | sim |
| Plasma Blast + CoEA + Frost Bomb (crossbow) (avancado) para Flameblast + CoEA + Frost Bomb (staff) | 1.635.607 para 3.929.277 | 132.378 para 194.785 | 0 | 1: Ravenous Staff | 90+4 | sim |
| Plasma Blast + CoEA + Frost Bomb (crossbow) (entrada) para Plasma Blast + CoEA + Frost Bomb (crossbow) | 50.683 para 1.635.607 | 14.720 para 132.378 | 4 | 0 | 81+3 | sim |

Orçamento a partir de o-2-entrada.json (base 166.667 de dano, 10.036 de defesa, resistências 30/-10/30/60):

| Limite (Divine) | Gasto | Dano | Defesa | Resistências | Peças |
|---|---:|---:|---:|---|---|
| 1 | 0,23 | 167.898 | 32.688 | 75/75/75/0 | Silks of Veneration, Mind of the Council, Ventor's Gamble, Yoke of Suffering, Nightscale, Perfidy, Berek's Pass, Goregirdle |
| 5 | 3,738 | 203.020 | 31.197 | 75/70/75/25 | Silks of Veneration, Mind of the Council, Ventor's Gamble, Yoke of Suffering, Nightscale, Perfidy, The Taming, Scold's Bridle |
| 10 | 3,738 | 203.020 | 31.197 | 75/70/75/25 | as mesmas |
| 25 | 3,738 | 203.020 | 31.197 | 75/70/75/25 | as mesmas |
| 50 | 3,738 | 203.020 | 31.197 | 75/70/75/25 | as mesmas |
| 100 | 3,738 | 203.020 | 31.197 | 75/70/75/25 | as mesmas |
| ilimitado | 506,835 | 330.602 | 34.295 | 75/75/75/45 | Silks of Veneration, Mind of the Council, Ventor's Gamble, Yoke of Suffering, Nightscale, Perfidy, The Taming, Scold's Bridle, Mageblood, Fireflower, Kalandra's Touch |

Barradas: Yoke of Suffering (0,076 Div, daria +26,9%): resistência a raio cai para 55%; Snakepit (0,019 Div, daria +19,0%): resistência a fogo cai para 70%, resistência a frio cai para 60%, resistência a raio cai para 70%; Hinekora's Sight (0,019 Div, daria +0,0%): resistência a raio cai para 25%.

Orçamento a partir de o-8-entrada.json (base 117.100 de dano, 7.780 de defesa, resistências -15/20/25/40):

| Limite (Divine) | Gasto | Dano | Defesa | Resistências | Peças |
|---|---:|---:|---:|---|---|
| 1 | 0,096 | 87.269 | 34.532 | 55/55/75/0 | Perfidy, Carnage Heart, Rearguard, Ventor's Gamble, Atziri's Disdain, Soul Tether, Ryslatha's Coil, Vestige of Darkness |
| 5 | 0,096 | 87.269 | 34.532 | 55/55/75/0 | as mesmas |
| 10 | 0,096 | 87.269 | 34.532 | 55/55/75/0 | as mesmas |
| 25 | 0,096 | 87.269 | 34.532 | 55/55/75/0 | as mesmas |
| 50 | 0,096 | 87.269 | 34.532 | 55/55/75/0 | as mesmas |
| 100 | 0,096 | 87.269 | 34.532 | 55/55/75/0 | as mesmas |
| ilimitado | 454,122 | 78.904 | 64.787 | 75/75/75/45 | Perfidy, Carnage Heart, Rearguard, Ventor's Gamble, Atziri's Disdain, Soul Tether, Ryslatha's Coil, Vestige of Darkness, Mageblood, Hinekora's Sight, Berek's Pass |

Barradas: Ryslatha's Coil (0,027 Div, daria +16,2%): faltam 15 de Inteligência; Ingenuity (0,006 Div, daria +7,3%): faltam 15 de Inteligência; Mind of the Council (0,022 Div, daria +5,1%): faltam 15 de Inteligência; Xoph's Blood (0,12 Div, daria +0,0%): faltam 26 de Inteligência, resistência a frio cai para 35%.

Segunda arma (Flameblast): Comet limpa 201.854, 5% da principal. Não vale trocar.

Segunda arma (Flameblast): nenhuma cabe nos atributos. Não vale trocar.

Joia que solta pontos: melhor caso +9,0% estimado (Lasting Toxins, Crippling Toxins).

Joia que solta pontos: melhor caso +3,7% estimado (Cremation).

### Titan

| Build | Invest. | 3 s | 10 s | 30 s | 60 s | Limpeza | Vida efetiva | Vel. | Resistências | Gatilho rende |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|---:|
| **Hammer of the Gods + Thundergod's Wrath + Arc (mace2)** | avançada | 4.687.692 | 4.922.064 | 4.922.112 | 3.398.605 | 4.792.151 | 21.034 | 0.97 | 74/75/82/54 | 0,0% |
| **Hammer of the Gods + Fire Spell on Hit + Firestorm (mace2)** | avançada | 3.140.739 | 3.297.563 | 3.298.302 | 2.434.545 | 3.389.772 | 26.433 | 1.261 | 75/75/75/0 | 0,3% |
| **Flameblast + CoEA + Frost Bomb (staff)** | avançada | 1.821.949 | 2.188.449 | 2.371.347 | 2.462.797 | 4.226.020 | 155.739 | 0.96 | 80/80/80/54 | 25,9% |
| **Snipe + Cast on Critical + Frost Bomb (bow)** | avançada | 1.177.882 | 1.236.790 | 1.281.356 | 833.874 | 1.195.502 | 102.020 | 0.97 | 74/34/34/27 | 0,0% |
| Hammer of the Gods + Thundergod's Wrath + Arc (mace2) | entrada | 728.513 | 1.095.073 | 1.095.333 | 1.022.267 | 1.154.902 | 7.403 | 1.213 | 18/53/75/40 | 0,2% |
| Hammer of the Gods + Fire Spell on Hit + Firestorm (mace2) | entrada | 619.557 | 933.639 | 1.058.895 | 1.058.979 | 1.091.105 | 6.853 | 1.213 | 1/43/48/40 | 0,6% |
| Flameblast + E. Invocation + Frost Bomb (staff) | avançada | 579.523 | 696.417 | 812.675 | 812.824 | 1.515.895 | 108.029 | 0.96 | 82/82/82/82 | 9,5% |
| Reap + Spellslinger + Essence Drain (staff) | avançada | 536.144 | 643.639 | 697.280 | 697.316 | 1.029.962 | 124.097 | 0.95 | 75/75/75/27 | 0,3% |
| **Bone Blast + Cast on Critical + Essence Drain (wand)** | avançada | 428.566 | 482.989 | 483.197 | 483.226 | 471.724 | 120.487 | 1.152 | 82/82/82/0 | 0,4% |
| **Skeletal Sniper (sceptre)** | avançada | 231.177 | 312.089 | 335.206 | 340.986 | 346.765 | 139.468 | 1.104 | 75/75/75/54 | - |
| Snipe + Cast on Critical + Frost Bomb (bow) | entrada | 156.517 | 140.865 | 156.048 | 101.013 | 162.449 | 9.574 | 1.213 | 25/40/75/40 | 0,4% |
| Reap + Spellslinger + Essence Drain (staff) | entrada | 122.565 | 135.602 | 135.939 | 137.999 | 189.402 | 7.136 | 1.216 | 30/-10/30/73 | 4,3% |
| Flameblast + CoEA + Frost Bomb (staff) | entrada | 105.766 | 127.939 | 128.279 | 133.567 | 209.620 | 25.576 | 1.229 | 30/-10/30/73 | 23,3% |
| Skeletal Sniper (sceptre) | entrada | 45.756 | 61.770 | 66.346 | 67.490 | 68.633 | 19.927 | 1.104 | 25/75/60/40 | - |
| **Bone Blast + Cast on Critical + Essence Drain (wand)** | entrada | 28.161 | 33.887 | 35.945 | 36.469 | 33.831 | 27.020 | 1.229 | 25/-15/25/60 | 1,0% |
| Flameblast + E. Invocation + Frost Bomb (staff) (INVÁLIDA, faltam 33 de atributo) | entrada | 150.518 | 181.710 | 197.125 | 197.125 | 347.560 | 25.986 | 1.229 | 30/30/70/73 | 19,6% |

Do zero: nível 4 Killing Palm (24), nível 9 Killing Palm (48), nível 16 Killing Palm (128), nível 28 Killing Palm (1.085), nível 40 Killing Palm (3.795), nível 50 Killing Palm (7.925), nível 58 Hammer of the Gods (61.447), nível 65 Hammer of the Gods (82.681).

| Migração | Dano | Defesa | Usar já | Juntar antes | Pontos devolvidos | Segura |
|---|---|---|---:|---:|---:|---|
| Hammer of the Gods + Fire Spell on Hit + Firestorm (mace2) (entrada) para Hammer of the Gods + Fire Spell on Hit + Firestorm (mace2) | 1.089.284 para 3.388.630 | 6.853 para 26.433 | 1 | 2: Polished Bracers, Kalandra's Touch | 37+0 | sim |
| Flameblast + CoEA + Frost Bomb (staff) (avancado) para Hammer of the Gods + Thundergod's Wrath + Arc (mace2) | 2.485.097 para 5.006.863 | 155.739 para 21.034 | 0 | 0 | 113+2 | NÃO: dano muda +101% e defesa muda -86%. Só troque se aceitar essa perda |
| Flameblast + CoEA + Frost Bomb (staff) (entrada) para Flameblast + CoEA + Frost Bomb (staff) | 134.697 para 2.485.097 | 25.576 para 155.739 | 5 | 1: Ravenous Staff | 113+0 | sim |
| Hammer of the Gods + Thundergod's Wrath + Arc (mace2) (entrada) para Hammer of the Gods + Thundergod's Wrath + Arc (mace2) | 1.154.498 para 5.006.863 | 7.403 para 21.034 | 5 | 0 | 42+0 | NÃO: dano muda +297% e defesa muda -23%. Só troque se aceitar essa perda |

Orçamento a partir de o-1-entrada.json (base 1.089.284 de dano, 6.853 de defesa, resistências 1/43/48/40):

| Limite (Divine) | Gasto | Dano | Defesa | Resistências | Peças |
|---|---:|---:|---:|---|---|
| 1 | 0,233 | 665.241 | 28.150 | 75/58/75/0 | Perfidy, Xoph's Blood, Decree of Acuity, Ventor's Gamble, Ryslatha's Coil |
| 5 | 0,233 | 665.241 | 28.150 | 75/58/75/0 | as mesmas |
| 10 | 0,233 | 665.241 | 28.150 | 75/58/75/0 | as mesmas |
| 25 | 0,233 | 665.241 | 28.150 | 75/58/75/0 | as mesmas |
| 50 | 0,233 | 665.241 | 28.150 | 75/58/75/0 | as mesmas |
| 100 | 0,233 | 665.241 | 28.150 | 75/58/75/0 | as mesmas |
| ilimitado | 454,179 | 617.578 | 44.233 | 75/75/75/60 | Perfidy, Mageblood, Xoph's Blood, Decree of Acuity |

Barradas: Kalandra's Touch (49 Div, daria +24,5%): resistência a frio cai para 63%; Venopuncture (0,003 Div, daria +24,5%): resistência a frio cai para 63%; Maligaro's Virtuosity (0,08 Div, daria +20,7%): resistência a frio cai para 58%, resistência a raio cai para 63%; Horror's Flight (0,08 Div, daria +16,2%): resistência a frio cai para 58%, resistência a raio cai para 63%.

Orçamento a partir de o-4-entrada.json (base 1.154.498 de dano, 7.403 de defesa, resistências 18/53/75/40):

| Limite (Divine) | Gasto | Dano | Defesa | Resistências | Peças |
|---|---:|---:|---:|---|---|
| 1 | 0,105 | 754.611 | 22.756 | 75/75/75/0 | Perfidy, Heatshiver, Berek's Pass, Goregirdle, Glimpse of Chaos |
| 5 | 3,033 | 754.652 | 22.931 | 75/75/75/0 | Perfidy, Heatshiver, Eshtera's Path, Goregirdle, Glimpse of Chaos |
| 10 | 3,033 | 754.652 | 22.931 | 75/75/75/0 | as mesmas |
| 25 | 3,033 | 754.652 | 22.931 | 75/75/75/0 | as mesmas |
| 50 | 3,033 | 754.652 | 22.931 | 75/75/75/0 | as mesmas |
| 100 | 3,033 | 754.652 | 22.931 | 75/75/75/0 | as mesmas |
| ilimitado | 458,058 | 782.058 | 34.756 | 75/75/75/45 | Perfidy, Heatshiver, Eshtera's Path, Goregirdle, Glimpse of Chaos, Mageblood, Decree of Acuity, Astramentis |

Barradas: Kalandra's Touch (49 Div, daria +18,0%): resistência a fogo cai para 63%, resistência a frio cai para 63%; Venopuncture (0,003 Div, daria +18,0%): resistência a fogo cai para 63%, resistência a frio cai para 63%; Hinekora's Sight (0,019 Div, daria +0,0%): resistência a raio cai para 74%; Xoph's Blood (0,12 Div, daria +-0,0%): resistência a raio cai para 74%.

Segunda arma (Hammer of the Gods): Sunder limpa 306.068, 9% da principal. Não vale trocar.

Segunda arma (Hammer of the Gods): Sunder limpa 481.168, 10% da principal. Não vale trocar.

Joia que solta pontos: melhor caso +4,8% estimado (Giants Bellow).

Joia que solta pontos: melhor caso +0,0% estimado ().

### Deadeye

| Build | Invest. | 3 s | 10 s | 30 s | 60 s | Limpeza | Vida efetiva | Vel. | Resistências | Gatilho rende |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|---:|
| **Snipe + Cast on Critical + Frost Bomb (bow)** | avançada | 2.379.142 | 2.855.024 | 3.092.965 | 2.137.419 | 2.318.982 | 115.500 | 1.009 | 75/75/75/0 | 0,0% |
| **Flameblast + CoEA + Frost Bomb (staff)** | avançada | 2.223.110 | 2.673.281 | 2.897.442 | 3.009.522 | 4.602.092 | 215.524 | 0.998 | 80/80/82/40 | 10,1% |
| Flameblast + E. Invocation + Frost Bomb (staff) | avançada | 1.559.441 | 2.341.518 | 2.342.287 | 2.342.039 | 3.860.101 | 197.474 | 0.998 | 82/80/80/27 | 15,6% |
| **Hammer of the Gods + Thundergod's Wrath + Arc (mace2)** | avançada | 1.037.000 | 1.244.606 | 1.244.689 | 1.296.561 | 1.121.396 | 124.411 | 1.028 | 75/75/75/0 | 0,0% |
| Plasma Blast + CoEA + Frost Bomb (crossbow) | avançada | 549.862 | 989.914 | 1.044.898 | 1.044.944 | 1.519.835 | 136.863 | 0.979 | 62/82/70/40 | 7,3% |
| Reap + Spellslinger + Essence Drain (staff) | avançada | 859.033 | 945.566 | 974.364 | 988.693 | 1.277.126 | 100.040 | 0.988 | 75/75/75/27 | 0,5% |
| **Hammer of the Gods + Fire Spell on Hit + Firestorm (mace2)** | avançada | 748.350 | 789.344 | 828.111 | 828.247 | 845.297 | 52.256 | 1.067 | 75/75/73/35 | 0,6% |
| **Snipe + Cast on Critical + Frost Bomb (bow)** | entrada | 348.388 | 313.550 | 348.389 | 259.376 | 221.244 | 5.285 | 1.29 | -2/33/73/40 | 0,1% |
| **Skeletal Sniper (sceptre)** | avançada | 196.921 | 265.844 | 285.536 | 290.459 | 295.382 | 111.247 | 1.171 | 75/75/75/59 | - |
| **Flameblast + CoEA + Frost Bomb (staff)** | entrada | 137.859 | 207.924 | 208.140 | 208.137 | 207.458 | 9.553 | 1.267 | 30/-10/30/73 | 28,6% |
| **Flameblast + E. Invocation + Frost Bomb (staff)** | entrada | 99.676 | 120.389 | 130.616 | 135.680 | 146.703 | 17.605 | 1.267 | 30/30/70/60 | 2,6% |
| Reap + Spellslinger + Essence Drain (staff) | entrada | 93.182 | 125.940 | 126.352 | 128.691 | 166.387 | 5.810 | 1.226 | 30/-10/30/73 | 4,6% |
| Plasma Blast + CoEA + Frost Bomb (crossbow) | entrada | 60.996 | 73.278 | 79.394 | 82.453 | 96.755 | 9.822 | 1.229 | -5/30/70/79 | 13,4% |
| Skeletal Sniper (sceptre) | entrada | 43.214 | 58.339 | 62.660 | 63.741 | 64.821 | 12.275 | 1.171 | 23/75/74/40 | - |
| Hammer of the Gods + Fire Spell on Hit + Firestorm (mace2) (INVÁLIDA, faltam 105 de atributo) | entrada | 444.955 | 804.531 | 851.160 | 649.523 | 702.605 | 4.365 | 1.251 | -20/15/20/40 | 0,7% |
| Hammer of the Gods + Thundergod's Wrath + Arc (mace2) (INVÁLIDA, faltam 1 de atributo) | entrada | 598.634 | 720.674 | 721.445 | 571.015 | 580.231 | 6.448 | 1.251 | -10/25/65/40 | 0,4% |

Do zero: nível 4 Explosive Spear (34), nível 9 Explosive Spear (104), nível 16 Explosive Spear (489), nível 28 Explosive Spear (1.554), nível 40 Explosive Spear (6.006), nível 50 Explosive Spear (11.015), nível 58 Explosive Spear (19.464), nível 65 Explosive Spear (30.000).

| Migração | Dano | Defesa | Usar já | Juntar antes | Pontos devolvidos | Segura |
|---|---|---|---:|---:|---:|---|
| Flameblast + CoEA + Frost Bomb (staff) (avancado) para Snipe + Cast on Critical + Frost Bomb (bow) | 3.121.081 para 3.160.548 | 215.524 para 115.500 | 0 | 9: Warmonger Bow, Murkshaft, Apron of Emiran, Maligaro's Virtuosity, Drakeskin Boots, Mageblood, Corona Amulet, Venopuncture, Grip of Kulemak | 64+0 | sim |
| Flameblast + CoEA + Frost Bomb (staff) (entrada) para Flameblast + CoEA + Frost Bomb (staff) | 212.138 para 3.121.081 | 9.553 para 215.524 | 4 | 0 | 109+0 | sim |
| Flameblast + E. Invocation + Frost Bomb (staff) (entrada) para Flameblast + E. Invocation + Frost Bomb (staff) | 138.334 para 2.346.992 | 17.605 para 197.474 | 2 | 4: Ravenous Staff, Spined Bracers, Corona Amulet, Grip of Kulemak | 106+0 | sim |
| Snipe + Cast on Critical + Frost Bomb (bow) (entrada) para Snipe + Cast on Critical + Frost Bomb (bow) | 361.730 para 3.160.548 | 5.285 para 115.500 | 4 | 2: Murkshaft, Maligaro's Virtuosity | 68+0 | sim |

Orçamento a partir de o-2-entrada.json (base 212.138 de dano, 9.553 de defesa, resistências 30/-10/30/73):

| Limite (Divine) | Gasto | Dano | Defesa | Resistências | Peças |
|---|---:|---:|---:|---|---|
| 1 | 0,374 | 262.319 | 25.523 | 71/75/70/13 | Perfidy, Ventor's Gamble, Atziri's Disdain, Meginord's Girdle, Berek's Pass, Scold's Bridle, Snakebite, Fireflower, Essentia Sanguis |
| 5 | 0,374 | 262.319 | 25.523 | 71/75/70/13 | as mesmas |
| 10 | 0,374 | 262.319 | 25.523 | 71/75/70/13 | as mesmas |
| 25 | 0,374 | 262.319 | 25.523 | 71/75/70/13 | as mesmas |
| 50 | 49,271 | 255.542 | 26.918 | 75/75/75/30 | Perfidy, Ventor's Gamble, Atziri's Disdain, Kalandra's Touch, Meginord's Girdle, Eventide Petals, Scold's Bridle, Snakebite, Fireflower, Vestige of Darkness |
| 100 | 49,271 | 255.542 | 26.918 | 75/75/75/30 | as mesmas |
| ilimitado | 503,31 | 338.985 | 39.171 | 75/75/75/75 | Perfidy, Ventor's Gamble, Atziri's Disdain, Kalandra's Touch, Meginord's Girdle, Eventide Petals, Scold's Bridle, Snakebite, Fireflower, Vestige of Darkness, Mageblood, Wondertrap, Scold's Bridle, Ab Aeterno |

Barradas: Yoke of Suffering (0,076 Div, daria +22,8%): faltam 30 de Inteligência; Eventide Petals (0,04 Div, daria +9,0%): ; Stone of Lazhwar (0,002 Div, daria +7,6%): faltam 15 de Inteligência; The Taming (3,6 Div, daria +7,3%): resistência a fogo cai para 65%, resistência a frio cai para 70%.

Orçamento a partir de o-7-entrada.json (base 361.730 de dano, 5.285 de defesa, resistências -2/33/73/40):

| Limite (Divine) | Gasto | Dano | Defesa | Resistências | Peças |
|---|---:|---:|---:|---|---|
| 1 | 0,159 | 249.792 | 26.587 | 34/34/73/0 | Perfidy, Berek's Pass, Rearguard, Decree of Acuity, Ryslatha's Coil |
| 5 | 0,159 | 249.792 | 26.587 | 34/34/73/0 | as mesmas |
| 10 | 0,159 | 249.792 | 26.587 | 34/34/73/0 | as mesmas |
| 25 | 0,159 | 249.792 | 26.587 | 34/34/73/0 | as mesmas |
| 50 | 0,159 | 249.792 | 26.587 | 34/34/73/0 | as mesmas |
| 100 | 0,159 | 249.792 | 26.587 | 34/34/73/0 | as mesmas |
| ilimitado | 455,131 | 221.741 | 60.294 | 75/75/75/45 | Perfidy, Berek's Pass, Rearguard, Decree of Acuity, Ryslatha's Coil, Mageblood, Astramentis |

Barradas: Kalandra's Touch (49 Div, daria +30,7%): resistência a fogo cai para 43%, resistência a frio cai para 43%; Venopuncture (0,003 Div, daria +30,7%): resistência a fogo cai para 43%, resistência a frio cai para 43%; Immaculate Adherence (0,021 Div, daria +0,0%): faltam 40 de Inteligência; Xoph's Blood (0,12 Div, daria +0,0%): faltam 40 de Inteligência.

Segunda arma (Flameblast): nenhuma cabe nos atributos. Não vale trocar.

Segunda arma (Snipe): Explosive Spear limpa 143.163, 6% da principal. Não vale trocar.

Joia que solta pontos: melhor caso +4,6% estimado (Fast Acting Toxins, Reinvigoration).

Joia que solta pontos: melhor caso +3,1% estimado (Prolonged Assault, Catapult).

### Lich

| Build | Invest. | 3 s | 10 s | 30 s | 60 s | Limpeza | Vida efetiva | Vel. | Resistências | Gatilho rende |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|---:|
| **Flameblast + E. Invocation + Frost Bomb (staff)** | avançada | 7.109.678 | 10.677.044 | 10.680.698 | 10.679.633 | 12.053.589 | 128.261 | 0.998 | 75/75/75/27 | 0,2% |
| **Flameblast + CoEA + Frost Bomb (staff)** | avançada | 3.905.593 | 5.867.220 | 6.260.338 | 6.455.906 | 7.305.611 | 159.774 | 0.998 | 78/78/78/54 | 0,3% |
| Hammer of the Gods + Thundergod's Wrath + Arc (mace2) | avançada | 2.001.798 | 1.803.269 | 2.004.077 | 1.202.447 | 1.955.291 | 41.433 | 0.95 | 75/75/75/27 | 0,4% |
| Reap + Spellslinger + Ember Fusillade (staff) | avançada | 1.792.780 | 1.886.831 | 1.888.472 | 1.888.883 | 3.094.435 | 103.916 | 0.96 | 82/82/78/27 | 1,9% |
| **Skeletal Sniper (sceptre)** | avançada | 451.854 | 610.002 | 655.188 | 666.484 | 710.206 | 112.485 | 1.162 | 75/75/75/0 | - |
| Bonestorm (wand) | avançada | 595.931 | 592.207 | 595.931 | 480.470 | 566.377 | 104.309 | 0.998 | 75/75/75/54 | - |
| Snipe + Cast on Critical + Frost Bomb (bow) | avançada | 570.568 | 570.621 | 589.686 | 599.209 | 607.672 | 80.796 | 0.95 | 75/75/80/0 | 0,2% |
| Hammer of the Gods + Fire Spell on Hit + Firestorm (mace2) | avançada | 222.578 | 269.990 | 315.471 | 247.800 | 309.232 | 21.260 | 0.97 | 75/82/75/27 | 1,3% |
| **Hammer of the Gods + Fire Spell on Hit + Firestorm (mace2)** | entrada | 119.900 | 218.955 | 231.990 | 232.513 | 235.098 | 13.436 | 1.213 | 8/43/73/40 | 2,2% |
| **Hammer of the Gods + Thundergod's Wrath + Arc (mace2)** | entrada | 122.292 | 184.218 | 209.122 | 196.868 | 215.158 | 13.826 | 1.188 | 43/43/73/60 | 0,6% |
| **Flameblast + E. Invocation + Frost Bomb (staff)** | entrada | 155.723 | 187.920 | 203.916 | 203.992 | 218.128 | 13.649 | 1.242 | 30/-10/30/60 | 20,1% |
| Flameblast + CoEA + Frost Bomb (staff) | entrada | 147.779 | 178.324 | 193.426 | 200.908 | 213.536 | 13.137 | 1.229 | 30/-10/30/60 | 22,5% |
| Skeletal Sniper (sceptre) | entrada | 107.235 | 144.767 | 155.491 | 158.172 | 160.853 | 17.095 | 1.133 | 28/75/63/48 | - |
| **Bonestorm (wand)** | entrada | 95.410 | 95.971 | 96.533 | 75.486 | 92.883 | 15.793 | 1.229 | 50/-10/30/60 | - |
| Reap + Spellslinger + Ember Fusillade (staff) | entrada | 81.835 | 85.662 | 89.087 | 90.526 | 120.903 | 12.878 | 1.229 | 50/-10/30/73 | 23,5% |
| Snipe + Cast on Critical + Frost Bomb (bow) (INVÁLIDA, faltam 44 de atributo) | entrada | 63.035 | 66.190 | 71.198 | 43.206 | 75.312 | 11.471 | 1.188 | 33/33/38/60 | 0,4% |

Do zero: nível 4 Chaos Bolt (36), nível 9 Essence Drain (105), nível 16 Essence Drain (340), nível 28 Essence Drain (655), nível 40 Skeletal Sniper (2.676), nível 50 Skeletal Sniper (6.051), nível 58 Hammer of the Gods (40.887), nível 65 Hammer of the Gods (62.308).

| Migração | Dano | Defesa | Usar já | Juntar antes | Pontos devolvidos | Segura |
|---|---|---|---:|---:|---:|---|
| Hammer of the Gods + Fire Spell on Hit + Firestorm (mace2) (entrada) para Flameblast + E. Invocation + Frost Bomb (staff) | 234.709 para 10.786.489 | 13.436 para 128.261 | 4 | 2: Ravenous Staff, Grip of Kulemak | 111+2 | sim |
| Flameblast + CoEA + Frost Bomb (staff) (entrada) para Flameblast + CoEA + Frost Bomb (staff) | 206.176 para 6.517.151 | 13.137 para 159.774 | 5 | 0 | 76+2 | sim |
| Flameblast + E. Invocation + Frost Bomb (staff) (entrada) para Flameblast + E. Invocation + Frost Bomb (staff) | 209.138 para 10.786.489 | 13.649 para 128.261 | 6 | 0 | 93+2 | sim |
| Hammer of the Gods + Thundergod's Wrath + Arc (mace2) (avancado) para Flameblast + E. Invocation + Frost Bomb (staff) | 2.098.310 para 10.786.489 | 41.433 para 128.261 | 0 | 3: Ravenous Staff, Mageblood, Grip of Kulemak | 106+2 | sim |
| Hammer of the Gods + Thundergod's Wrath + Arc (mace2) (entrada) para Hammer of the Gods + Thundergod's Wrath + Arc (mace2) | 215.180 para 2.098.310 | 13.826 para 41.433 | 6 | 0 | 54+0 | NÃO: dano muda +683% e defesa muda -27%. Só troque se aceitar essa perda |

Orçamento a partir de o-1-entrada.json (base 234.709 de dano, 13.436 de defesa, resistências 8/43/73/40):

| Limite (Divine) | Gasto | Dano | Defesa | Resistências | Peças |
|---|---:|---:|---:|---|---|
| 1 | 0,105 | 178.854 | 41.204 | 44/75/73/0 | Perfidy, Atziri's Disdain, Berek's Pass, Meginord's Girdle |
| 5 | 0,105 | 178.854 | 41.204 | 44/75/73/0 | as mesmas |
| 10 | 0,105 | 178.854 | 41.204 | 44/75/73/0 | as mesmas |
| 25 | 0,105 | 178.854 | 41.204 | 44/75/73/0 | as mesmas |
| 50 | 0,105 | 178.854 | 41.204 | 44/75/73/0 | as mesmas |
| 100 | 0,105 | 178.854 | 41.204 | 44/75/73/0 | as mesmas |
| ilimitado | 454,112 | 185.392 | 60.597 | 75/75/75/68 | Perfidy, Atziri's Disdain, Berek's Pass, Meginord's Girdle, Mageblood, Serpent's Egg |

Orçamento a partir de o-7-entrada.json (base 215.180 de dano, 13.826 de defesa, resistências 43/43/73/60):

| Limite (Divine) | Gasto | Dano | Defesa | Resistências | Peças |
|---|---:|---:|---:|---|---|
| 1 | 0,166 | 156.160 | 39.781 | 75/75/75/23 | Perfidy, Atziri's Disdain, Berek's Pass, Ventor's Gamble, Serpent's Egg, Ryslatha's Coil |
| 5 | 0,166 | 156.160 | 39.781 | 75/75/75/23 | as mesmas |
| 10 | 0,166 | 156.160 | 39.781 | 75/75/75/23 | as mesmas |
| 25 | 0,166 | 156.160 | 39.781 | 75/75/75/23 | as mesmas |
| 50 | 0,166 | 156.160 | 39.781 | 75/75/75/23 | as mesmas |
| 100 | 0,166 | 156.160 | 39.781 | 75/75/75/23 | as mesmas |
| ilimitado | 463,056 | 164.314 | 55.887 | 75/75/75/68 | Perfidy, Atziri's Disdain, Berek's Pass, Ventor's Gamble, Serpent's Egg, Ryslatha's Coil, Mageblood, Bursting Decay, Astramentis |

Barradas: Snakebite (0,011 Div, daria +24,1%): resistência a frio cai para 44%, resistência a raio cai para 73%.

Segunda arma (Flameblast): Comet limpa 392.045, 5% da principal. Não vale trocar.

Segunda arma (Flameblast): Comet limpa 894.286, 7% da principal. Não vale trocar.

Joia que solta pontos: melhor caso +5,3% estimado (Stormbreaker).

Joia que solta pontos: melhor caso +5,3% estimado (Lingering Horror, Zone of Control).

## 9. Comparação com guias reais

Um guia público da Maxroll por ascensão. Para a Stormweaver não achei guia utilizável. A busca não recebeu essas builds. Depois montei as habilidades por inteiro, com e sem as peças do guia:

| Ascensão | Habilidade do guia | Posição na triagem | Montada, 60 s | Finalista, 60 s | Diferença |
|---|---|---:|---:|---:|---:|
| Master at Arms | Rain of Arrows | 137 de 377 | 245.545 | Flameblast, 3.215.990 | 13,1 vezes |
| Invoker | Cyclone | 202 de 377 | 173.150 | Flameblast, 3.843.559 | 22,2 vezes |
| Titan | Earthshatter | 105 de 377 | 278.695 | Hammer of the Gods, 3.398.605 | 12,2 vezes |
| Deadeye | Glacial Lance | 153 de 377 | 369.330 | Flameblast, 3.009.522 | 8,1 vezes |

- **Nenhuma habilidade dos guias foi descoberta pela busca.** Montadas, elas rendem menos na nossa conta, então a triagem foi coerente com ela.
- Isso não prova que os guias estejam errados. Eles podem priorizar conforto, limpeza e custo, e o motor pode contar golpes de menos.
- Rain of Arrows: 43 flechas, perto de 4,8 acertos no chefe parado. Com todas acertando, chegaria a cerca de 2,2 milhões, ainda abaixo.
- **Lich:** os Spectres do guia não são calculados pelo motor. É uma lacuna. Três das cinco peças do guia apareceram na build de lacaios.
- Peças achadas nas outras: só a gema Uul-Netol's Embrace, na Titan.

## 10. O que se repete entre classes

- Habilidades: Flameblast (6), Hammer of the Gods (6), Snipe (6), Skeletal Sniper (6), Reap (5)
- Itens: Loreweave (6), Atsak's Sight (6), Doedre's Tenure (6), Venopuncture (6), Apron of Emiran (6), Rondel of Fragility (6), Bones of Ullr (6), Evergrasping Ring (6), Scold's Bridle (5), Edyrn's Tusks (5), Enfolding Dawn (5)
- Suportes de linhagem: Xoph's Pyre (6), Dialla's Desire (6), Uul-Netol's Embrace (5)

**Investigação da Flameblast.** Conta da Lich refeita à mão:

| Parte | Dano por segundo |
|---|---:|
| Golpe: 3.542.844 × 0,5047 uso por segundo | 1.788.000 |
| Queimadura | 3.131.000 |
| Veneno, um acúmulo | 5.847.000 |
| Total | 10.766.000 |

- Fecha com o motor. A repetição vem da perda da recarga no patch 1.0.0 e de 75% a mais por estágio.
- **Risco aberto:** a conta supõe que a velocidade de magia acelera os 10 estágios sem limite. Se houver tempo mínimo por estágio, cai.
- Na Titan vence Hammer of the Gods e na Deadeye Snipe disputa a ponta, então não há uma campeã única imposta.
- A Mageblood aparece em 6 das 6 campeãs.

## 11. Migração, progressão e orçamento

- **Astramentis, regressão obrigatória:** passa. Ela só sai depois do peitoral que pede Força, ou no mesmo dia.
- Se duas peças só funcionam juntas, o plano manda ter as duas antes de largar a build atual.
- Preços do poe.ninja. **Vendedor aparece como não disponível**: essa fonte não informa, e não fiz busca no site de comércio.
- Cada compra no JSON traz nome, preço, link, dano, defesa, atributos e o que ficou barrado.

**Defeitos do orçamento**
1. De 5 a 100 Divines a lista quase não muda. Ele troca peças na árvore e na habilidade de entrada, e não chega à build avançada.
2. Tirando a Mageblood (454 Divines), os únicos das campeãs custam, em Divines: Stormweaver 49,73, Master at Arms 0,73, Invoker 0,73, Titan 0,01, Deadeye 0,73, Lich 0,07. O resto do poder vem de raras muito boas, joias e árvore, e raras não têm preço público.
3. Calcula o único com os melhores valores, mas usa o preço geral. Uma cópia boa custa mais.
4. Alguns orçamentos trocam dano por defesa, e o total de dano cai. Outros nem com 100 Divines fecham as resistências de elemento.
5. Em alguns casos a peça barrada sai sem o motivo escrito.
6. As opções econômica, intermediária e melhor existem no JSON, mas podem repetir a mesma peça.

## 12. Testes

- Bateria completa: **38 de 38** arquivos aprovados.
- Conferidor independente (árvore ligada, travas, pontos, mãos, atributos, Espírito): só acusa as 10 já marcadas.
- Repetição: duas montagens da Invoker feitas duas vezes deram os mesmos valores.
- **Não testado:** nada no jogo, e nada na tela do aplicativo.

## 13. Desempenho

- 2.011.487 contas nas buscas, 16,9 horas de processador.
- Por ascensão: busca de 23 a 28 minutos com 10 processos. Montagem de 47 a 87 minutos. Plano de cerca de 30 minutos.
- Cada processo usa perto de 550 MB. Rodou em prioridade baixa.
- As 27 ascensões levariam cerca de **54 horas** nesse ritmo, se rodassem uma etapa por vez. É estimativa.

## 14. Falhas e incompletos

**Falhas encontradas e não resolvidas**
- A montagem pode parar em solução ruim. Hammer of the Gods com Fire Spell on Hit deu 333 mil na Master at Arms e 320 mil na Lich; com outro gatilho, 2,0 e 2,1 milhões.
- Há build avançada com resistência aberta.
- Uma montagem da Lich parou sem mensagem e foi refeita com sucesso. Causa provável: editei o motor durante o cálculo.

**Interações sem resposta** (lista e teste em `docs/interacoes-a-testar.md`)
- Barrier Invocation, Cast on Charm Use e Cast on Melee Stun: a taxa não dá para calcular.
- Cast on Melee Kill, Reaper's Invocation e Cast on Minion Death: zero contra chefe sozinho; não medidos na limpeza.
- Cast on Dodge: supõe um quinto do tempo rolando.
- Greentusk e Parried: depende de teste no jogo.
- Magia disparada paga mana? Uso a versão cautelosa: paga.
- Dezessete habilidades têm número de acertos incerto e contam 1.

**Feito em parte**
- Troca de conjunto de armas: só para limpar mapa. Não simula alternância durante a luta.
- Joias únicas: testei as que soltam pontos da árvore, com ganho estimado. As demais, como Grand Spectrum, não.
- Preparo de combo e cargas: usa o ciclo do motor, sem simular cada botão.
- Clear: dano em monstro comum, área e golpes. Não simula um mapa.

**Não feito**
- **Tela no aplicativo.** Tudo isto existe só no motor e no JSON.
- Consulta ao mercado ao vivo.
- Spectres.

## 15. Recomendação sobre o recálculo geral

**Não recomendo ainda.** As contas estão bem mais confiáveis, mas o recálculo espalharia para 27 ascensões três problemas conhecidos. Antes dele:

1. Fazer o orçamento caminhar até a build avançada, com troca de árvore.
2. Tirar a montagem das soluções ruins, começando também da melhor build irmã.
3. Medir no jogo o tempo dos 10 estágios da Flameblast e se a magia disparada paga mana. As duas respostas podem mudar campeãs.

Depois, refazer as seis como prova e só então as 27.

## 16. Arquivos modificados

- GUIA-PARA-IA.md                 |   7 +++
- docs/continuidade-v3.md         |  45 +++++++++++++++++
- docs/interacoes-a-testar.md     |   9 +++-
- docs/lista-de-pedidos.md        |  15 ++++++
- motor/luta.js                   |  51 +++++++++++++++++++
- otimizador/avaliar.js           |  34 +++++++++++++
- otimizador/combinar.js          |   8 +--
- otimizador/compativel.json      |  60 +++++++++++++++++++++++
- otimizador/conferir-v3.js       |  25 ++++++++++
- otimizador/descobrir.js         |  62 ++++++++++++++++++++++++
- otimizador/etapaA.json          |   2 +-
- otimizador/pilotos.js           |  14 ++++++
- otimizador/plano.js             |  40 +++++++++++++++
- otimizador/relatorio-v3.js      |  23 +++++++++
- otimizador/validade.js          |   5 ++
- pob/grilo-caminho.lua           | 204 ++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
- pob/grilo-combinar.lua          | 269 +++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++---------------------
- pob/grilo-otimizar.lua          |  12 ++++-
- pob/grilo-partes.lua            |   4 +-
- pob/grilo-v3.lua                | 407 ++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
- pob/grilo-via2.lua              |  14 ++++++
- testes/ficha/energia-spark.json |  30 ++++++++++++
- testes/ficha/migra-base.json    | 428 ++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++
- testes/testar-descobrir.js      |   6 ++-
- testes/testar-energia.js        |  27 +++++++++++
- testes/testar-exploracao.js     |  70 +++++++++++++++++++++++++++
- testes/testar-migrar-v3.js      |  28 +++++++++++
- testes/testar-validade.js       |   7 ++-
- 28 files changed, 1840 insertions(+), 66 deletions(-)

Commits:

- 233d2bb Motor: Spark deixa de contar três acertos e a busca por nome acha sempre a gema certa
- 07f370c Motor V3: energia exata, dano sustentado, simulador de luta e busca em etapas
- 557317c Tabela da Spark recalculada, compatibilidade por gema e limpeza de estado na busca
- 9877ea8 V3: regras da busca congeladas antes das seis ascensões, plano do zero, avaliação e esteira
- d622246 V3: luta de habilidade carregada, plano do zero e três opções testados
- ba34c36 Migração entre duas builds quaisquer, com a Astramentis como regressão
- 1c2f092 Conferidor independente das builds montadas
- 4900111 Orçamento testa também a peça cara e forte; documentação da V3
- a99743b Montagem V3 passa a usar joias raras de verdade
- eff9efc Segunda arma para limpar mapa, joia que solta pontos e orçamento com dois caminhos
- 3b34d72 Fecha as resistências das builds avançadas e compra em par quando falta atributo
- 934454b Hipóteses: linhas dos gatilhos agora calculados
- 64d5745 Orçamento mostra a peça boa que não dá para usar e o motivo
- 570cfc3 Joias em todos os encaixes e revisão da árvore antiga com elas
- 1704d17 Continuidade atualizada
- 1b1e00b Conserta o multiplicador falso de habilidade de várias partes com gatilho (até 196 vezes)
- b483572 Continuidade atualizada
- 9b8c958 Efeito da magia disparada conta só pelo tempo que cobre, e a ficha diz quanto o gatilho acrescenta
- 8b5074e Build sem atributo não disputa; conferidor conhece os pontos grátis da Master at Arms
- b3eeac1 Continuidade: três ascensões prontas e provas da Flameblast
- ff5d803 Migração: aceita 74% de resistência e mostra quanto dano e defesa mudam quando a troca não é segura
- 198e67f Regras novas na lista de pedidos e teste da migração recusada
- 74f7764 Continuidade: seis ascensões prontas e prova da busca refeita

O JSON que acompanha traz todas as builds, lutas, planos, preços e a prova da busca completa.
