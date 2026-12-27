// Junta o que o motor mediu (montagem e ficha de combate) com a luta simulada. Um candidato por linha, cada medida separada: não há "vencedor" escondido numa nota só.
//   node otimizador/avaliar.js <pasta> [pasta...]
'use strict';
const fs = require('fs'), path = require('path'), L = require('../motor/luta.js'), { ler, gravar, RAIZ } = require('./descobrir.js');
const CONDICAO = { Shocked: 'alvo com Shock', Ignited: 'alvo pegando fogo', Frozen: 'alvo congelado', Chilled: 'alvo com Chill' };
function fichaDeLuta(c) { // traduz a ficha do motor para o simulador
  const v = Math.max(0.01, c.velocidade), g = c.gatilho && c.gatilho.fontes.length && c.gatilho.custo > 0 ? { ...c.gatilho, recarga: c.gatilho.recarga > 0 && Number.isFinite(c.gatilho.recarga) ? c.gatilho.recarga : 0 } : undefined;
  return { velocidade: v, preparo: 1 / v, custo: c.custo, danoPorUso: c.habilidade / v, mana: c.mana, manaPorSegundo: c.manaPorSegundo, manaPorUso: c.manaPorUso, frasco: c.frasco, gatilho: g, continuo: g ? 0 : Math.max(0, c.rajada - c.habilidade) };
}
function medir(m, c, op) {
  const f = fichaDeLuta(c), s = L.simular(f, op), semMana = f.gatilho && f.gatilho.custoMana ? L.simular({ ...f, gatilho: { ...f.gatilho, custoMana: 0 } }, op) : null;
  const falta = m.final && m.final.falta > 0.01 ? Math.ceil(m.final.falta) : 0; const golpes = c.comum && c.comum.porAcerto > 0 ? Math.max(1, Math.ceil(c.comum.vida / c.comum.porAcerto)) : null, cond = [];
  if (falta) cond.push(`NÃO FUNCIONA assim: faltam ${falta} de atributo para usar o equipamento`); if (m.spec.supoe) cond.push(m.spec.supoe); if (c.estagios) cond.push(`carrega ${c.estagios} estágios por uso`); if (c.canaliza) cond.push('precisa ficar parado canalizando');
  if (c.cobertura && c.cobertura.vale < 0.02) cond.push(`o gatilho ${c.spec.gatilho} acrescenta só ${(100 * Math.max(0, c.cobertura.vale)).toFixed(1).replace('.', ',')}% do dano: pode ficar de fora`); else if (c.gatilho || c.cobertura) cond.push('depende do gatilho ' + (c.spec.gatilho || c.gatilho.nome)); if (c.cobertura && c.cobertura.parte < 0.95) cond.push(`o efeito da magia disparada só fica no alvo ${Math.round(100 * c.cobertura.parte)}% do tempo`); if (c.rajadaCondicional && c.rajadaCondicional > c.rajada * 1.05) cond.push('tem rajada maior que só vale em janela curta'); if (s[60].tempoAtacando < 0.95) cond.push(`fica sem mana: ataca ${Math.round(100 * s[60].tempoAtacando)}% de um minuto`);
  for (const e of c.estados || []) if (CONDICAO[e]) cond.push(CONDICAO[e]);
  return { valida: !falta, faltaAtributo: falta, nome: m.spec.nome, invest: m.invest, familia: m.spec.familia, gema: m.spec.gema, arma: m.spec.arma, gatilho: m.spec.gatilho, disparada: m.spec.disparada, itens: m.spec.itens, linhagem: m.spec.linhagem, entrou: m.spec.entrou,
    motor: c.dps, rajadaMotor: c.rajada, rajada: s[3].dps, sustentado: { 10: s[10].dps, 30: s[30].dps, 60: s[60].dps }, acumulado: Object.fromEntries(L.TEMPOS.map(T => [T, s[T].acumulado])), chefe: s[30].dps, seDisparoNaoPagaMana: semMana ? semMana[30].dps : undefined,
    disparosPorSegundo: s[60].disparosPorSegundo, limpeza: c.comum ? { dps: c.comum.dps, golpesPorMonstro: golpes, monstrosPorSegundo: golpes ? c.velocidade / golpes : null, area: c.comum.area, projeteis: c.comum.projeteis } : null,
    sobrevivencia: { ehp: c.ehp, vida: c.vida, escudo: c.escudo, res: c.res, regenVida: c.regenVida, recargaEscudo: c.recargaEscudo }, mobilidade: { velocidade: c.movimento, paradoParaAtacar: !!(c.canaliza || c.estagios) }, condicoes: cond, simulacaoContraMotor: c.dps > 0 ? s[30].dps / c.dps - 1 : null };
}
// frente de Pareto entre as montadas: ninguém é melhor em tudo
const EIXOS = [x => x.rajada, x => x.sustentado[60], x => x.limpeza ? x.limpeza.dps : 0, x => x.sobrevivencia.ehp, x => x.mobilidade.velocidade || 0];
const domina = (a, b) => EIXOS.every(f => f(a) >= f(b)) && EIXOS.some(f => f(a) > f(b) * 1.001);
const melhores = l => { const max = f => l.slice().sort((a, b) => f(b) - f(a))[0], n = x => x && x.nome + ' [' + x.invest + ']'; return { rajada: n(max(EIXOS[0])), umMinuto: n(max(EIXOS[1])), limpeza: n(max(EIXOS[2])), sobrevivencia: n(max(EIXOS[3])), equilibrio: n(max(x => Math.log(Math.max(1, x.sustentado[30])) + 0.5 * Math.log(Math.max(1, Math.min(x.sobrevivencia.ehp, 1.2e5))))) }; };
// montagem que não consegue vestir o próprio equipamento fica no fim da lista e não disputa nada: o dano dela só existe na conta
function ordenar(l) { l.sort((a, b) => b.valida - a.valida || b.sustentado[30] - a.sustentado[30]); for (const x of l) x.naFrente = x.valida && !l.some(y => y.valida && domina(y, x)); return l; }
function avaliar(pasta) {
  const d = path.join(RAIZ, pasta), l = [];
  for (const f of fs.readdirSync(d).filter(f => /^m-\d+-\w+\.json$/.test(f)).sort()) { const g = path.join(d, 'l' + f.slice(1)); if (!fs.existsSync(g)) { console.log('sem ficha', f); continue; } l.push({ arquivo: f, ...medir(ler(path.join(d, f)), ler(g)) }); }
  ordenar(l);
  const r = { pasta, candidatas: l, melhores: melhores(l.some(x => x.valida) ? l.filter(x => x.valida) : l) }; gravar(path.join(d, 'avaliacao.json'), r); return r;
}
module.exports = { ordenar, fichaDeLuta, medir, avaliar, domina };
if (require.main === module) for (const p of process.argv.slice(2)) { const r = avaliar(p); console.log('\n' + p, JSON.stringify(r.melhores)); for (const x of r.candidatas) console.log(x.naFrente ? '*' : ' ', x.nome, x.invest, '| motor', Math.round(x.motor), '| 3s', Math.round(x.rajada), '10s', Math.round(x.sustentado[10]), '30s', Math.round(x.sustentado[30]), '60s', Math.round(x.sustentado[60]), '| limpa', x.limpeza && Math.round(x.limpeza.dps), '| ehp', Math.round(x.sobrevivencia.ehp), '| mov', x.mobilidade.velocidade, '|', x.condicoes.join('; ')); }
