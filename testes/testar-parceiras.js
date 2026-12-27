// Espaço vazio, quem mata, o que combina e a escolha da pessoa. Conta de verdade no Path of Building, com builds montadas pelo próprio app (sem personagem de ninguém). Uns 2 minutos.
const { execFile } = require('child_process'), path = require('path'), fs = require('fs'), os = require('os');
const lua = [process.env.LUAJIT, path.join(process.env.LOCALAPPDATA || '', 'Programs/LuaJIT/bin/luajit.exe')].find(p => p && fs.existsSync(p)) || 'luajit';
const pob = path.join(__dirname, '../pob'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pqp-parc-')); let n = 0, ruins = 0;
const teste = (nome, ok, obs) => { n++; if (!ok) { ruins++; console.log('FALHOU', nome, obs === undefined ? '' : JSON.stringify(obs).slice(0, 400)); } };
const rodar = (nome, args, env) => new Promise(ok => { const s = path.join(tmp, nome + '.json'); execFile(lua, ['grilo-otimizar.lua', ...args, s], { cwd: pob, env: { ...process.env, PQP_PRINCIPAL: '', ...env }, maxBuffer: 1e8, windowsHide: true }, () => { try { ok(JSON.parse(fs.readFileSync(s, 'utf8'))); } catch { ok(null); } }); });
const xml = f => path.join(__dirname, 'ficha', f), pedido = (nome, p) => { const f = path.join(tmp, nome + '.pedido'); fs.writeFileSync(f, JSON.stringify({ foco: 'itens', precos: {}, ligadas: {}, ...p })); return f; };
(async () => {
  const ED = { asc: 'Stormweaver', arma: 'wand', gema: 'Essence Drain', principal: 'Essence Drain', principalId: 'EssenceDrainPlayer' };
  const [lido, manual, itens, parc, titan, of] = await Promise.all([
    rodar('lido', ['personagem', xml('dano-no-tempo.xml')]),
    rodar('manual', ['personagem', xml('dano-no-tempo.xml')], { PQP_PRINCIPAL: 'BonestormPlayer' }),
    rodar('itens', ['mudar', xml('dano-no-tempo.xml'), pedido('itens', { ...ED, soPlano: 'alto' })]),
    rodar('parc', ['mudar', xml('dano-no-tempo.xml'), pedido('parc', { ...ED, so: 'parceiras' })]),
    lerTitan(),
    rodar('of', ['anuncios', xml('dano-no-tempo.xml'), pedido('of', { ofertas: 'candidatos', objetivo: 'dano', principal: 'Essence Drain', principalId: 'EssenceDrainPlayer', slot: 'Weapon 1', posicoes: ['Weapon 2', 'Helmet'] })])]);
  const main = r => ((r && r.habilidades || []).find(h => h.principal) || {}).id;
  teste('quem mata é a de maior dano medido', main(lido) === 'EssenceDrainPlayer', main(lido));
  teste('sem quem extraia Impale, ninguém ganha dano de Impale', lido && !lido.impale, lido && lido.impale);
  teste('a escolha da pessoa vale mais que a conta', main(manual) === 'BonestormPlayer' && /jogador/.test(manual.porque), manual && manual.porque);
  const it = itens && itens.plano && itens.plano.itens || [], foco = it.find(i => i.slot === 'Weapon 2');
  teste('espaço vazio entra na busca', ['Weapon 2', 'Helmet', 'Ring 2'].every(s => it.some(i => i.slot === s)), it.map(i => i.slot));
  teste('mão vazia de varinha recebe um foco', foco && /Focus/.test(foco.item.base + ' ' + foco.item.tipo) && foco.dano > 0, foco && [foco.item, foco.dano]);
  teste('a peça em branco nunca aparece', it.length && it.every(i => (i.item.linhas || []).length), it.map(i => i.item.base));
  const q = of ? require('../motor/ofertas.js').consultas(of, { orcamento: 10, cambio: { divine: 1 } }) : [];
  teste('a compra de verdade procura foco para a mão vazia', q.some(x => x.slot === 'Weapon 2' && JSON.stringify(x.consulta).includes('armour.focus')), q.map(x => x.slot));
  const c = parc && parc.caminho || {}, l = c.lista || [], t = l.find(x => x.ator === 'totem' && (x.sustenta || []).some(s => s.gema === 'Essence Drain'));
  teste('acha sozinho um parceiro que vive do dano que a build já aplica', t && t.ganho >= 3 && !(t.condicoes || []).length, l.map(x => x.gema));
  teste('desligar a sua habilidade derruba o parceiro', t && t.sustenta.every(s => s.some > 0), t && t.sustenta);
  const usa = Object.fromEntries((c.usa || []).map(u => [u.gema, u]));
  teste('duas maldições: a que não vale aparece com zero', usa.Despair && usa.Enfeeble && usa.Despair.dano > 0 && usa.Enfeeble.dano === 0, [usa.Despair, usa.Enfeeble]);
  teste('Contagion é marcada como a que espalha', usa.Contagion && usa.Contagion.espalha === true, usa.Contagion);
  teste('controle: em build de martelo, o mesmo parceiro não vira recomendação', titan && titan.caminho && !(titan.caminho.lista || []).some(x => t && x.gema === t.gema), titan && titan.caminho && titan.caminho.lista && titan.caminho.lista.map(x => x.gema));
  teste('nenhum ganho impossível', [...l, ...(titan && titan.caminho && titan.caminho.lista || [])].every(x => x.ganho < 500));
  fs.rmSync(tmp, { recursive: true, force: true }); console.log(n - ruins + ' de ' + n + ' passaram'); if (ruins) { console.log('REPROVADO'); process.exit(1); }
})();
async function lerTitan() { const p = await rodar('titan-l', ['personagem', xml('titan-guia.xml')]), h = p && p.habilidades.find(x => x.principal); return h && rodar('titan', ['mudar', xml('titan-guia.xml'), pedido('titan', { asc: 'Titan', arma: p.arma, gema: h.gema, principal: h.gema, principalId: h.id, so: 'parceiras' })]); }
