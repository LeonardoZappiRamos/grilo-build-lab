// Junta tudo o que foi medido num JSON só, e imprime o resumo por ascensão. node otimizador/relatorio-v3.js <saida.json> [prefixo]
'use strict';
const fs = require('fs'), path = require('path'), { RAIZ, ler, gravar } = require('./descobrir.js'), { LISTA, pasta } = require('./pilotos.js'), { conferir } = require('./conferir-v3.js');
const tem = f => fs.existsSync(f) ? ler(f) : null, r1 = x => typeof x === 'number' ? Math.round(x * 10) / 10 : x;
function montar(pre = 'V3') {
  const ref = tem(path.join(RAIZ, 'v3/referencia.json')), out = [];
  for (const [classe, asc] of LISTA) {
    const p = pasta(pre, asc), d = path.join(RAIZ, p), a = tem(path.join(d, 'avaliacao.json')); if (!a) { out.push({ classe, asc, falta: 'sem avaliação' }); continue; }
    const part = tem(path.join(d, 'partidas.json')), cort = tem(path.join(d, 'cortes-finais.json')), specs = tem(path.join(d, 'specs.json')) || [], plano = tem(path.join(d, 'plano.json')), e = fs.readdirSync(d).filter(f => /^e-\d+\.json$/.test(f)).flatMap(f => ler(path.join(d, f)).feitas);
    const enc = e.filter(x => !x.erro).flatMap(x => x.melhores.flatMap(m => (m.dependencias || []).filter(y => y.encadeada).map(y => ({ gema: x.gema, arma: x.arma, peca: y.peca, sozinha: r1(100 * ((y.sozinha || 0) - 1)), semEla: r1(100 * (y.semEla - 1)) }))));
    const g = ref && ref.guias[asc.replace(/ /g, '')]; let real = null;
    if (g) { const na = part.triadas ? fs.readdirSync(d).filter(f => /^t-\d+\.json$/.test(f)).flatMap(f => ler(path.join(d, f)).triadas).sort((x, y) => y.melhor - x.melhor) : [], i = na.findIndex(x => x.gema === g.gema && x.arma === g.arma), j = na.findIndex(x => x.gema === g.gema); real = { ...g, triada: i >= 0 || j >= 0, posicao: i >= 0 ? i + 1 : j >= 0 ? j + 1 : null, de: na.length, explorada: part.partidas.some(x => x.gema === g.gema), finalista: specs.some(x => x.gema === g.gema), pecasAchadas: g.pecas.filter(n => e.some(x => (x.melhores || []).some(m => m.itens.includes(n)))), linhagemAchada: (g.linhagem || []).filter(n => e.some(x => (x.melhores || []).some(m => m.linhagem === n))) }; }
    out.push({ classe, asc, triadas: part.triadas, semDano: (part.semDano || []).length, exploradas: part.partidas.length, contas: part.contas + e.reduce((s, x) => s + (x.contas || 0), 0), segundosDeCalculo: e.reduce((s, x) => s + (x.segundos || 0), 0), erros: e.filter(x => x.erro).map(x => x.gema + ': ' + x.erro), naoRepetiram: cort ? cort.cortes.filter(c => c.conferido !== undefined).length : 0, combinacoes: cort && cort.total,
      candidatas: a.candidatas.map(c => { const m = ler(path.join(d, c.arquivo)); return { ...c, conferencia: conferir(m, classe), suportes: m.suportes, efeitos: (m.efeitos || []).map(x => x.gema), isolado: m.isolado, sensibilidade: m.sensibilidade, joias: m.joias && m.joias.raras }; }), melhores: a.melhores, encadeadas: enc.sort((x, y) => x.semEla - y.semEla).slice(0, 12), real, plano, tempo: tem(path.join(d, 'tempo.json')) });
  }
  // o que se repete entre as ascensões, para investigar e não para esconder
  const conta = f => { const c = {}; for (const a of out) for (const x of new Set((a.candidatas || []).flatMap(f))) if (x) (c[x] = c[x] || []).push(a.asc); return Object.fromEntries(Object.entries(c).filter(([, l]) => l.length > 2).sort((x, y) => y[1].length - x[1].length)); };
  return { em: new Date().toISOString(), pilotos: out, repeticao: { habilidades: conta(c => [c.gema]), itens: conta(c => c.itens || []), linhagem: conta(c => [c.linhagem]), gatilhos: conta(c => [c.gatilho && c.gatilho + ' + ' + c.disparada]) } };
}
module.exports = { montar };
if (require.main === module) { const r = montar(process.argv[3]); gravar(process.argv[2], r); const n = x => Math.round(x).toLocaleString('pt-BR');
  for (const a of r.pilotos) { console.log('\n' + a.asc, a.falta || `triadas ${a.triadas}, exploradas ${a.exploradas}, contas ${n(a.contas)}, ${n(a.segundosDeCalculo)} s`); if (a.falta) continue; for (const c of a.candidatas) console.log(' ', c.invest.slice(0, 3), c.nome, '|', (c.itens || []).join('+'), '|', c.linhagem || '-', '| 3s', n(c.rajada), '30s', n(c.sustentado[30]), '60s', n(c.sustentado[60]), 'ehp', n(c.sobrevivencia.ehp), c.conferencia.erro.join('; ')); console.log('  real', JSON.stringify(a.real)); console.log('  encadeadas', a.encadeadas.slice(0, 4).map(x => `${x.gema}: ${x.peca} sozinha ${x.sozinha}%, sem ela ${x.semEla}%`).join(' | ')); }
  console.log('\nrepete', JSON.stringify(r.repeticao)); }
