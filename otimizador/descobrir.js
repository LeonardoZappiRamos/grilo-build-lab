// Descoberta V3, em etapas. node otimizador/descobrir.js <Classe> <Ascensao> <pasta> <passo> [paralelo]
//   passos: cargas, triar, partidas, explorar, finalistas, montar, combate; "tudo" faz todos. "kits" (uma vez só) gera o contexto real das habilidades.
// Nada aqui mexe nos guias nem nos resultados publicados. Se parar no meio, rodar de novo continua de onde parou.
'use strict';
const os = require('os'), fs = require('fs'), path = require('path'), { spawn } = require('child_process'), { LUAJIT } = require('./lista.js');
const POB = path.join(__dirname, '..', 'pob'), RAIZ = path.join(__dirname, 'combina');
const ler = f => JSON.parse(fs.readFileSync(f, 'utf8')), gravar = (f, o) => fs.writeFileSync(f, JSON.stringify(o, null, 1) + '\n');
const FOLGA = 4 * 2 ** 30, espera = ms => new Promise(r => setTimeout(r, ms));
function rodar(args, log) { return new Promise(ok => { const f = fs.openSync(log, 'w'), p = spawn(LUAJIT, ['grilo-via2.lua', 'combinar', ...args], { cwd: POB, stdio: ['ignore', f, f], windowsHide: true }); try { os.setPriority(p.pid, os.constants.priority.PRIORITY_LOW); } catch { /* segue normal */ } p.on('error', () => ok(1)); p.on('close', c => { fs.closeSync(f); ok(c); }); }); }
async function fila(tarefas, n) { const erros = []; let i = 0; await Promise.all(Array.from({ length: Math.min(n, tarefas.length) }, async () => { while (i < tarefas.length) { const t = tarefas[i++]; if (fs.existsSync(t.sai)) continue; while (os.freemem() < FOLGA) await espera(3000); if (await rodar(t.args, t.log)) erros.push(path.basename(t.log)); } })); return erros; }

// Quem segue para a exploração. Cotas por tipo, por arma e por gatilho: nenhuma família depende de vencer as outras logo na primeira conta.
const COTAS = { porTipo: { ataque: 6, magia: 6, lacaio: 3, outros: 2 }, porArma: 1, porGatilho: 2, fracas: 5, rajada: 3 };
const familia = t => t === 'Spell' ? 'magia' : t === 'Minion' ? 'lacaio' : t === 'Attack' || t === 'Shapeshift' ? 'ataque' : 'outros';
function partidas(triadas, cotas = COTAS) {
  const sai = new Map(), id = c => c.gema + '|' + c.arma, por = (nome, l, n, f = () => true) => { let q = 0; for (const c of l) { if (q >= n) break; if (!f(c)) continue; if (sai.has(id(c))) sai.get(id(c)).entrou.push(nome); else sai.set(id(c), { ...c, entrou: [nome] }); q++; } };
  const ord = f => triadas.slice().sort((a, b) => f(b) - f(a) || (id(a) < id(b) ? -1 : 1)), umaPorGema = () => { const v = new Set(); return c => !v.has(c.gema) && v.add(c.gema); };
  for (const t of ['ataque', 'magia', 'lacaio', 'outros']) { const u = umaPorGema(); por('melhor ' + t, ord(c => c.melhor).filter(c => familia(c.tipo) === t), cotas.porTipo[t], u); }
  for (const a of [...new Set(triadas.map(c => c.arma))].sort()) por('melhor com ' + a, ord(c => c.melhor).filter(c => c.arma === a), cotas.porArma);
  for (const g of [...new Set(triadas.flatMap(c => Object.keys(c.gatilhos || {})))].sort()) por('melhor com ' + g, ord(c => c.gatilhos && c.gatilhos[g] ? c.gatilhos[g].total : 0).filter(c => c.gatilhos && c.gatilhos[g]), cotas.porGatilho, umaPorGema());
  const s = triadas.map(c => c.sozinha.total).sort((a, b) => a - b), meio = s[Math.floor(s.length / 2)] || 0;
  por('fraca sozinha, cresce com uma peça', ord(c => c.melhor / Math.max(1, c.sozinha.total)).filter(c => c.sozinha.total <= meio), cotas.fracas, umaPorGema());
  por('forte em rajada, falta mana', ord(c => c.sozinha.rajada).filter(c => c.sozinha.sustenta < 0.8), cotas.rajada, umaPorGema());
  const l = [...sai.values()].map(c => ({ gema: c.gema, id: c.id, arma: c.arma, tipo: c.tipo, suportes: c.suportes, entrou: c.entrou, melhor: c.melhor, comGatilho: Object.entries(c.gatilhos || {}).sort((a, b) => b[1].total - a[1].total).slice(0, 2).map(([gatilho, g]) => ({ gatilho, disparada: g.disparada })) }));
  const cortes = triadas.filter(c => !sai.has(id(c))).map(c => ({ gema: c.gema, arma: c.arma, melhor: c.melhor, motivo: `fora das cotas: posição ${1 + triadas.filter(x => x.melhor > c.melhor).length} de ${triadas.length} em dano com uma peça` }));
  return { partidas: l, cortes };
}
const SUPOE = { 'Cast on Dodge': 'supõe um quinto do tempo rolando', Spellslinger: 'taxa feita por nós a partir do texto do jogo; o Path of Building não calcula' };
const nomeDe = c => c.gema + (c.gatilho ? ` + ${c.gatilho} + ${c.disparada}` : '') + ' (' + c.arma + ')';
// Finalistas: a melhor de cada família, a melhor com gatilho, a melhor com dependência encadeada, e o resto por dano. Uma habilidade só entra duas vezes se o mecanismo for outro.
function finalistas(feitas, k = 8) {
  // vale o número da conferência, com as peças vestidas de verdade. Menos da metade do que a busca viu é conta quebrada: não passa, e fica registrada
  const bate = m => m.conferido === undefined || m.conferido >= 0.5 * m.total, naoRepete = feitas.filter(f => !f.erro).flatMap(f => f.melhores.filter(m => !bate(m)).map(m => ({ nome: f.gema + ' (' + f.arma + ')', estimado: m.total, conferido: m.conferido, motivo: 'a conferência não repetiu o número da busca' })));
  const l = feitas.filter(f => !f.erro).flatMap(f => f.melhores.filter(bate).map(m => ({ gema: f.gema, id: f.id, arma: f.arma, tipo: f.tipo, familia: familia(f.tipo), suportes: f.suportes, itens: m.itens, nos: m.nos.map(n => n.id), nomesDosNos: m.nos.map(n => n.nome), linhagem: m.linhagem || undefined, gatilho: m.gatilho || undefined, disparada: m.disparada || undefined, estimado: m.conferido === undefined ? m.total : m.conferido, naBusca: m.total, sustenta: m.sustenta, encadeada: (m.dependencias || []).filter(d => d.encadeada).map(d => d.peca), supoe: SUPOE[m.gatilho], passos: m.passos }))).sort((a, b) => b.estimado - a.estimado);
  const sai = [], ids = new Set(), cortes = [];
  const poe = (c, porque) => { if (!c) return; const id = c.gema + '|' + (c.gatilho || ''); if (ids.has(id)) return; ids.add(id); sai.push({ nome: nomeDe(c), ...c, entrou: porque }); };
  for (const f of ['ataque', 'magia', 'lacaio']) poe(l.find(c => c.familia === f), 'melhor ' + f);
  poe(l.find(c => c.gatilho && !c.supoe), 'melhor com gatilho'); poe(l.find(c => c.encadeada.length && !ids.has(c.gema + '|' + (c.gatilho || ''))), 'melhor com peças que só rendem juntas');
  for (const c of l) if (sai.length < k && sai.filter(x => x.gema === c.gema).length < 2) poe(c, 'entre as maiores');
  for (const c of l) if (!sai.some(x => x.gema === c.gema && x.gatilho === c.gatilho)) cortes.push({ nome: nomeDe(c), estimado: c.estimado, motivo: 'abaixo das finalistas no contexto da busca' });
  return { specs: sai, cortes: [...naoRepete, ...cortes.slice(0, 60)], total: l.length, naoRepete: naoRepete.length };
}
module.exports = { partidas, finalistas, familia, COTAS, SUPOE, nomeDe, fila, RAIZ, ler, gravar, rodar };

async function main() {
  const [classe, asc, pasta, passo, par] = process.argv.slice(2), n = Math.min(Number(par) || 10, 16), d = path.join(RAIZ, pasta || ''), rel = f => '../otimizador/combina/' + pasta + '/' + f, em = f => path.join(d, f), extra = process.argv.slice(7);
  fs.mkdirSync(d, { recursive: true });
  const juntar = (nome, campo) => fs.readdirSync(d).filter(f => new RegExp('^' + nome + '-\\d+\\.json$').test(f)).flatMap(f => ler(em(f))[campo] || []);
  const partes = async (nome, args, k) => { const e = await fila(Array.from({ length: k }, (_, i) => ({ args: args(i + '/' + k, rel(`${nome}-${i}.json`)), sai: em(`${nome}-${i}.json`), log: em(`${nome}-${i}.txt`) })), n); if (e.length) console.log('falhas', nome, e.join(' ')); };
  const tempo = {}, faz = { async cargas() { if (!fs.existsSync(em('cargas.json'))) await rodar(['cargas', classe, asc, rel('cargas.json')], em('cargas.txt')); },
    async triar() { await partes('t', (p, s) => ['triar', classe, asc, '../otimizador/etapaA.json', rel('cargas.json'), s, p], 40); },
    async partidas() { const t = juntar('t', 'triadas'), r = partidas(t); r.triadas = t.length; r.semDano = juntar('t', 'cortes'); r.contas = t.reduce((s, x) => s + x.contas, 0); gravar(em('partidas.json'), r); console.log(asc, 'triadas', t.length, 'partidas', r.partidas.length); },
    async explorar() { await partes('e', (p, s) => ['explorar', classe, asc, rel('partidas.json'), rel('cargas.json'), s, p], ler(em('partidas.json')).partidas.length); },
    async finalistas() { const f = juntar('e', 'feitas'), r = finalistas(f); gravar(em('specs.json'), r.specs); gravar(em('cortes-finais.json'), { cortes: r.cortes, total: r.total }); r.specs.forEach((s, i) => console.log(i + 1, s.nome, '|', s.itens.join(' + '), '|', s.nomesDosNos.join(' + '), '|', s.linhagem || '-', '|', Math.round(s.estimado), 'sust', s.sustenta.toFixed(2), '|', s.entrou)); },
    async montar() { const inv = (extra[0] || 'avancado').split(','), so = (extra[1] || '').split(',').filter(Boolean).map(Number), t = []; ler(em('specs.json')).forEach((s, i) => { if (!so.length || so.includes(i + 1)) for (const v of inv) t.push({ args: ['montar', classe, asc, rel('specs.json'), String(i + 1), v, rel(`m-${i + 1}-${v}.json`)], sai: em(`m-${i + 1}-${v}.json`), log: em(`m-${i + 1}-${v}.txt`) }); }); console.log(asc, 'falhas', (await fila(t, n)).join(' ') || 'nenhuma'); },
    async fechar() { const t = fs.readdirSync(d).filter(f => /^m-\d+-(avancado|medio)\.json$/.test(f)).map(f => { const m = ler(em(f)); return !m.fecho && (m.final.res.slice(0, 3).some(x => x < 74.5) || m.final.falta > 0.01) ? { args: ['fechar', classe, asc, rel(f), rel('f' + f.slice(1))], sai: em('f' + f.slice(1)), log: em('f' + f.slice(1).replace('.json', '.txt')) } : null; }).filter(Boolean); console.log(asc, 'fechar defesas', t.length, 'falhas', (await fila(t, n)).join(' ') || 'nenhuma'); for (const x of t) if (fs.existsSync(x.sai)) { const m = path.basename(x.sai).replace(/^f/, 'm'); fs.renameSync(em(m), em('bruto-' + m)); fs.renameSync(x.sai, em(m)); fs.rmSync(em('l' + m.slice(1)), { force: true }); } },
    async combate() { const t = fs.readdirSync(d).filter(f => /^m-\d+-\w+\.json$/.test(f)).map(f => ({ args: ['combate', classe, asc, rel(f), rel('l' + f.slice(1))], sai: em('l' + f.slice(1)), log: em('l' + f.slice(1).replace('.json', '.txt')) })); console.log(asc, 'falhas', (await fila(t, n)).join(' ') || 'nenhuma'); } };
  if (passo === 'kits') { const k = {}; await partes('k', (p, s) => ['kits', '../otimizador/etapaA.json', s, p], 40); for (const f of fs.readdirSync(d).filter(f => /^k-\d+\.json$/.test(f))) Object.assign(k, ler(em(f)).kits); gravar(path.join(RAIZ, 'kits.json'), { kits: k }); return console.log('contextos', Object.keys(k).length); }
  for (const p of passo === 'busca' ? ['cargas', 'triar', 'partidas', 'explorar', 'finalistas'] : passo === 'tudo' ? Object.keys(faz) : [passo]) { if (!faz[p]) throw Error('passo desconhecido: ' + p); const t0 = Date.now(); await faz[p](); tempo[p] = Math.round((Date.now() - t0) / 1000); }
  const f = em('tempo.json'); gravar(f, { ...(fs.existsSync(f) ? ler(f) : {}), ...tempo }); console.log(asc, 'segundos', JSON.stringify(tempo));
}
if (require.main === module) main().catch(e => { console.error(e.message); process.exit(1); });
