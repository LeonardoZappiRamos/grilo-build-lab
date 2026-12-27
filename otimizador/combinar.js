// Segunda via de descoberta, por combinações. Independe da nota de campanha e vale para qualquer classe.
// node otimizador/combinar.js <Classe> <Ascensao> <pasta> <passo> [paralelo]   passos: cargas, varrer, sementes, fundo, finalistas, montar, resultado
// Tudo vai para otimizador/combina/<pasta>. Nada aqui mexe nos guias nem nos resultados publicados.
'use strict';
const os = require('os'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const { LUAJIT } = require('./lista.js');
const POB = path.join(__dirname, '..', 'pob'), RAIZ = path.join(__dirname, 'combina');
const ler = f => JSON.parse(fs.readFileSync(f, 'utf8')), gravar = (f, o) => fs.writeFileSync(f, JSON.stringify(o, null, 1) + '\n');
// A identidade diz quem é o pacote inteiro: a mesma Spark com outro gatilho, outra magia ou outro item é outra candidata.
const ROLAR = { 'Cast on Dodge': 'a conta supõe rolar sem parar; ninguém ataca assim' };
const identidade = p => [p.gema, p.arma, p.gatilho || '', p.disparada || '', ...(p.itens || (p.item ? [p.item] : [])).slice().sort()].join('|');
function rodar(args, log) {
  return new Promise(ok => { const f = fs.openSync(log, 'w'); const p = spawn(LUAJIT, ['grilo-via2.lua', 'combinar', ...args], { cwd: POB, stdio: ['ignore', f, f], windowsHide: true }); try { os.setPriority(p.pid, os.constants.priority.PRIORITY_LOW); } catch { /* sem permissão: segue normal */ } p.on('exit', c => { fs.closeSync(f); ok(c); }); });
}
// O computador é da pessoa: só abre outro cálculo com memória sobrando, e sempre em prioridade baixa.
const FOLGA = 4 * 2 ** 30, folga = async () => { while (os.freemem() < FOLGA) await new Promise(r => setTimeout(r, 5000)); };
async function fila(tarefas, n) { const erros = []; let i = 0; await Promise.all(Array.from({ length: Math.min(n, tarefas.length) }, async () => { while (i < tarefas.length) { const t = tarefas[i++]; await folga(); const c = await rodar(t.args, t.log); if (c !== 0) erros.push(t.log); } })); return erros; }

// Escolhe o que segue para a conta funda. Quem entra por cota não precisa ganhar da primeira colocada: habilidade fraca sozinha pode ser a chave.
const COTAS = { melhores: 16, porGatilho: 3, interacao: 8, disparo: 8, fracas: 8, porItem: 3 };
// Sem corte fixo: um item segue se ninguém for melhor que ele em tudo (dano total, dano disparado e energia por segundo). O antigo exigia 25% a mais de energia e escondia o item que dava 24%.
const naFrente = (x, l) => !l.some(y => y !== x && y[1] >= x[1] && y[2] >= x[2] && y[3] >= x[3] && (y[1] > x[1] || y[2] > x[2] || y[3] > x[3]));
function sementes(varridas, cotas = COTAS) {
  const todas = [], cortes = [], vale = new Map();
  for (const v of varridas) for (const p of v.pacotes) for (const it of p.itens) {
    const c = { gema: v.gema, id: v.id, arma: v.arma, suportes: v.suportes, gatilho: p.gatilho, item: it.item, total: it.total, disparo: it.disparo || 0, porSegundo: it.porSegundo || 0, junto: it.junto || 0, sozinha: v.sozinha, sozinhaComItem: v.sozinhaComItem };
    if (ROLAR[p.gatilho]) { cortes.push({ ...c, motivo: 'a testar: ' + ROLAR[p.gatilho] }); continue; }
    if (!(c.disparo > 0)) { cortes.push({ ...c, motivo: 'o gatilho não dispara com esta habilidade' }); continue; }
    const k = [c.gema, c.gatilho, c.item].join('|'), a = vale.get(k);
    if (a && a.total >= c.total) { cortes.push({ ...c, motivo: 'mesmo pacote rende mais com ' + a.arma }); continue; }
    if (a) cortes.push({ ...a, motivo: 'mesmo pacote rende mais com ' + c.arma });
    vale.set(k, c);
  }
  // Item que destrava o gatilho: compara com a mesma habilidade sem item. Cada item leva as habilidades que mais ganham com ele, mesmo longe do topo.
  const porItem = new Map();
  for (const v of varridas) for (const p of v.pacotes) { if (ROLAR[p.gatilho]) continue; const sem = p.todos && p.todos[0]; if (!(sem && sem[3] > 0)) continue;
    const comItem = p.todos.slice(1);
    for (const x of comItem) { const [item, total, disparo, energia] = x; if (energia > sem[3] * 1.001 && disparo > sem[2] && naFrente(x, comItem)) { const l = porItem.get(item) || porItem.set(item, []).get(item); l.push({ gema: v.gema, id: v.id, arma: v.arma, suportes: v.suportes, gatilho: p.gatilho, item, total, disparo, porSegundo: 0, junto: disparo - sem[2], sozinha: v.sozinha, sozinhaComItem: v.sozinhaComItem, destrava: energia / sem[3], energia }); } } }
  todas.push(...vale.values());
  const sairam = new Map(), por = (nome, lista, n) => { let q = 0; for (const c of lista) { if (q >= n) break; const k = identidade(c); if (!sairam.has(k)) { sairam.set(k, { ...c, entrou: [nome] }); q++; } else if (sairam.get(k).entrou.push(nome)) q++; } };
  const ord = f => todas.slice().sort((a, b) => f(b) - f(a) || (identidade(a) < identidade(b) ? -1 : 1));
  const umPor = l => { const v = new Set(); return l.filter(c => { const k = c.gema + '|' + c.gatilho; if (v.has(k)) return false; v.add(k); return true; }); };
  por('maior dano junto', umPor(ord(c => c.total)), cotas.melhores);
  for (const g of [...new Set(todas.map(c => c.gatilho))].sort()) por('melhor deste gatilho', umPor(ord(c => c.total).filter(c => c.gatilho === g)), cotas.porGatilho);
  por('item e gatilho se ajudam', umPor(ord(c => c.junto)), cotas.interacao);
  por('maior dano disparado', umPor(ord(c => c.disparo)), cotas.disparo);
  const meio = varridas.map(v => v.sozinha).sort((a, b) => a - b)[Math.floor(varridas.length / 2)] || 0;
  por('fraca sozinha, forte no pacote', umPor(ord(c => c.total / Math.max(1, c.sozinhaComItem)).filter(c => c.sozinha <= meio)), cotas.fracas);
  for (const [item, l] of [...porItem].sort((a, b) => a[0] < b[0] ? -1 : 1)) { const v = new Set(); por('o item destrava o gatilho', l.sort((a, b) => b.junto - a.junto || (identidade(a) < identidade(b) ? -1 : 1)).filter(c => !v.has(c.gema) && v.add(c.gema)), cotas.porItem || 0); }
  const l = ord(c => c.total); l.forEach((c, i) => { if (!sairam.has(identidade(c))) cortes.push({ ...c, motivo: `fora das cotas: posição ${i + 1} de ${l.length} em dano junto` }); });
  return { sementes: [...sairam.values()], cortes, meio, itensQueDestravam: [...porItem.keys()].sort() };
}
// Finalistas para a montagem completa: no máximo duas por habilidade, e sempre a melhor de cada gatilho. As referências sozinhas vão junto, na mesma régua.
function finalistas(fundo, varridas, k = 8) {
  const l = [], cortes = [];
  for (const f of fundo) if (f.erro) cortes.push({ ...f.semente, motivo: 'erro na conta: ' + f.erro }); else for (const m of f.magias.slice(0, 3)) l.push({ gema: f.semente.gema, id: f.semente.id, arma: f.semente.arma, suportes: f.semente.suportes, gatilho: f.semente.gatilho, disparada: m.disparada, itens: [f.semente.item, m.segundo].filter(Boolean), estimado: m.totalComSegundo || m.total, disparo: m.disparo || 0, porSegundo: m.porSegundo });
  l.sort((a, b) => b.estimado - a.estimado || (identidade(a) < identidade(b) ? -1 : 1));
  const sai = [], por = {}, tem = new Set();
  const entra = (c, porque) => { const id = identidade(c); if (tem.has(id)) return false; tem.add(id); por[c.gema] = (por[c.gema] || 0) + 1; sai.push({ nome: `${c.gema} + ${c.gatilho} + ${c.disparada}`, ...c, entrou: porque }); return true; };
  for (const c of l) if (sai.length < k && (por[c.gema] || 0) < 2) entra(c, 'entre as mais fortes, até duas por habilidade');
  for (const g of new Set(l.map(c => c.gatilho))) if (!sai.some(c => c.gatilho === g)) entra(l.find(c => c.gatilho === g), 'melhor deste gatilho');
  l.forEach((c, i) => { if (!tem.has(identidade(c))) cortes.push({ ...c, motivo: `posição ${i + 1} de ${l.length} depois da conta funda` }); });
  const so = [], vistas = new Set();
  for (const v of varridas.slice().sort((a, b) => b.sozinhaComItem - a.sozinhaComItem)) if (!vistas.has(v.gema) && so.length < 3) { vistas.add(v.gema); so.push({ nome: v.gema + ' sozinha', gema: v.gema, id: v.id, arma: v.arma, suportes: v.suportes, estimado: v.sozinhaComItem, entrou: 'referência sem gatilho' }); }
  return { specs: [...so, ...sai], cortes };
}
// Campanha: cada par "uma deixa a infusão, a outra gasta" lido das regras do jogo, a habilidade que gasta usada sozinha, e as mais fortes sozinhas desta lista de armas.
const NIVEIS = [14, 30, 44, 58];
function campanha(pares, etapa, armas, k = 6, mais = []) {
  const melhor = g => etapa.filter(a => a.gema === g && armas.includes(a.arma)).sort((a, b) => b.dps - a.dps)[0], sai = [], viu = new Set();
  const poe = (gema, x, porque) => { const m = melhor(gema), id = gema + '|' + (x.criadora || ''); if (!m || viu.has(id)) return; viu.add(id); sai.push({ nome: gema + (x.criadora ? ' + ' + x.criadora : ''), gema, id: m.id, arma: m.arma, ...x, entrou: porque }); };
  for (const p of pares) { poe(p.gema, { criadora: p.criadora }, 'par de infusão lido das regras'); poe(p.gema, { volta: true }, 'a mesma habilidade sem a parceira'); }
  const v = new Set(); for (const a of etapa.filter(a => armas.includes(a.arma)).sort((a, b) => b.dps - a.dps)) if (v.size < k && !v.has(a.gema)) { v.add(a.gema); poe(a.gema, {}, 'entre as mais fortes sozinhas'); }
  for (const g of mais) poe(g, {}, 'pedida para comparar');
  return sai;
}
// O que cada candidata é, com os nomes em inglês do jogo. "anel" é o anel único do pacote; os outros itens ficam em "itens".
// Exigência igual para todas: as três resistências de elemento em 75, atributos e Espírito fechados. Quem não cumpre aparece com o motivo e não conta como vencedora.
const pendencias = f => [...((f.res || []).slice(0, 3).some(x => x < 75) ? ['resistência de elemento abaixo de 75'] : []), ...(f.falta > 0 ? ['falta atributo'] : []), ...(f.espiritoLivre < 0 ? ['falta Espírito'] : [])];
// Dano que a regeneração de mana paga sozinha, sem frasco: abaixo disso é rajada.
const semFrasco = f => f.manaPorSegundo > (f.manaRecupera || 0) ? f.dps * (f.manaRecupera || 0) / f.manaPorSegundo : f.dps;
function candidata(m, slots) {
  const s = m.spec, itens = s.itens || [], f = m.final;
  return { gema: s.gema, ativa: s.gema, gatilho: s.gatilho || null, disparada: s.disparada || null, anel: itens.find(i => /^Ring/.test(slots[i] || '')) || null, itens, arma: s.arma, invest: m.invest, identidade: identidade(s), entrou: s.entrou || 'referência do auditor',
    dps: f.dps, habilidade: f.habilidade, disparado: f.disparo, disparosPorSegundo: f.disparosPorSegundo || 0, energiaPorSegundo: f.energiaPorSegundo || 0, energiaPorDisparo: f.energiaPorDisparo || null, ehp: f.ehp, nota: f.nota, choque: f.choque || 0, queima: f.queima || 0, gelo: f.gelo || 0, espirito: f.espirito, espiritoLivre: f.espiritoLivre, manaPorSegundo: f.manaPorSegundo, manaRecupera: f.manaRecupera, mana: f.mana, falta: f.falta, res: f.res, pendencias: pendencias(f), dpsSemFrascoDeMana: Math.round(semFrasco(f)) || 0, comuns: m.comuns, isolado: m.isolado, sensibilidade: m.sensibilidade || null, suportes: m.suportes, suportesDisparo: m.suportesDisparo || [], efeitos: m.efeitos, equipamento: (m.itens || []).map(i => ({ slot: i.slot, nome: i.unico || i.base, unico: !!i.unico })) };
}
// Um arquivo só com tudo que a auditoria precisa: candidatas montadas, cortes contados por motivo, o que ficou a testar e a campanha.
const tempo = c => { const u = c && c.porAcerto > 0 && c.velocidade > 0 ? Math.max(1, Math.ceil(c.vidaDoMonstro / c.porAcerto)) / c.velocidade : null; return u && Math.round(u * 100) / 100; };
function resultado({ classe, asc, montadas, slots, sementes: S, cortesFinais, cargas, campanhas }) {
  // cada pacote pode ter sido montado por duas largadas: fica a de maior nota, e a outra é contada
  const porId = new Map(); for (const m of montadas) { const k = identidade(m.spec) + '|' + m.invest, a = porId.get(k); if (!a) porId.set(k, { ...m, largadas: 1 }); else porId.set(k, { ...(m.final.nota > a.final.nota ? m : a), largadas: a.largadas + 1 }); }
  const candidatas = [...porId.values()].map(m => { const c = candidata(m, slots); c.largadas = m.largadas; c.largada = m.spec.foco || 'normal'; c.segundosPorMonstroComum = tempo(c.comuns); c.manaAguentaSegundos = c.manaPorSegundo > (c.manaRecupera || 0) ? Math.round(c.mana / (c.manaPorSegundo - (c.manaRecupera || 0)) * 10) / 10 : null; return c; }).sort((a, b) => b.nota - a.nota);
  const conta = {}; for (const c of [...S.cortes, ...S.semDano, ...cortesFinais]) { const k = c.motivo.replace(/\d+/g, 'N').replace(/com \w+$/, 'com outra arma'); conta[k] = (conta[k] || 0) + 1; }
  return { classe, ascensao: asc, unidade: 'dano por segundo contra chefe parado, estimado pelo Path of Building; nada foi testado em jogo', varridas: S.varridas, sementes: S.sementes.length, cortes: conta, itensQueDestravam: S.itensQueDestravam, candidatas,
    aTestar: { gatilhos: cargas.incertos.map(g => ({ gatilho: g.gatilho, motivo: g.motivo })), rolar: Object.keys(ROLAR) }, campanha: campanhas };
}
module.exports = { naFrente, resultado, campanha, candidata, NIVEIS, finalistas, sementes, identidade, COTAS, ROLAR };

async function main() {
  const [classe, asc, pasta, passo, par] = process.argv.slice(2), d = path.join(RAIZ, pasta), n = Math.min(Number(par) || 8, 12), rel = f => '../otimizador/combina/' + pasta + '/' + f, em = f => path.join(d, f);
  fs.mkdirSync(d, { recursive: true });
  const partes = async (nome, args, k, cada = 1) => { for (const f of fs.readdirSync(d)) if (f.startsWith(nome + '-')) fs.unlinkSync(em(f)); const e = await fila(Array.from({ length: k }, (_, i) => i).filter(i => i % cada === 0).map(i => ({ args: args(i + '/' + k, rel(`${nome}-${i}.json`)), log: em(`${nome}-${i}.txt`) })), n); if (e.length) throw Error('falhou: ' + e.join(', ')); };
  const juntar = nome => fs.readdirSync(d).filter(f => f.startsWith(nome + '-') && f.endsWith('.json')).map(f => ler(em(f)));
  if (passo === 'cargas') { const c = await rodar(['cargas', classe, asc, rel('cargas.json')], em('cargas.txt')); if (c) throw Error('cargas falhou'); }
  else if (passo === 'varrer') await partes( // 7º argumento: só uma habilidade a cada N, para conferir outra classe sem recalcular tudo
    'v', (p, s) => ['varrer', classe, asc, '../otimizador/etapaA.json', rel('cargas.json'), s, p], n * 3 * (Number(process.argv[7]) || 1), Number(process.argv[7]) || 1);
  else if (passo === 'sementes') { const v = juntar('v').flatMap(x => x.varridas), r = sementes(v); r.varridas = v.length; r.semDano = juntar('v').flatMap(x => x.cortes); gravar(em('sementes.json'), r); console.log('varridas', v.length, 'sementes', r.sementes.length, 'cortes com motivo', r.cortes.length); }
  else if (passo === 'fundo') await partes('f', (p, s) => ['fundo', classe, asc, rel('sementes.json'), rel('cargas.json'), s, p], Math.max(n, 20));
  else if (passo === 'finalistas') { const r = finalistas(juntar('f').flatMap(x => x.feitas), juntar('v').flatMap(x => x.varridas)); gravar(em('specs.json'), r.specs); gravar(em('cortes-finais.json'), r.cortes); r.specs.forEach((s, i) => console.log(i + 1, s.nome, '|', (s.itens || []).join(' + '), '|', Math.round(s.estimado), '|', s.entrou)); }
  else if (passo === 'resultado') { // argumento extra: pasta com a varredura, quando a montagem ficou em outra
    const v = path.join(RAIZ, process.argv.slice(6).find(x => !/^\d+$/.test(x)) || pasta), lerDe = nome => fs.readdirSync(d).filter(f => new RegExp('^' + nome + '-\\d+-\\w+\\.json$').test(f)).map(f => ler(em(f)));
    const slots = {}; for (const u of ler(path.join(RAIZ, 'regras.json')).slots) slots[u.nome] = u.slot;
    const r = resultado({ classe, asc, montadas: lerDe('m'), slots, sementes: ler(path.join(v, 'sementes.json')), cortesFinais: ler(path.join(v, 'cortes-finais.json')), cargas: ler(path.join(v, 'cargas.json')), campanhas: lerDe('c').map(({ res, ...c }) => c) });
    gravar(path.join(RAIZ, `piloto-${classe}-${asc}.json`), r); console.log('candidatas', r.candidatas.length, 'campanha', r.campanha.length);
  }
  else if (passo === 'campanha') { // argumentos extras: armas e habilidades a comparar, separadas por vírgula
    const armas = (process.argv[7] || 'staff').split(','), mais = (process.argv[8] || '').split(',').filter(Boolean), t = [];
    if (await rodar(['pares', rel('pares.json')], em('pares.txt'))) throw Error('pares falhou');
    const specs = campanha(ler(em('pares.json')).pares, ler(path.join(__dirname, 'etapaA.json')).resultados, armas, 6, mais); gravar(em('campanha.json'), specs);
    specs.forEach((s, i) => { for (const L of NIVEIS) t.push({ args: ['campanha', classe, asc, rel('campanha.json'), String(i + 1), String(L), rel(`c-${i + 1}-${L}.json`)], log: em(`c-${i + 1}-${L}.txt`) }); });
    console.log('campanha', specs.length, 'candidatas; falhas', await fila(t, n));
  }
  else if (passo === 'montar') {
    const specs = ler(em('specs.json')), so = (process.argv[7] || '').split(',').filter(Boolean).map(Number), t = [];
    specs.forEach((s, i) => { if (!so.length || so.includes(i + 1)) for (const inv of s.invest || ['entrada', 'medio', 'avancado']) t.push({ args: ['montar', classe, asc, rel('specs.json'), String(i + 1), inv, rel(`m-${i + 1}-${inv}.json`)], log: em(`m-${i + 1}-${inv}.txt`) }); });
    for (let k = t.length - 1; k >= 0; k--) if (fs.existsSync(path.join(POB, t[k].args.at(-1)))) t.splice(k, 1); // já pronta: não repete
    const e = await fila(t, n); console.log('montadas', t.length - e.length, 'falhas', e);
  } else throw Error('passo desconhecido: ' + passo);
}
if (require.main === module) main().catch(e => { console.error(e.message); process.exit(1); });
