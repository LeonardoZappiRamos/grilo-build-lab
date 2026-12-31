// Inventário do que o motor conhece, regra por regra, e contagem das lacunas com denominador. Uso: node scripts/gerar-cobertura.mjs [pasta de saída]
// Lê os dados com pob/grilo-cobertura.lua (não calcula nada). Grava cobertura.json (completo) e cobertura-resumo.json. Ter muitos registros não é ter cobertura:
// cada etapa é contada à parte, e "validada em jogo" só vale com medição registrada em docs/medicoes-em-jogo.json.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..'), L = createRequire(import.meta.url)('../otimizador/lista.js'), DESTINO = process.argv[2] || join(RAIZ, 'docs', 'cobertura');
const tmp = join(tmpdir(), `pqp-cobertura-${process.pid}.jsonl`), r = spawnSync(L.LUAJIT, ['grilo-cobertura.lua', tmp], { cwd: L.POB, encoding: 'utf8', windowsHide: true });
if (r.status !== 0) { console.error(r.stderr || r.stdout); process.exit(1); }
const regs = readFileSync(tmp, 'utf8').trim().split('\n').map(x => JSON.parse(x)); rmSync(tmp, { force: true });
const erros = regs.find(x => x.cat === '_erros').lista, ascensoes = regs.find(x => x.cat === '_ascensoes').lista; if (erros.length) { console.error('Leitura incompleta:', erros); process.exit(1); }
const le = f => existsSync(join(RAIZ, f)) ? readFileSync(join(RAIZ, f), 'utf8') : '';
const PATCH = JSON.parse(le("dados/etiquetas.json")).patch, limpa = t => t.replace(/\{[^}]*\}/g, '').replace(/\s+/g, ' ').trim();
// descoberta: a busca liga a linha a alguma etiqueta (precisa, dá, aumenta)
const etiquetada = new Map(), nomeEtiqueta = new Set();
for (const p of JSON.parse(le('dados/etiquetas.json')).pecas) { for (const l of p.linhas || []) { const n = (l.precisa || []).length + (l.da || []).length + (l.aumenta || []).length > 0; const k = limpa(l.texto); etiquetada.set(k, etiquetada.get(k) || n); if (n) nomeEtiqueta.add(p.tipo + ':' + p.nome); } }
// interface: o texto existe nos dados que a tela carrega
const tela = readdirSync(join(RAIZ, 'dados')).filter(f => /\.js$/.test(f)).map(f => le('dados/' + f)).join('\n'), textos = new Set((tela.match(/"(?:[^"\\]|\\.)*"/g) || []).map(x => x.slice(1, -1))), naTela = t => textos.has(JSON.stringify(t).slice(1, -1));
// teste: o nome aparece num teste automático do projeto
const testes = readdirSync(join(RAIZ, 'testes')).filter(f => /\.m?js$/.test(f)).map(f => [f, le('testes/' + f)]).concat(readdirSync(join(RAIZ, 'testes/ficha')).filter(f => /\.lua$/.test(f)).map(f => ['ficha/' + f, le('testes/ficha/' + f)]));
const jaVi = new Map(), testeDe = n => { if (!n || n.length <= 5) return []; if (!jaVi.has(n)) jaVi.set(n, testes.filter(([, t]) => t.includes(n)).map(([f]) => f)); return jaVi.get(n); };
const emJogo = existsSync(join(RAIZ, 'docs/medicoes-em-jogo.json')) ? JSON.parse(le('docs/medicoes-em-jogo.json')) : {};
const acha = (t, l) => l.filter(([re]) => re.test(t)).map(([, n]) => n);
const QUEM = [[/\bCompanions?\b/i, 'companheiro'], [/\bMinions?\b|\bSkeletons?\b|\bSpectres?\b|\bZombies?\b/i, 'lacaio'], [/\bTotems?\b/i, 'totem'], [/\bTraps?\b/i, 'armadilha'], [/\bAll(?:y|ies)\b/i, 'aliado'], [/\bBanners?\b/i, 'estandarte'], [/\bMirages?\b|\bClones?\b/i, 'cópia'], [/\bEnem(?:y|ies)\b/i, 'inimigo']];
const quem = t => { const l = acha(t, QUEM); if (!l.length || /\byou\b|\byour\b/i.test(t)) l.unshift('jogador'); return l; };
const trecho = (t, re) => (t.match(re) || [null])[0];
const regra = (x, l, i) => { const t = limpa(l.t); return {
  id: `${x.id}#${i + 1}`, texto: t, beneficiario: quem(t), condicao: trecho(t, /\b(?:while|when|whenever|if|against|during|after|once|unless|for each|per)\b[^,;]*/i), duracao: trecho(t, /\bfor (?:\d[\d.]*|\([\d.-]+\)) seconds?\b|\bevery (?:\d[\d.]*) seconds?\b/i), custo: trecho(t, /\b(?:costs?|spend|consumes?|reserves?|lose|sacrifice)\b[^,;]*/i),
  conjunto: /weapon set/i.test(t) ? trecho(t, /weapon set[^,;]*/i) : null, formula: l.mods && l.mods.length ? l.mods : null, condicoesInternas: l.cond && l.cond.length ? l.cond : null, evidencia: 'dados do jogo no Path of Building ' + PATCH, semConsumidor: l.semConsumidor,
  estados: { presente: true, lida: l.leitura === 'sim' ? true : l.leitura === 'parcial' ? 'parcial' : l.leitura === 'reconhecida sem efeito' ? 'reconhecida, sem efeito' : false, calculada: l.calculo === 'direto' || l.calculo === 'indireto' ? l.calculo : l.calculo === 'parcial' ? 'parcial' : false, descoberta: etiquetada.get(t) === true, interface: naTela(t), validadaEmJogo: emJogo[x.id] ? emJogo[x.id] : false } }; };
const itens = [], cat = {}, porAsc = {};
for (const x of regs) {
  if (x.cat[0] === '_') continue;
  const t = testeDe(x.nome), o = { id: x.id, categoria: x.cat, nome: x.nome || null, ascensao: x.asc, chave: x.chave, tipo: x.tipo, etiquetas: x.tags, testes: t.length ? t : undefined };
  const c = cat[x.cat] ??= { registros: 0, nomeCitadoEmTeste: 0 }; c.registros++; if (t.length) c.nomeCitadoEmTeste++;
  const soma = (k, v) => { c[k] = (c[k] || 0) + (v ? 1 : 0); };
  if (x.linhas) { o.regras = x.linhas.map((l, i) => regra(x, l, i));
    for (const g of o.regras) { const s = g.estados; soma('regras', 1); soma('lidas', s.lida === true); soma('lidasEmParte', s.lida === 'parcial'); soma('semLeitura', s.lida === false); soma('reconhecidasSemEfeito', s.lida === 'reconhecida, sem efeito'); soma('calculadas', s.calculada === 'direto' || s.calculada === 'indireto'); soma('semConsumidorAchado', s.lida === true && (s.calculada === false || s.calculada === 'parcial')); soma('ligadasNaBusca', s.descoberta); soma('naTela', s.interface); soma('validadasEmJogo', Boolean(s.validadaEmJogo)); } }
  if (x.efeitos) { o.efeitos = x.efeitos; o.semEfeito = x.semEfeito; soma('efeitoAusente', x.semEfeito); soma('ligadasNaBusca', nomeEtiqueta.has((x.cat === 'suporte' ? 'suporte:' : 'gema:') + x.nome)); soma('naTela', naTela(x.nome)); }
  if (x.ignoradas) { o.gemas = x.gemas; o.estatisticasLidas = x.lidas; o.estatisticasIgnoradas = x.ignoradas; c.estatisticas = (c.estatisticas || 0) + x.lidas + x.ignoradas.length; c.estatisticasIgnoradas = (c.estatisticasIgnoradas || 0) + x.ignoradas.length; o.quemUsa = x.ignoradas.filter(s => /^skill_unusable$|disabled_unless_cloned|^(?:skill_)?used_by_/.test(s)); if (!o.quemUsa.length) delete o.quemUsa; else soma('usadasPorOutraEntidade', 1); }
  if (x.fontes) { o.fontes = x.fontes; o.usos = x.usos; soma('semFonteAchada', !x.fontes.length); }
  if (x.asc && x.linhas) { const a = porAsc[x.asc] ??= { pontos: 0, regras: 0, lidas: 0, semLeitura: 0, exemplos: [] }; a.pontos++; for (const g of o.regras) { a.regras++; if (g.estados.lida === true) a.lidas++; else if (g.estados.lida === false) { a.semLeitura++; a.exemplos.push(`${x.id} ${x.nome}: ${g.texto}`); } } }
  itens.push(o);
}
const dup = {}; for (const x of regs) if (['gema', 'meta', 'suporte'].includes(x.cat)) (dup[x.nome] ??= []).push(x.id); const repetidos = Object.entries(dup).filter(([, v]) => v.length > 1);
const T = (k, f = () => true) => Object.entries(cat).filter(([c]) => f(c)).reduce((n, [, c]) => n + (c[k] || 0), 0);
const resumo = { patch: PATCH, categorias: cat, total: { registros: itens.length, regras: T('regras'), lidas: T('lidas'), semLeitura: T('semLeitura'), ligadasNaBusca: T('ligadasNaBusca', c => cat[c].regras), validadasEmJogo: T('validadasEmJogo') },
  gemas: { registros: T('registros', c => ['gema', 'meta', 'suporte'].includes(c)), meta: cat.meta.registros, nomesRepetidos: repetidos.length }, ascensoes: { nomes: ascensoes.length, comArvorePropria: ascensoes.filter(a => a.nos).length, pontos: ascensoes.reduce((n, a) => n + a.nos, 0), semArvorePropria: ascensoes.filter(a => !a.nos).map(a => a.nome) },
  porAscensao: Object.fromEntries(Object.entries(porAsc).sort()),
  limites: ['"nomeCitadoEmTeste" só diz que o nome aparece em algum teste, não que a regra foi testada.', '"calculadas" quer dizer que o nome do modificador aparece no código de cálculo. Não prova que o número está certo.', '"semConsumidorAchado" é busca por texto: pode haver uso que ela não enxerga.', 'beneficiário, condição, duração e custo saem do texto em inglês. Campo vazio quer dizer que não foi extraído, e não que não exista.', 'O Path of Building não guarda o número dos itens únicos: o identificador é o arquivo e a posição nele, e muda se a lista mudar.', 'O texto de um único pode ocupar mais de uma linha: parte das linhas sem leitura é continuação da anterior.'] };
const corpo = itens.map(x => JSON.stringify(x)).join(',\n'); resumo.sha256 = createHash('sha256').update(corpo).digest('hex');
mkdirSync(DESTINO, { recursive: true });
writeFileSync(join(DESTINO, 'cobertura.json'), `{"resumo":${JSON.stringify(resumo)},"nomesRepetidos":${JSON.stringify(Object.fromEntries(repetidos))},"ascensoes":${JSON.stringify(ascensoes)},"itens":[\n${corpo}\n]}\n`);
writeFileSync(join(DESTINO, 'cobertura-resumo.json'), JSON.stringify(resumo, null, 1) + '\n');
console.log(JSON.stringify(resumo.total), JSON.stringify(resumo.gemas), JSON.stringify(resumo.ascensoes)); console.table(cat);
