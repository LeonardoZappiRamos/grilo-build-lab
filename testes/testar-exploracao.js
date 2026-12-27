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
const torto = D.finalistas([f('Falsa', 'Spell', [m(9e6, { conferido: 7000 })]), f('Certa', 'Spell', [m(10, { conferido: 10 })])]);
teste('número que a conferência não repete não vira finalista, e fica registrado', torto.specs.length === 1 && torto.specs[0].gema === 'Certa' && torto.naoRepete === 1);
// Regressão com o Path of Building: habilidade concedida pela arma (a Bone Blast perdia o grupo de gemas quando a busca trocava a arma, e saía com um número que não existia)
const { spawnSync } = require('child_process'), { LUAJIT } = require('../otimizador/lista.js'), tmp = path.join(__dirname, 'ficha', 'tmp-limpeza');
const spec = { partidas: [{ gema: 'Bone Blast', id: null, arma: 'wand', suportes: ['Considered Casting', 'Extraction'] }] }, etapa = JSON.parse(fs.readFileSync(path.join(R, 'otimizador/etapaA.json'), 'utf8'));
const acha = o => { if (!o || typeof o !== 'object') return null; if (o.gema === 'Bone Blast' && o.id && o.arma === 'wand') return o; for (const k in o) { const r = acha(o[k]); if (r) return r; } return null; }, bb = acha(etapa);
if (bb) { spec.partidas[0].id = bb.id; spec.partidas[0].suportes = bb.suportes || spec.partidas[0].suportes; }
try { fs.writeFileSync(tmp + '-s.json', JSON.stringify(spec)); fs.writeFileSync(tmp + '-c.json', JSON.stringify({ gatilhos: [], incertos: [] }));
  const r = spawnSync(LUAJIT, ['grilo-via2.lua', 'combinar', 'limpeza', 'Sorceress', 'Stormweaver', '../testes/ficha/tmp-limpeza-s.json', '../testes/ficha/tmp-limpeza-c.json', '../testes/ficha/tmp-limpeza-r.json', 'Bone Blast'], { cwd: path.join(R, 'pob'), encoding: 'utf8', windowsHide: true, timeout: 170000 });
  const s = fs.existsSync(tmp + '-r.json') ? JSON.parse(fs.readFileSync(tmp + '-r.json', 'utf8')) : null; teste('vestir e tirar cada peça devolve o mesmo dano', s && s.testadas > 100 && s.base > 0 && s.sujas.length === 0, s ? s.sujas : (r.stderr || r.stdout || '').slice(-300));
  // Joia rara tem tabela de atributos própria: pela tabela das outras peças ela saía sem nenhuma linha, e a árvore nunca pegava encaixe
  spawnSync(LUAJIT, ['grilo-via2.lua', 'combinar', 'provaJoias', 'Sorceress', 'Stormweaver', '../testes/ficha/migra-base.json', '../testes/ficha/tmp-limpeza-j.json'], { cwd: path.join(R, 'pob'), encoding: 'utf8', windowsHide: true, timeout: 170000 });
  const jo = fs.existsSync(tmp + '-j.json') ? JSON.parse(fs.readFileSync(tmp + '-j.json', 'utf8')) : null; teste('joia rara sai com atributos, melhora a build e vai para os encaixes', jo && jo.raras.linhas.length >= 2 && jo.raras.ganho > 0 && jo.encaixesComJoia > 5, jo && jo.raras);
  // Efeito da magia disparada: desligar e religar tem de devolver o mesmo dano (Wither 5 já virou 15), e Frost Bomb a cada 12 s ou menos fica sempre no alvo
  spawnSync(LUAJIT, ['grilo-via2.lua', 'combinar', 'combate', 'Sorceress', 'Stormweaver', '../testes/ficha/migra-base.json', '../testes/ficha/tmp-limpeza-b.json'], { cwd: path.join(R, 'pob'), encoding: 'utf8', windowsHide: true, timeout: 170000 });
  const cb = fs.existsSync(tmp + '-b.json') ? JSON.parse(fs.readFileSync(tmp + '-b.json', 'utf8')).cobertura : null; teste('efeito da magia disparada: vai e volta com o mesmo dano e cobre pelo tempo do jogo', cb && Math.abs(cb.volta / cb.com - 1) < 0.001 && cb.dura === 12 && Math.abs(cb.parte - Math.min(1, cb.porSegundo * 12)) < 1e-6, cb);
  // Habilidade de várias partes com gatilho: a soma tem de fechar. Já saiu 196 vezes maior, porque o motor dividia as partes pela magia disparada
  for (const q of ['Solar Orb|sceptre|Cast on Critical|Comet|so', 'Spear of Solaris|spear|Cast on Block|Frost Bomb|so', 'Haemorrhage|sword1d|Elemental Invocation|Comet|so']) {
    fs.rmSync(tmp + '-x.json', { force: true }); spawnSync(LUAJIT, ['grilo-via2.lua', 'combinar', 'salto', 'Warrior', 'Titan', '../otimizador/etapaA.json', '-', '../testes/ficha/tmp-limpeza-x.json', q], { cwd: path.join(R, 'pob'), encoding: 'utf8', windowsHide: true, timeout: 170000 });
    const s = fs.existsSync(tmp + '-x.json') ? JSON.parse(fs.readFileSync(tmp + '-x.json', 'utf8')) : null; teste('a soma fecha com gatilho: ' + q.split('|').slice(0, 1), s && s.com && s.com.total >= s.sem.total * 0.9 && s.com.total - s.com.disparo < 1.4 * s.sem.total, s && [s.sem, s.com]);
  }
} finally { for (const x of ['s', 'c', 'r', 'j', 'x', 'b']) fs.rmSync(`${tmp}-${x}.json`, { force: true }); }
// luta
const base = { velocidade: 4, custo: 50, danoPorUso: 100, mana: 500, manaPorSegundo: 0, frasco: {} }, seca = L.simular(base), cheia = L.simular({ ...base, custo: 0 });
teste('sem custo, o dano é o mesmo em 3 e em 60 s', Math.abs(cheia[3].dps - 400) < 1 && Math.abs(cheia[60].dps - 400) < 1);
teste('dez usos de mana: rajada cheia em 3 s, um sexto em 60 s', seca[3].dps > 300 && seca[60].dps < 25, [seca[3].dps, seca[60].dps]);
teste('frasco de mana devolve ataque', L.simular({ ...base, frasco: { mana: 300, dura: 3, usos: 5 } })[60].dps > seca[60].dps * 2);
const g = { fontes: [{ porUso: 1, energia: 100 }], custo: 200, maximo: 200, dano: 1000 }, com = L.simular({ ...base, custo: 0, manaPorSegundo: 10, gatilho: { ...g, custoMana: 100 } }), sem = L.simular({ ...base, custo: 0, manaPorSegundo: 10, gatilho: g });
teste('magia disparada que paga mana dispara menos na luta longa', com[60].disparosPorSegundo < sem[60].disparosPorSegundo * 0.3 && sem[60].disparosPorSegundo > 1.9, [com[60].disparosPorSegundo, sem[60].disparosPorSegundo]);
const { conferir } = require('../otimizador/conferir-v3.js'), boa = JSON.parse(fs.readFileSync(path.join(__dirname, 'ficha/migra-base.json'), 'utf8'));
teste('conferidor aceita a build certa', conferir(boa, 'Sorceress').erro.length === 0, conferir(boa, 'Sorceress').erro);
teste('conferidor acha ponto solto', /soltos/.test(conferir({ ...boa, principal: boa.principal.slice(12) }, 'Sorceress').erro.join()));
teste('conferidor acha começo de outra classe', /soltos/.test(conferir(boa, 'Warrior').erro.join()));
teste('conferidor acha cajado com foco', /duas mãos/.test(conferir({ ...boa, itens: [{ slot: 'Weapon 1', base: 'Reaping Staff' }, { slot: 'Weapon 2', base: 'Tasalian Focus' }] }, 'Sorceress').erro.join()));
const ptsMA = [42459, 27144, 18262, 30726, 50042, 1276, 45394, 34463, 34566, 49874];
teste('ponto de ascensão grátis não conta no limite, mas o nono pago conta', !/8 pontos/.test(conferir({ ...boa, ascensaoNos: ptsMA }, 'Duelist').erro.join()) && /8 pontos/.test(conferir({ ...boa, ascensaoNos: [...ptsMA, 57008] }, 'Duelist').erro.join()));
const Av = require('../otimizador/avaliar.js'), lenta = Av.fichaDeLuta({ velocidade: 0.5, custo: 0, habilidade: 1000, rajada: 1000, mana: 100, manaPorSegundo: 1, frasco: {} }), lr = L.simular(lenta);
teste('habilidade carregada não bate no instante zero', lr[3].dps <= 1000 && lr[60].dps > 900, [lr[3].dps, lr[60].dps]);
const cand = (rajada, longo, limpa, ehp) => ({ rajada, sustentado: { 60: longo }, limpeza: { dps: limpa }, sobrevivencia: { ehp }, mobilidade: { velocidade: 1 } });
teste('Pareto: quem é melhor em uma medida não é dominado', !Av.domina(cand(9, 9, 9, 1), cand(1, 1, 1, 2)) && Av.domina(cand(9, 9, 9, 3), cand(1, 1, 1, 2)));
const ord = Av.ordenar([{ ...cand(9, 9, 9, 9), valida: false, sustentado: { 30: 9, 60: 9 } }, { ...cand(1, 1, 1, 1), valida: true, sustentado: { 30: 1, 60: 1 } }]);
teste('build sem atributo para o próprio equipamento não disputa', ord[0].valida && ord[0].naFrente && !ord[1].naFrente, ord);
const Pl = require('../otimizador/plano.js'), et = (nivel, dps, x = {}) => ({ nivel, dps, ehp: 100, principal: [], suportes: [], passivas: [], ...x }), pr = (gema, arma, l) => ({ spec: { gema, arma }, etapas: l });
const cam = Pl.caminho([pr('Cedo', 'wand', [et(4, 50, { principal: [1, 2] }), et(9, 100, { principal: [1, 2] }), et(50, 200)]), pr('Tarde', 'wand', [et(9, 105, { principal: [2, 3] }), et(50, 9000, { principal: [2, 3] })])]);
teste('começa com o que existe no nível 4, só troca quando compensa e conta o reembolso', cam.map(e => e.gema).join() === 'Cedo,Tarde,Tarde' && cam[1].trocouHabilidade && cam[1].reembolsar === 1, cam);
teste('5% a mais não paga a troca de habilidade', Pl.caminho([pr('Cedo', 'wand', [et(4, 50), et(9, 100), et(50, 200)]), pr('Quase', 'wand', [et(9, 105), et(50, 210)])]).every(e => e.gema === 'Cedo'));
const op3 = Pl.tresOpcoes([['Barato', 0.5, 0.05], ['Meio', 8, 0.12], ['Caro', 40, 0.2], ['Desliga', 0.1, 0.9, ['faltam 20 de Força']], ['Inutil', 0.1, 0]].map(([nome, preco, nota, desliga = []]) => ({ slot: 'Amulet', nome, base: 'Stellar Amulet', preco, nota, desliga })), 'Standard')[0];
teste('três opções: econômica, do meio e a melhor; peça que desliga a build não entra', op3.economica.nome === 'Barato' && op3.intermediaria.nome === 'Meio' && op3.melhor.nome === 'Caro');
teste('vendedor não é inventado e há link de busca', op3.melhor.vendedor === null && op3.melhor.moeda === 'Divine' && /^https:\/\/www\.pathofexile\.com\/trade2\//.test(op3.melhor.link));
console.log(`${ok} ok, ${ruim} falhas`); process.exit(ruim ? 1 : 0);
