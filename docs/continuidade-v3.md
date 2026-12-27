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
