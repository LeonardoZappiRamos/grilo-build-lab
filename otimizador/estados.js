// Listas de joias, amuletos e únicos medidas de novo nas builds prontas, depois que um estado (crítico recente, Shock...) passou a contar pela fração do tempo ligado.
// Só entra a build em que a regra antiga mostrava ganho errado. A build em si não muda, e isto não é um recálculo: some quando a build for recalculada (a marca deixa de bater).
// Uso: node otimizador/estados.js <pasta nova> <pasta antiga>   As pastas têm a saída do modo "unicos" nas duas regras. Grava otimizador/estados.json
'use strict';
const fs = require('fs'), path = require('path'), { marca } = require('./affinity.js'), SAIDA = path.join(__dirname, 'estados.json'), lista = v => Array.isArray(v) ? v : [];
const CAMPOS = ['joias', 'ungidos', 'unicos'], PONTO = 1; // diferença de 1 ponto percentual em algum ganho mostrado
let guardado; const ler = () => { if (guardado === undefined) try { guardado = JSON.parse(fs.readFileSync(SAIDA, 'utf8')).builds; } catch { guardado = {}; } return guardado; };
const corrigir = res => { const c = res.vencedor && res.interacoes && ler()[marca(res)]; if (!c) return res; const { de, ...x } = c; return { ...res, interacoes: { ...res.interacoes, ...x } }; };
// Todo ganho de dano ou defesa que a tela mostra, com o caminho e o nome da peça
function ganhos(x, onde = '', r = {}) { if (x && typeof x === 'object') { const n = Array.isArray(x) ? '' : x.nome || ''; for (const [k, v] of Object.entries(x)) if ((k === 'dano' || k === 'defesa') && typeof v === 'number') r[onde + n + '.' + k] = v; else if (k !== 'affinities') ganhos(v, onde + n + '/' + (Array.isArray(x) ? '' : k), r); } return r; }
const maiorDiferenca = (a, b) => { const x = ganhos(a), y = ganhos(b); return Math.max(0, ...Object.keys(x).filter(k => k in y).map(k => Math.abs(x[k] - y[k]))); };
const so = i => Object.fromEntries(CAMPOS.map(k => [k, i[k]]));
function main([nova, velha]) {
  const builds = {}, L = require('./lista.js'); let vistas = 0;
  for (const f of fs.readdirSync(nova).sort()) {
    const n = JSON.parse(fs.readFileSync(path.join(nova, f), 'utf8')), v = JSON.parse(fs.readFileSync(path.join(velha, f), 'utf8')), res = JSON.parse(fs.readFileSync(path.join(L.DIR, f), 'utf8')); vistas++;
    if (maiorDiferenca(so(n.interacoes), so(v.interacoes)) >= PONTO) builds[marca(res)] = { de: f, ...so(n.interacoes) };
  }
  fs.writeFileSync(SAIDA, JSON.stringify({ leia: 'Gerado por otimizador/estados.js. Listas medidas de novo com o estado contando pela fração do tempo ligado.', builds }) + '\n');
  console.log(vistas, 'builds,', Object.keys(builds).length, 'com ganho corrigido,', Math.round(fs.statSync(SAIDA).size / 1024), 'KB');
}
if (require.main === module) main(process.argv.slice(2));
module.exports = { corrigir, ganhos, maiorDiferenca, so, SAIDA };
