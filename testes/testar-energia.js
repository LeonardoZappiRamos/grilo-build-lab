// A energia dos gatilhos, conferida por uma simulação que não usa o Path of Building. Uso: node testes/testar-energia.js
'use strict';
const fs = require('fs'), path = require('path'), L = require('../motor/luta.js');
let ok = 0, ruim = 0; const teste = (n, c, x) => { if (c) ok++; else { ruim++; console.log('FALHOU:', n, x === undefined ? '' : x); } }, perto = (a, b, p) => Math.abs(a / b - 1) <= p;
const C = JSON.parse(fs.readFileSync(path.join(__dirname, 'ficha', 'energia-spark.json'), 'utf8'));
const g = { ...C.gatilho, dano: 1 }, v = C.velocidade, base = { velocidade: v, custo: 0, danoPorUso: 0, mana: 0, gatilho: { ...g, fontes: C.fontes.map(f => ({ porUso: f.porSegundo / v, energia: f.energia })) } };
const roda = (x, T = 6000) => L.simular({ ...base, gatilho: { ...base.gatilho, ...x } }, { tempos: [T], vezes: 20 })[T].disparosPorSegundo;
const total = C.fontes.reduce((s, f) => s + f.porSegundo, 0), media = C.fontes.reduce((s, f) => s + f.porSegundo * f.energia, 0) / total;
const conta = L.formulas.gatilho(g, total, media), sim = roda({});
teste('a fórmula repete o Path of Building', perto(conta, C.pob.disparosPorSegundo, 0.002), conta);
teste('a conta exata do motor bate com a simulação (até 2%)', perto(sim, C.exata, 0.02), [sim, C.exata]);
teste('o Path of Building exagera, porque usa a energia média', C.pob.disparosPorSegundo > 1.03 * sim, sim);
teste('sem reembolso ficaria perto de 0,49', perto(roda({ reembolso: 0 }), 0.49, 0.04), roda({ reembolso: 0 }));
teste('dividir energia por custo cheio (0,522) não é a conta certa com reembolso', sim > 1.25 * C.pob.energiaPorSegundo / g.custo, sim);
teste('reembolso de 100% rende pelo menos 60% mais', roda({ reembolso: 1 }) > 1.6 * roda({ reembolso: 0 }));
teste('recarga longa trava a taxa', perto(roda({ recarga: 6 }), 1 / 6.3, 0.05), roda({ recarga: 6 }));
teste('energia que sobra é jogada fora fora das Invocations', roda({ guardaSobra: true, capacidade: 500 }) > roda({}), [roda({ guardaSobra: true, capacidade: 500 }), roda({})]);
// a taxa com menos uso: desce junto, e a recarga só solta quando a energia deixa de bastar
{ const meio = L.simular({ ...base, velocidade: v / 2 }, { tempos: [6000], vezes: 20 })[6000].disparosPorSegundo; teste('metade dos usos, metade dos disparos', perto(meio, sim / 2, 0.05), [meio, sim]); }
// mana: a fórmula fechada e a simulação têm de contar a mesma história
for (const [n, f] of Object.entries({ barata: { velocidade: 2, custo: 20 }, cara: { velocidade: 2, custo: 245 }, semRegen: { velocidade: 1, custo: 100, manaPorSegundo: 0 } })) {
  const x = { danoPorUso: 100, mana: 673, manaPorSegundo: 51.4, frasco: { mana: 310, dura: 3, usos: 7 }, ...f }, r = L.simular(x, { vezes: 1 });
  for (const T of [10, 30, 60]) { const s = L.formulas.sustento(x, T); teste(`mana ${n} em ${T} s`, Math.abs(r[T].tempoAtacando - s) < 0.13 && Math.abs(r[T].dps / (100 * x.velocidade) - s) < 0.13, [r[T].dps / (100 * x.velocidade), s]); }
}
teste('luta de 3 s com mana cheia é rajada', L.simular({ velocidade: 1, custo: 100, danoPorUso: 10, mana: 673, manaPorSegundo: 0 }, { vezes: 1 })[3].tempoAtacando === 1);
teste('mesma semente, mesmo resultado', roda({}) === roda({}));
console.log(`energia: Path of Building ${C.pob.disparosPorSegundo.toFixed(4)}, fórmula ${conta.toFixed(4)}, simulação ${sim.toFixed(4)} por segundo | ${ok} ok, ${ruim} falhas`); process.exitCode = ruim ? 1 : 0;
