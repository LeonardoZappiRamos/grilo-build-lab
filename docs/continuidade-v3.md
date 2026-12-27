# Continuidade: motor de descoberta V3

Para retomar exatamente daqui. Ramo local `mercado-e-migracao`. Sem push, sem merge, sem versão nova e sem recálculo geral.

## Peças
- `pob/grilo-combinar.lua`: energia exata, sustento de mana, montagem completa, `remontar`.
- `pob/grilo-v3.lua`: contexto real (`kits`), triagem, busca em etapas com fronteira de Pareto, busca exaustiva de controle, joias, ficha de combate.
- `pob/grilo-caminho.lua`: progressão sem comércio, migração entre duas builds, orçamentos.
- `otimizador/descobrir.js <Classe> <Ascensao> <pasta> <passo>`: condutor. `busca` faz cargas, triar, partidas, explorar e finalistas; depois `montar` e `combate`. Repetir o comando continua de onde parou.
- `motor/luta.js`: simulador independente de 3, 10, 30 e 60 s.
- Testes: `testar-energia.js`, `testar-exploracao.js`, `testar-descobrir.js`.

## Ordem que falta
1. Conferir a exploração de ensaio (pasta T1, Stormweaver) e a montagem com pontos obrigatórios e joias.
2. Congelar as regras num commit e só então rodar Stormweaver, Master at Arms, Invoker, Titan, Deadeye e Lich.
3. Combate, orçamento e migração em cada piloto; Astramentis como regressão.
4. Spark em `etapaA.json` e pares em `compativel.json`, para fechar só os guias afetados.
5. Bateria completa e entrega de `AUDITORIA-MOTOR-DESCOBERTA-V3.md` com o JSON.

## Hipóteses em aberto
- Magia disparada paga mana? A conta usa a versão cautelosa (paga). Nenhuma fonte lida prova.
