// A busca em etapas (V3) e o simulador de luta, sem abrir o Path of Building: cotas, fronteira, mana e nada escrito à mão.
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), D = require('../otimizador/descobrir.js'), L = require('../motor/luta.js');
let ok = 0, ruim = 0; const teste = (n, c, x) => { if (c) ok++; else { ruim++; console.log('FALHOU', n, x === undefined ? '' : JSON.stringify(x)); } };
const lua = fs.readFileSync(path.join(R, 'pob/grilo-v3.lua'), 'utf8') + fs.readFileSync(path.join(R, 'pob/grilo-caminho.lua'), 'utf8'), js = fs.readFileSync(path.join(R, 'otimizador/descobrir.js'), 'utf8');
for (const n of ['Stormweaver', 'Invoker', 'Titan', 'Deadeye', 'Lich', 'Master at Arms', "Atziri's Disdain", 'Astramentis', 'Brotherhood', 'Bone Blast', 'Flameblast']) teste('nenhum nome de build no motor: ' + n, !lua.includes(n) && !js.includes(n));
teste('os níveis fictícios de amuleto não voltaram', !/\+12 to Level|\+12 de n/.test(fs.readFileSync(path.join(R, 'pob/grilo-combinar.lua'), 'utf8')));
const t = (gema, arma, tipo, sozinha, melhor, gatilhos, x = {}) => ({ gema, id: gema, arma, tipo, suportes: [], sozinha: { total: sozinha, rajada: x.rajada || sozinha, sustenta: x.sustenta === undefined ? 1 : x.sustenta }, melhor, gatilhos: gatilhos || {}, contas: 1 });
const magias = Array.from({ length: 40 }, (_, i) => t('Magia' + i, 'wand', 'Spell', 1e6 - i, 2e6 - i, { G1: { disparada: 'A', total: 2e6 - i } }));
const triadas = [...magias, t('Golpe', 'sword1', 'Attack', 1000, 2000), t('Lacaio', 'sceptre', 'Minion', 500, 900), t('Zero', 'bow', 'Attack', 1, 90000), t('Sede', 'staff', 'Spell', 3000, 4000, {}, { rajada: 9e9, sustenta: 0.1 }), t('Raro', 'staff', 'Spell', 10, 11, { G2: { disparada: 'B', total: 11 } })];
const p = D.partidas(triadas), tem = g => p.partidas.find(x => x.gema === g);
teste('quarenta magias mais fortes não tiram o ataque nem o lacaio', !!tem('Golpe') && !!tem('Lacaio'));
teste('a fraca que cresce com uma peça segue', !!tem('Zero')); teste('a forte que fica sem mana segue', !!tem('Sede')); teste('todo gatilho leva alguém', !!tem('Raro'));
teste('nenhuma some calada', triadas.every(x => tem(x.gema) || p.cortes.some(c => c.gema === x.gema && c.motivo)));
teste('mesma lista em outra ordem, mesmas partidas', JSON.stringify(D.partidas(triadas.slice().reverse()).partidas.map(x => x.gema).sort()) === JSON.stringify(p.partidas.map(x => x.gema).sort()));
const m = (total, x = {}) => ({ itens: [], nos: [], total, sustenta: 1, passos: [], dependencias: [], ...x }), f = (gema, tipo, melhores) => ({ gema, id: gema, arma: 'a', tipo, suportes: [], melhores });
const fin = D.finalistas([...Array.from({ length: 12 }, (_, i) => f('M' + i, 'Spell', [m(1000 - i)])), f('Golpe', 'Attack', [m(5)]), f('Lacaio', 'Minion', [m(3)]), f('Liga', 'Spell', [m(20, { dependencias: [{ peca: 'X', encadeada: true }] })]), f('Rola', 'Spell', [m(5000, { gatilho: 'Cast on Dodge', disparada: 'Z' })])]);
teste('finalistas guardam ataque, magia e lacaio', ['Golpe', 'Lacaio', 'M0'].every(g => fin.specs.some(s => s.gema === g)) && fin.specs.length === 8, fin.specs.map(s => s.gema));
teste('finalistas guardam a combinação que só rende junta', fin.specs.some(s => s.gema === 'Liga'));
teste('gatilho com frequência suposta sai marcado', fin.specs.filter(s => s.gatilho === 'Cast on Dodge').every(s => s.supoe));
// luta
const base = { velocidade: 4, custo: 50, danoPorUso: 100, mana: 500, manaPorSegundo: 0, frasco: {} }, seca = L.simular(base), cheia = L.simular({ ...base, custo: 0 });
teste('sem custo, o dano é o mesmo em 3 e em 60 s', Math.abs(cheia[3].dps - 400) < 1 && Math.abs(cheia[60].dps - 400) < 1);
teste('dez usos de mana: rajada cheia em 3 s, um sexto em 60 s', seca[3].dps > 300 && seca[60].dps < 25, [seca[3].dps, seca[60].dps]);
teste('frasco de mana devolve ataque', L.simular({ ...base, frasco: { mana: 300, dura: 3, usos: 5 } })[60].dps > seca[60].dps * 2);
const g = { fontes: [{ porUso: 1, energia: 100 }], custo: 200, maximo: 200, dano: 1000 }, com = L.simular({ ...base, custo: 0, manaPorSegundo: 10, gatilho: { ...g, custoMana: 100 } }), sem = L.simular({ ...base, custo: 0, manaPorSegundo: 10, gatilho: g });
teste('magia disparada que paga mana dispara menos na luta longa', com[60].disparosPorSegundo < sem[60].disparosPorSegundo * 0.3 && sem[60].disparosPorSegundo > 1.9, [com[60].disparosPorSegundo, sem[60].disparosPorSegundo]);
console.log(`${ok} ok, ${ruim} falhas`); process.exit(ruim ? 1 : 0);
