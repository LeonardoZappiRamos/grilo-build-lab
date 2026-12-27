// A segunda via de descoberta (combinações): cotas, motivo de cada corte, identidade do pacote e conta do disparo. Inclui uma prova rápida no motor de verdade.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process');
const D = require('../otimizador/combinar.js'), { LUAJIT } = require('../otimizador/lista.js'), RAIZ = path.join(__dirname, '..');
let ok = 0; const falhas = [], teste = (n, c, d) => { if (c) ok++; else falhas.push(n + (d === undefined ? '' : ' ' + JSON.stringify(d))); };
const lua = fs.readFileSync(path.join(RAIZ, 'pob/grilo-combinar.lua'), 'utf8'), js = fs.readFileSync(path.join(RAIZ, 'otimizador/combinar.js'), 'utf8');

// nenhuma build escrita à mão
for (const n of ['Brotherhood', 'Painter', "Ming's", 'animeprincess', 'Anime Princess', 'Stormweaver']) teste('nada de nome fixo no motor: ' + n, !lua.includes(n) && !js.replace(/^\/\/.*$/gm, '').includes(n));

// cotas e cortes
const pac = (gatilho, linhas) => ({ gatilho, disparada: 'Comet', itens: linhas.map(l => ({ item: l[0], total: l[1], disparo: l[2], porSegundo: 1, junto: l[4] || 0 })), todos: linhas.map(l => l.slice(0, 4)) });
const v = (gema, arma, sozinha, pacotes) => ({ gema, id: gema, arma, suportes: [], sozinha, sozinhaComItem: sozinha * 1.2, pacotes });
const fortes = Array.from({ length: 40 }, (_, i) => v('Forte' + i, 'staff', 1e6 + i, [pac('G1', [['', 1.1e6 + i, 1e5, 50], ['X', 1.2e6 + i, 1.1e5, 51]])]));
const base = [...fortes, v('Fraca', 'staff', 1000, [pac('G1', [['', 3000, 2000, 10], ['Chave', 9000, 8000, 40]]), pac('Cast on Dodge', [['', 9e9, 9e9, 99]]), pac('G2', [['', 1000, 0, 0]])]), v('Fraca', 'wand', 900, [pac('G1', [['', 2900, 2000, 10], ['Chave', 8000, 7000, 40]])])];
const r = D.sementes(base), chave = r.sementes.find(s => s.gema === 'Fraca' && s.item === 'Chave');
teste('habilidade fraca com o item que destrava segue adiante', !!chave, r.sementes.length);
teste('o item que destrava é reconhecido pela energia', r.itensQueDestravam.includes('Chave'));
// O corte fixo de 25% escondia estes casos. Agora só sai quem perde em tudo para outro item.
const corte = D.sementes([v('A', 'staff', 10, [pac('G1', [['', 100, 50, 10], ['Quase', 120, 70, 12.4], ['Pior', 110, 60, 11], ['SoDano', 200, 90, 10]])])]);
teste('item que dá 24% de energia não é mais escondido', corte.itensQueDestravam.includes('Quase'), corte.itensQueDestravam);
teste('item pior que outro em tudo não ocupa vaga, e item que não mexe na energia não conta como chave', !corte.itensQueDestravam.includes('Pior') && !corte.itensQueDestravam.includes('SoDano'), corte.itensQueDestravam);
teste('todo corte tem motivo', r.cortes.length > 0 && r.cortes.every(c => c.motivo && c.gema && c.gatilho));
teste('rolar sem parar vai para a testar, não some', r.cortes.some(c => /^a testar/.test(c.motivo)) && !r.sementes.some(s => s.gatilho === 'Cast on Dodge'));
teste('gatilho que não dispara é cortado com motivo', r.cortes.some(c => c.gatilho === 'G2' && /não dispara/.test(c.motivo)));
const vistos = new Set([...r.sementes, ...r.cortes].map(D.identidade)); teste('nenhum pacote some calado', base.every(b => b.pacotes.every(p => p.itens.every(i => vistos.has(D.identidade({ ...b, gatilho: p.gatilho, item: i.item }))))));
teste('mesma entrada em outra ordem, mesmas sementes', JSON.stringify(D.sementes(base.slice().reverse()).sementes.map(D.identidade).sort()) === JSON.stringify(r.sementes.map(D.identidade).sort()));

// identidade
const a = { gema: 'Spark', arma: 'staff', gatilho: 'G1', disparada: 'Comet', itens: ['A', 'B'] };
teste('identidade não depende da ordem dos itens', D.identidade(a) === D.identidade({ ...a, itens: ['B', 'A'] }));
teste('outro gatilho, outra magia ou outro item é outra candidata', new Set([a, { ...a, gatilho: 'G2' }, { ...a, disparada: 'Snap' }, { ...a, itens: ['A'] }, { ...a, gatilho: null }].map(D.identidade)).size === 5);

// finalistas
const f = D.finalistas(Array.from({ length: 12 }, (_, i) => ({ semente: { gema: i < 6 ? 'Repete' : 'H' + i, id: 'i', arma: 'staff', gatilho: i === 11 ? 'G2' : 'G1', item: 'I' + i }, magias: [{ disparada: 'Comet', total: 1000 - i, segundo: 'S' }] })).concat({ semente: { gema: 'Quebrada', gatilho: 'G1' }, erro: 'x' }), base);
teste('no máximo duas por habilidade', f.specs.filter(s => s.gema === 'Repete').length === 2); teste('a melhor de cada gatilho entra', f.specs.some(s => s.gatilho === 'G2')); teste('referência sem gatilho entra na mesma régua', f.specs.filter(s => !s.gatilho).length === 3); teste('erro de conta vira corte com motivo', f.cortes.some(c => /erro na conta/.test(c.motivo)));

// campanha: pares das regras, não de lista digitada
const c = D.campanha([{ gema: 'Gasta', criadora: 'Cria' }], [{ gema: 'Gasta', arma: 'staff', dps: 5, id: 1 }, { gema: 'Gasta', arma: 'bow', dps: 50, id: 2 }, { gema: 'Solo', arma: 'staff', dps: 9, id: 3 }], ['staff']);
teste('campanha compara o par, a mesma sozinha e as fortes', c.map(x => x.nome).join() === 'Gasta + Cria,Gasta,Solo' && c.every(x => x.arma === 'staff'), c.map(x => x.nome));

// os quatro campos que a auditoria lê
const cand = D.candidata({ spec: { gema: 'Spark', gatilho: 'G', disparada: 'Comet', itens: ['Luva', 'Anel'], arma: 'staff' }, invest: 'medio', final: { dps: 1 } }, { Luva: 'Gloves', Anel: 'Ring 1' });
teste('campos ativa, gatilho, disparada e anel', cand.ativa === 'Spark' && cand.gatilho === 'G' && cand.disparada === 'Comet' && cand.anel === 'Anel'); teste('sem anel único o campo fica vazio', D.candidata({ spec: { gema: 'S', itens: ['Luva'] }, final: {} }, { Luva: 'Gloves' }).anel === null);

// exigências iguais e mana
const fecha = f => D.candidata({ spec: { gema: 'S' }, final: { dps: 100, espiritoLivre: 0, falta: 0, res: [75, 75, 75, 0], ...f } }, {});
teste('resistência aberta vira pendência', fecha({}).pendencias.length === 0 && fecha({ res: [40, -5, -5, 40] }).pendencias.length === 1); teste('falta de atributo e de Espírito viram pendência', fecha({ falta: 3, espiritoLivre: -10 }).pendencias.length === 2);
teste('dano sem frasco segue a mana', fecha({ manaPorSegundo: 100, manaRecupera: 25 }).dpsSemFrascoDeMana === 25 && fecha({ manaPorSegundo: 0, manaRecupera: 5 }).dpsSemFrascoDeMana === 100);
// duas largadas do mesmo pacote viram uma candidata, a de maior nota
const m2 = (nota, foco) => ({ spec: { ...a, foco }, invest: 'medio', final: { dps: nota, nota } }), res2 = D.resultado({ classe: 'C', asc: 'A', montadas: [m2(1), m2(2, 'disparo')], slots: {}, sementes: { cortes: [], semDano: [], sementes: [] }, cortesFinais: [], cargas: { incertos: [] }, campanhas: [] });
teste('duas largadas, uma candidata', res2.candidatas.length === 1 && res2.candidatas[0].largada === 'disparo' && res2.candidatas[0].largadas === 2);
// o motor de sempre não muda por causa desta via
teste('o motor de sempre não tem o modo novo', !fs.readFileSync(path.join(RAIZ, 'pob/grilo-otimizar.lua'), 'utf8').includes('modo == "combinar"'));

// prova no motor: a mesma Spark com e sem o anel que converte raio em frio. O teste escolhe o caso; o motor não conhece nenhum.
const sonda = (...x) => new Promise(res => { const p = spawn(LUAJIT, ['grilo-via2.lua', 'combinar', 'sonda', 'Sorceress', 'Stormweaver', ...x], { cwd: path.join(RAIZ, 'pob'), windowsHide: true }); let t = ''; p.stdout.on('data', d => t += d); p.stderr.on('data', d => t += d); p.on('exit', () => { const l = t.split(/\r?\n/).find(l => l.startsWith('R\t')); const q = l ? l.split('\t') : [], n = k => Number(q[q.indexOf(k) + 1]); res({ dps: n('dps'), rajada: n('rajada'), sem: n('sem'), disparos: n('disparos'), energia: n('energia/s'), max: n('max'), uso: n('uso real') }); }); });
(async () => {
  const E = 'Cast on Elemental Ailment', [semAnel, comAnel, deNovo, canal] = await Promise.all([sonda('staff', 'Spark', E, 'Comet', ''), sonda('staff', 'Spark', E, 'Comet', 'Call of the Brotherhood'), sonda('staff', 'Spark', E, 'Comet', 'Call of the Brotherhood'), sonda('staff', 'Flameblast', E, 'Comet', '')]);
  teste('motor: o disparo soma dano à Spark', semAnel.rajada > semAnel.sem && semAnel.disparos > 0, semAnel);
  teste('motor: o anel gera mais energia', comAnel.energia > semAnel.energia * 1.1, [semAnel.energia, comAnel.energia]);
  teste('motor: a taxa nunca passa do que a energia paga', [semAnel, comAnel].every(x => x.disparos <= x.energia / x.max * 1.001), [semAnel, comAnel]);
  teste('motor: mesma conta, mesmo número', JSON.stringify(comAnel) === JSON.stringify(deNovo), [comAnel, deNovo]);
  teste('motor: habilidade carregada não gera energia a cada estágio', canal.uso < 0.2, canal);
  console.log(`${ok} passaram, ${falhas.length} falharam`); for (const x of falhas) console.log('FALHOU', x); process.exit(falhas.length ? 1 : 0);
})();
