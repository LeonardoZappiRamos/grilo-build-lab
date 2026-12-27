// Confere cada build montada por conta própria, sem o Path of Building: árvore ligada ao começo da classe, travas, número de pontos, armas que cabem nas mãos,
// peça única repetida, suporte repetido, atributos e Espírito.   node otimizador/conferir-v3.js <pasta> [pasta...]
'use strict';
const fs = require('fs'), path = require('path'), O = require('./ordem.js'), { RAIZ, ler } = require('./descobrir.js');
const COMECO = { Marauder: 'MARAUDER', Warrior: 'MARAUDER', Ranger: 'RANGER', Huntress: 'RANGER', Duelist: 'DUELIST', Mercenary: 'DUELIST', Witch: 'WITCH', Sorceress: 'WITCH', Templar: 'TEMPLAR', Druid: 'TEMPLAR', Monk: 'SIX', Shadow: 'SIX' };
let N = null, V = null;
function arvore() { if (N) return; const w = {}; new Function('window', fs.readFileSync(path.join(__dirname, '../dados/arvore.js'), 'utf8'))(w); N = w.ARVORE.nos; V = new Map(); const p = (a, b) => { if (!V.has(a)) V.set(a, new Set()); V.get(a).add(b); }; for (const [a, n] of Object.entries(N)) for (const b of n.l || []) if (b !== 'root') { p(+a, +b); p(+b, +a); } }
const base = raw => { const l = String(raw || '').split('\n').map(s => s.trim()).filter(s => s && !/^Rarity|^Unique ID|^Item Class/i.test(s)); return l; };
const DUAS = /Staff$|Greatsword|Greathammer|Greataxe|Maul$|Crossbow|Talisman/;
function conferir(m, classe, nivel = 90) {
  arvore(); const erro = [], pontos = (m.principal || []).map(Number), S = new Set(pontos), asc = (m.ascensaoNos || []).map(Number);
  const ini = Object.entries(N).filter(([, n]) => (n.l || []).includes('root')).map(([i, n]) => [+i, n.n]), meu = ini.find(([, n]) => n === COMECO[classe]) || ini.find(([, n]) => !Object.values(COMECO).filter(x => x !== 'SIX').includes(n));
  if (!meu) erro.push('não achei o começo da classe'); else { const vis = new Set(), q = [...(V.get(meu[0]) || [])].filter(x => S.has(x)); q.forEach(x => vis.add(x)); while (q.length) for (const y of V.get(q.pop()) || []) if (S.has(y) && !vis.has(y)) { vis.add(y); q.push(y); } const soltos = pontos.filter(x => !vis.has(x) && x !== meu[0]); if (soltos.length) erro.push(`${soltos.length} pontos soltos da árvore: ${soltos.slice(0, 5).join(', ')}`); }
  if (!O.fimLegal({ principal: pontos, ascensao: asc })) erro.push('tem ponto trancado sem quem o abre');
  const teto = nivel - 1 + 4 * 6 + 1; if (pontos.length > teto) erro.push(`${pontos.length} pontos, o máximo é ${teto}`); // de graça pelo texto do jogo: a opção escolhida (artefatos de uma cultura) e a Weapon Mastery que vem com Manifold Master
  const pagos = asc.filter(x => N[x] && N[x].f !== 16 && N[x].f !== 32 && !/^Weapon Mastery:/.test(N[x].n)); if (pagos.length > 8) erro.push('mais de 8 pontos de ascensão');
  const it = {}; for (const x of m.itens || []) it[x.slot] = x; const nomes = Object.values(it).filter(x => x.unico).map(x => x.unico).filter(x => typeof x === 'string'); if (new Set(nomes).size < nomes.length) erro.push('única repetida: ' + nomes.filter((x, i) => nomes.indexOf(x) !== i).join(', '));
  const w1 = it['Weapon 1'], w2 = it['Weapon 2'], bw = w1 && (w1.base || base(w1.raw)[1] || ''); if (w1 && w2 && DUAS.test(bw) && !/Quiver/i.test(w2.base || base(w2.raw)[1] || '')) erro.push(`arma de duas mãos (${bw}) junto com outra peça na segunda mão`);
  const s = m.suportes || []; if (new Set(s).size < s.length) erro.push('suporte repetido'); if (s.length > 5) erro.push('mais de cinco suportes');
  const f = m.final || {}; if (f.falta > 0.01) erro.push('falta atributo'); if (f.espiritoLivre < 0) erro.push('falta Espírito'); if (!(f.dps > 0)) erro.push('sem dano');
  const aviso = []; if (f.res) ['fogo', 'frio', 'raio'].forEach((n, i) => { if (f.res[i] < 75) aviso.push(`resistência a ${n} em ${Math.round(f.res[i])}%`); });
  return { erro, aviso };
}
module.exports = { conferir };
if (require.main === module) { let ruim = 0, n = 0; const C = { Stormweaver: 'Sorceress', MasteratArms: 'Duelist', Invoker: 'Monk', Titan: 'Warrior', Deadeye: 'Ranger', Lich: 'Witch' }; for (const p of process.argv.slice(2)) for (const f of fs.readdirSync(path.join(RAIZ, p)).filter(f => /^m-\d+-\w+\.json$/.test(f))) { const m = ler(path.join(RAIZ, p, f)), r = conferir(m, C[p.replace(/^.*?-/, '')] || 'Sorceress'); n++; if (r.erro.length) { ruim++; console.log(p, f, m.spec.nome, r.erro.join('; ')); } if (r.aviso.length && m.invest !== 'entrada') console.log('  aviso', p, f, r.aviso.join('; ')); } console.log(`${n} builds, ${ruim} com erro`); process.exitCode = ruim ? 1 : 0; }
