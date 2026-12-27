# Continuidade: motor de descoberta V3

Para retomar exatamente daqui. Ramo local `mercado-e-migracao`. Sem push, sem merge, sem versão nova e sem recálculo geral.

## Peças
- `pob/grilo-combinar.lua`: energia exata, sustento de mana, montagem completa, `remontar`.
- `pob/grilo-v3.lua`: contexto real (`kits`), triagem, busca em etapas com fronteira de Pareto, busca exaustiva de controle, joias, ficha de combate.
- `pob/grilo-caminho.lua`: progressão sem comércio, migração entre duas builds, orçamentos.
- `otimizador/descobrir.js <Classe> <Ascensao> <pasta> <passo>`: condutor. `busca` faz cargas, triar, partidas, explorar e finalistas; depois `montar` e `combate`. Repetir o comando continua de onde parou.
- `motor/luta.js`: simulador independente de 3, 10, 30 e 60 s.
- Testes: `testar-energia.js`, `testar-exploracao.js`, `testar-descobrir.js`.

## Onde está (27/12, 02:20)
Regras da busca congeladas no commit 9877ea8. Depois dele só houve conserto na montagem: joia rara sem atributo (a99743b), joias em todos os encaixes (570cfc3), fechar resistências (3b34d72) e compra em par no orçamento. Todos valem igual para as seis.
- 02:49, commit 1b1e00b: conserto do multiplicador falso em habilidade de várias partes com gatilho (Solar Orb na Titan: 794.545 para 4.042). As buscas de Master at Arms e Titan feitas antes não valem e estão em `fator-*`. A triagem da Stormweaver foi refeita: 0 de 377 mudaram, a busca dela vale.
- Rodam três faixas: A (buscas), B (montar, fechar, combate, avaliar) e C (plano). Ordem: Stormweaver, Master at Arms, Titan, Invoker, Deadeye, Lich.
- Bone Blast + Elemental Invocation: pasta `BB`. O 1,1 milhão antigo usava cajado que não concede a habilidade. Com varinha, sem joias, sustenta 1,49 milhão em 60 s.

## Ordem que falta
1. Por ascensão: `busca`, `montar`, `fechar`, `combate`, `avaliar.js`, `plano.js ... tudo`.
2. `conferir-v3.js` e `relatorio-v3.js` com as seis, comparação com as builds de referência e investigação do que se repete.
3. Refazer a Bone Blast com joias.
4. Bateria completa e entrega de `AUDITORIA-MOTOR-DESCOBERTA-V3.md` com o JSON.

## Hipóteses em aberto
- Magia disparada paga mana? A conta usa a versão cautelosa (paga). Nenhuma fonte lida prova.

## Atualização 27/12, 06:10

- Prontas: Stormweaver (plano refeito), Master at Arms, Lich (a montagem 5 avançada foi refeita). Em curso: Titan, Invoker, Deadeye.
- **Efeito da magia disparada** (Exposure, Decay): conta só pelo tempo que cobre (`M.cobertura` em `pob/grilo-v3.lua`). Muda menos de 0,2% nas prontas. O campo `vale` diz quanto o gatilho acrescenta: 0,2% a 1,9% nas avançadas, 8,8% na Spear of Solaris da Stormweaver.
- **Armadilha:** nunca chamar `X.ligar.zerar()` sem `build.configTab:BuildModList()` antes. Os estados entram repetidos (Wither 5 vira 15).
- **Build sem atributo não disputa** (`ordenar` em `otimizador/avaliar.js`). Cinco entradas em 48 builds: Stormweaver 1 e 8, Master at Arms 1 e 4, Lich 6.
- **Conferidor:** opção de cultura e Weapon Mastery da Master at Arms são pontos grátis.
- **Montagem presa em ótimo local:** Hammer of the Gods com Fire Spell on Hit deu 333 mil (Master at Arms) e 320 mil (Lich); a mesma habilidade com Thundergod's Wrath deu 2,0 e 2,1 milhões. Falha conhecida, sem conserto.
- **Flameblast da Lich conferida à mão:** golpe 3.542.844 × 0,5047 = 1,79 mi; Ignite 3,13 mi; Poison 5,85 mi (um acúmulo); soma 10,77 mi, igual ao motor.
- **Bone Blast + Elemental Invocation com joias:** motor 1.510.157; 3 s 1.443.155; 10 s 1.496.473; 30 s 1.502.956; 60 s 1.489.019; o gatilho rende perto de 1%.
- Testar mudança no motor só na cópia `../sonda` (script `../ljs.sh`): as faixas leem os arquivos de `pob/` enquanto rodam.

## Atualização 27/12, 07:25

- Prontas as seis: Stormweaver, Master at Arms, Titan, Invoker, Deadeye e Lich, com busca, montagem, luta, progressão, migração e orçamento. Nada rodando.
- Prova da busca em etapas refeita com o motor consertado: 12 habilidades em Titan, Invoker e Deadeye. Achou a melhor em 11; a pior perda foi de 1,19% (Tempest Bell). Comando: `grilo-via2.lua combinar exaustivo <Classe> <Asc> <partidas> <cargas> <saida> <número da habilidade> 14`.
- Na versão com varinha da Bone Blast, o gatilho rende 2% ou mais; a frase antiga ("perto de 1%") vale para as outras duas.
- Falta, nesta ordem: orçamento que caminhe até a build avançada; montagem que saia de ótimo local; medir no jogo os 10 estágios da Flameblast e a mana da magia disparada; tela no aplicativo; só então o recálculo geral, com autorização.
