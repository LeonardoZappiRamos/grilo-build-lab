// O "Como jogar" de todas as fases dos 27 guias: nada de habilidade de outra arma, maldição não é efeito permanente, e o limite de maldições vale.
const path = require('path'), R = p => path.join(__dirname, '..', p); global.window = {};
require(R('otimizador/montar-guias.js')); require(R('guias/gerados.js')); // montar-guias cria o window e a árvore
const L = require(R('otimizador/lista.js')), fs = require('fs'), A = window.ARVORE;
let n = 0; const ruins = []; const teste = (nome, ok, x) => { n++; if (!ok) ruins.push(nome + ' ' + JSON.stringify(x || '').slice(0, 200)); };
const guias = window.GUIAS.filter(g => g.gerado); teste('27 guias', guias.length === 27, guias.length);
const usadas = new Map(); for (const e of JSON.parse(fs.readFileSync(L.ETAPA_A, 'utf8')).resultados) if (e.dps > 0) (usadas.get(e.gema) || usadas.set(e.gema, new Set()).get(e.gema)).add(L.ARMA_NOME[e.arma]);
let pares = 0;
for (const g of guias) { let extra = 0;
  for (const f of g.fases) { const nome = `${g.ascensao} ${f.niveis.join('-')}`;
    extra += (f.passivas || []).flatMap(p => p.caminho || []).filter(id => ((A.nos[id] || {}).s || []).some(s => /additional Curse/.test(s))).length;
    const m = f.habilidades.filter(h => h.papel === 'Maldição'); teste(nome + ': maldições dentro do limite', m.length <= 1 + extra + (f === g.fases.at(-1) ? 1 : 0), m.map(h => h.gema));
    teste(nome + ': maldição não é "ligada"', !f.combo.some(c => c.startsWith('Mantenha ligado') && m.some(h => c.includes(h.gema))), f.combo);
    const p = f.habilidades.find(h => h.papel === 'Dano principal'); for (const h of f.habilidades.filter(h => /^(Limpar grupos|Alternativa)$/.test(h.papel))) { const armas = usadas.get(h.gema); teste(nome + `: ${h.gema} serve com a arma da fase`, !armas || armas.has(f.arma) || f === g.fases.at(-1), [f.arma, [...armas || []]]); if (/depois .* no mesmo inimigo/.test(f.combo.join())) pares++; } } }
teste('quem espalha dano de caos acompanha a habilidade que deixa dano de caos', pares > 0, pares);
console.log(n - ruins.length + ' de ' + n + ' passaram'); for (const x of ruins) console.log('FALHOU', x); process.exit(ruins.length ? 1 : 0);
