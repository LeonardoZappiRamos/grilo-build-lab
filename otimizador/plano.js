// Do zero ao investimento máximo, para uma ascensão já explorada: com que habilidade começar, quando trocar, a entrada no endgame, cada migração segura e o que cada orçamento compra.
//   node otimizador/plano.js <Classe> <Ascensao> <pasta> <passo: comecos|progresso|migrar|orcamento|juntar|tudo> [paralelo] [preços.json]
'use strict';
const fs = require('fs'), path = require('path'), { fila, RAIZ, ler, gravar, familia } = require('./descobrir.js'), { gzipSync } = require('zlib');
// Por onde seguir: soma o dano (em log) de cada etapa e cobra cada troca de habilidade, que custa ouro e atenção. Só troca quando rende.
const CUSTO_TROCA = 0.25, OUTRA_ARMA = 0.15;
function caminho(progs) {
  const niveis = [...new Set(progs.flatMap(p => p.etapas.map(e => e.nivel)))].sort((a, b) => a - b); let at = new Map([[null, { v: 0, l: [] }]]);
  for (const L of niveis) { const nx = new Map(); progs.forEach((p, i) => { const e = p.etapas.find(x => x.nivel === L); if (!e || !(e.dps > 0) || e.desligada && /habilidade principal/.test(e.desligada.join())) return; const g = Math.log(e.dps) + 0.5 * Math.log(Math.max(1, e.ehp)) - (e.desligada ? 1 : 0); let m = null; for (const [k, s] of at) { const troca = k === null || k === i ? 0 : CUSTO_TROCA + (progs[k].spec.arma !== p.spec.arma ? OUTRA_ARMA : 0), v = s.v + g - troca; if (!m || v > m.v) m = { v, l: [...s.l, i] }; } if (m) nx.set(i, m); }); if (nx.size) at = nx; else return []; }
  const b = [...at.values()].sort((a, b) => b.v - a.v)[0]; const dif = (a, b) => { const s = new Set(b); return a.filter(x => !s.has(x)).length; };
  return b.l.map((i, k) => { const p = progs[i], e = p.etapas.find(x => x.nivel === niveis[k]), j = b.l[k - 1], ant = k ? progs[j].etapas.find(x => x.nivel === niveis[k - 1]) : null; return { nivel: niveis[k], gema: p.spec.gema, arma: p.spec.arma, trocouHabilidade: k > 0 && j !== i || undefined, reembolsar: ant ? dif(ant.principal, e.principal) : 0, nivelGema: e.nivelGema, suportes: e.suportes, passivas: j === i || !k ? e.passivas : undefined, principal: e.principal, dps: e.dps, ehp: e.ehp, sustenta: e.sustenta, res: e.res, desligada: e.desligada || undefined }; });
}
function escolherComecos(l, extras = [], n = 5) { const s = l.slice().sort((a, b) => b.nota - a.nota), sai = [], vis = new Set(), poe = c => { if (c && !vis.has(c.gema)) { vis.add(c.gema); sai.push(c); } }; for (const f of ['ataque', 'magia', 'lacaio']) poe(s.find(c => familia(c.tipo) === f)); for (const c of s) if (sai.length < n) poe(c); for (const c of extras) poe(c); return sai; }
const linkUnico = (nome, base, liga) => { const q = { query: { status: { option: 'securable' }, name: nome, ...(base ? { type: base } : {}), stats: [{ type: 'and', filters: [] }] }, sort: { price: 'asc' } }; return `https://www.pathofexile.com/trade2/search/poe2/${encodeURIComponent(liga).replace(/%20/g, '+')}/${gzipSync(JSON.stringify(q)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_')}`; };
// Três opções por espaço: barata, do meio e a melhor sem olhar preço. O preço é o público do poe.ninja; vendedor só existe quando a pessoa abre a busca.
function tresOpcoes(testes, liga) {
  const sai = {}; for (const t of testes) (sai[t.slot] = sai[t.slot] || []).push(t);
  return Object.entries(sai).map(([slot, l]) => { const bons = l.filter(t => t.nota > 0.005 && !t.desliga.length); if (!bons.length) return null; const max = bons.slice().sort((a, b) => b.nota - a.nota || a.preco - b.preco)[0], ate = (teto, corta) => bons.filter(t => t.preco <= teto && t.nota >= corta).sort((a, b) => b.nota - a.nota || a.preco - b.preco)[0], eco = ate(Math.max(1, max.preco * 0.1), max.nota * 0.2) || ate(max.preco * 0.25, 0), meio = ate(max.preco * 0.5, eco ? eco.nota : 0);
    const f = (x, porque) => x && { ...x, moeda: 'Divine', vendedor: null, link: linkUnico(x.nome, x.base, liga), porque }; return { slot, economica: f(eco, 'maior ganho gastando pouco'), intermediaria: meio && (!eco || meio.nome !== eco.nome) && meio.nome !== max.nome ? f(meio, 'maior ganho por até metade do preço da melhor') : null, melhor: f(max, 'maior ganho sem olhar o preço') }; }).filter(Boolean);
}
module.exports = { caminho, escolherComecos, tresOpcoes, linkUnico };
async function main() {
  const [classe, asc, pasta, passo, par, precos] = process.argv.slice(2), n = Math.min(Number(par) || 8, 12), d = path.join(RAIZ, pasta), em = f => path.join(d, f), rel = f => '../otimizador/combina/' + pasta + '/' + f, t = (args, nome) => ({ args, sai: em(nome + '.json'), log: em(nome + '.txt') });
  const corre = async (nome, l) => { const e = await fila(l, n); console.log(asc, nome, l.length, 'falhas', e.join(' ') || 'nenhuma'); };
  const aval = () => ler(em('avaliacao.json')).candidatas, arq = x => x.arquivo.replace('.json', '');
  const faz = {
    async comecos() { await corre('começos', Array.from({ length: 16 }, (_, i) => t(['comecos', classe, asc, '../otimizador/etapaA.json', rel(`c-${i}.json`), i + '/16'], 'c-' + i))); },
    async progresso() { const c = Array.from({ length: 16 }, (_, i) => em(`c-${i}.json`)).filter(f => fs.existsSync(f)).flatMap(f => ler(f).comecos || []), fin = ler(em('specs.json')).slice(0, 3); const l = escolherComecos(c, fin); gravar(em('specs-comeco.json'), l); await corre('progressão', l.map((_, i) => t(['progresso', classe, asc, rel('specs-comeco.json'), String(i + 1), rel(`p-${i + 1}.json`)], 'p-' + (i + 1)))); },
    async migrar() { // entrada -> avançada de cada finalista, e a melhor entrada -> a melhor de todas
      const l = aval(), av = l.filter(x => x.invest === 'avancado'), en = l.filter(x => x.invest === 'entrada'), pares = []; const topo = av[0], base = en[0];
      for (const a of av.slice(0, 3)) { const e = en.find(x => x.nome === a.nome); if (e) pares.push([e, a]); } if (base && topo && base.nome !== topo.nome) pares.push([base, topo]);
      const outro = av.find(x => topo && x.gema !== topo.gema); if (outro) pares.push([outro, topo]); await corre('migrações', pares.map(([a, b]) => { const nome = `g-${arq(a).slice(2)}--${arq(b).slice(2)}`; return t(['migrar', classe, asc, rel(a.arquivo), rel(b.arquivo), rel(nome + '.json')], nome); })); },
    async orcamento() { const e = aval().filter(x => x.invest === 'entrada').slice(0, 2); await corre('orçamentos', e.map(x => t(['orcamento', classe, asc, rel(x.arquivo), precos, rel('o-' + arq(x).slice(2) + '.json')], 'o-' + arq(x).slice(2)))); },
    async juntar() { const j = re => fs.readdirSync(d).filter(f => re.test(f)).sort().map(f => ({ arquivo: f, ...ler(em(f)) })), pr = precos && fs.existsSync(path.join(__dirname, '../pob', precos)) ? ler(path.join(__dirname, '../pob', precos)) : { liga: 'Standard' }, progs = j(/^p-\d+\.json$/);
      const r = { classe, asc, comeco: caminho(progs), comecosTestados: progs.map(p => ({ gema: p.spec.gema, arma: p.spec.arma, abre: p.abre, dps: Object.fromEntries(p.etapas.map(e => [e.nivel, Math.round(e.dps)])) })), migracoes: j(/^g-.*\.json$/), orcamentos: j(/^o-.*\.json$/).map(o => ({ ...o, opcoes: tresOpcoes(o.testes || [], pr.liga), testes: undefined, compras: o.compras.map(c => ({ ...c, moeda: 'Divine', vendedor: null, link: linkUnico(c.nome, c.base, pr.liga) })) })) }; gravar(em('plano.json'), r); console.log(asc, 'começo', r.comeco.map(e => e.nivel + ':' + e.gema).join(' '), '| migrações', r.migracoes.map(m => (m.trocaSegura ? 'ok' : 'PENDENTE') + ' guardar ' + m.compras).join(', ')); }
  };
  for (const p of passo === 'tudo' ? Object.keys(faz) : [passo]) await faz[p]();
}
if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
