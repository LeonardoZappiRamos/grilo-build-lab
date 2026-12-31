// A joia das Affinities (Pale Sovereign's Demand) nas builds que já estavam prontas. Mede só essa joia, com a build como está: nada da build muda, e não é um recálculo.
// Build calculada daqui para a frente já mede a joia junto com as outras (pob/grilo-otimizar.lua, passivasExtras).
// Uso: node otimizador/affinity.js [quantas ao mesmo tempo]   Grava otimizador/affinity.json
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process'), { createHash } = require('crypto');
const L = require('./lista.js'), SAIDA = path.join(__dirname, 'affinity.json'), lista = v => Array.isArray(v) ? v : [];
// A medição só vale para a build em que foi feita. Mudou a build, muda a marca, e a medição antiga deixa de aparecer.
function marca(res) { const v = res.vencedor; return createHash('sha256').update(JSON.stringify([res.classe, L.ascCalculo(res.ascensao), v.arma, v.gema, v.ordem, v.suportes, v.dps, v.ehp])).digest('hex').slice(0, 16); }
let guardado; const ler = () => { if (guardado === undefined) try { guardado = JSON.parse(fs.readFileSync(SAIDA, 'utf8')).builds; } catch { guardado = {}; } return guardado; };
// As interações do guia com a joia na disputa: mesma régua das outras, e continuam só as quatro melhores.
function juntar(res) {
  const x = res.interacoes; if (!x || lista(x.joias).some(j => j.affinities)) return x;
  const m = ler()[marca(res)] || dela.get(marca(res)); if (!m || !m.joia || !m.encaixe || !x.encaixe || m.encaixe.id !== x.encaixe.id) return x;
  return { ...x, joias: [...lista(x.joias), m.joia].sort((a, b) => b.valor - a.valor || (a.nome < b.nome ? -1 : 1)).slice(0, 4) };
}
// Build que a pessoa calculou no computador dela antes de a joia existir no app: mede uma vez (uns 4 segundos), na hora de abrir, e guarda em pasta.
const dela = new Map(), medindo = new Map();
async function completar(res, arquivo, pasta, rodar) {
  const x = res && res.vencedor && res.interacoes; if (!x || !x.encaixe || lista(x.joias).some(j => j.affinities)) return; const m = marca(res); if (ler()[m] || dela.has(m)) return;
  if (!medindo.has(m)) medindo.set(m, (async () => {
    const s = path.join(pasta, `affinity-${m}.json`), pega = () => { try { const r = JSON.parse(fs.readFileSync(s, 'utf8')); return r.ok ? r : null; } catch { return null; } };
    let r = pega(); if (!r) { const t = s + '.' + process.pid; if (await rodar(['grilo-otimizar.lua', 'affinity', res.classe, L.ascCalculo(res.ascensao), arquivo, t], 60e3)) fs.renameSync(t, s); else fs.rmSync(t, { force: true }); r = pega(); }
    dela.set(m, r || {}); // se não deu, o guia abre sem a joia, e a próxima abertura do app tenta de novo
  })().catch(() => { dela.set(m, {}); }).finally(() => medindo.delete(m)));
  await medindo.get(m);
}
async function main() {
  const fila = fs.readdirSync(L.DIR).filter(f => f.endsWith('.json') && !/_endgame|manifesto/.test(f)).map(f => ({ f, res: JSON.parse(fs.readFileSync(path.join(L.DIR, f), 'utf8')) })).filter(x => x.res.vencedor && x.res.interacoes), builds = {}, falhas = [];
  const total = fila.length, t0 = Date.now(), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pqp-af-')); let feitas = 0;
  const um = async () => { for (let x; (x = fila.shift());) {
    const s = path.join(tmp, feitas + '-' + x.f), c = await new Promise(r => spawn(L.LUAJIT, ['grilo-otimizar.lua', 'affinity', x.res.classe, L.ascCalculo(x.res.ascensao), path.join(L.DIR, x.f), s], { cwd: L.POB, stdio: 'ignore', windowsHide: true }).on('close', r).on('error', () => r(1)));
    let r = null; try { r = JSON.parse(fs.readFileSync(s, 'utf8')); } catch { /* conta como falha */ }
    if (c !== 0 || !r || !r.ok) falhas.push(x.f); else builds[marca(x.res)] = { de: x.f, encaixe: r.encaixe, joia: r.joia };
    if (++feitas % 50 === 0) console.log(feitas, 'de', total, Math.round((Date.now() - t0) / 1000) + ' s');
  } };
  await Promise.all(Array.from({ length: +process.argv[2] || 8 }, um)); fs.rmSync(tmp, { recursive: true, force: true });
  const em = Object.fromEntries(Object.entries(builds).sort((a, b) => a[1].de < b[1].de ? -1 : 1));
  if (!falhas.length) fs.writeFileSync(SAIDA, JSON.stringify({ leia: 'Gerado por otimizador/affinity.js. Só a joia das Affinities, medida em cada build pronta.', builds: em }) + '\n');
  console.log(total, 'builds,', Object.values(builds).filter(b => b.joia).length, 'com ganho,', falhas.length, 'falhas', falhas.slice(0, 5).join(' ')); if (falhas.length) process.exitCode = 1;
}
if (require.main === module) main();
module.exports = { marca, juntar, completar, SAIDA };
