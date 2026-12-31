// Um estado (crítico recente, Shock...) conta pela fração do tempo ligado. Antes havia um corte: 1% de velocidade ligava o estado inteiro e parecia render 41% de dano.
// Aqui a build pronta recebe um pouco mais de velocidade ou de crítico por vez, e o dano não pode dar salto. Uso: node testes/testar-degrau.js
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { spawn, spawnSync } = require('child_process');
const L = require('../otimizador/lista.js'); let ok = 0, falhas = 0;
const teste = (n, c, x) => { if (c) ok++; else { falhas++; console.log('FALHOU:', n, x === undefined ? '' : x); } };
const CASOS = [['Witch', 'Blood Mage', 'Witch-BloodMage-staff-Reap'], ['Shadow', 'Assassin', 'Shadow-Assassin-dagger-_melhor'], ['Monk', 'Invoker', 'Monk-Invoker-wand-_melhor'], ['Warrior', 'Warbringer', 'Warrior-Warbringer-staff-_melhor'], ['Ranger', 'Deadeye', 'Ranger-Deadeye-spear-_melhor'], ['Druid', 'Shaman', 'Druid-Shaman-wand-_melhor']];
const passos = [...Array(21)].map((_, i) => i * 3), LINHAS = [n => n + '% increased Skill Speed', n => n * 4 + '% increased Critical Hit Chance'];
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pqp-de-'));
  await Promise.all(CASOS.map(async ([classe, asc, f], i) => {
    const s = path.join(tmp, i + '.json'), linhas = LINHAS.flatMap(l => passos.map(l));
    await new Promise(r => spawn(L.LUAJIT, ['grilo-otimizar.lua', 'degrau', classe, L.ascCalculo(asc), path.join(L.DIR, f + '.json'), s, linhas.join('|')], { cwd: L.POB, stdio: 'ignore', windowsHide: true }).on('close', r));
    let m = []; try { m = JSON.parse(fs.readFileSync(s, 'utf8')); } catch { /* cai no teste */ }
    teste(f + ': mediu tudo', m.length === linhas.length, m.length); if (m.length !== linhas.length) return;
    LINHAS.forEach((_, k) => {
      const v = m.slice(k * passos.length, (k + 1) * passos.length), g = v.slice(1).map((x, j) => x.dps / v[j].dps - 1), pior = Math.max(...g.map(Math.abs));
      teste(f + ': ' + v[1].linha + ' não dá salto', pior < 0.05, g.map(x => (100 * x).toFixed(1)).join(' '));
      teste(f + ': mais ' + v[1].linha.slice(3) + ' não tira dano', Math.min(...g) > -0.005, Math.min(...g));
    });
  }));
  fs.rmSync(tmp, { recursive: true, force: true });
  // a fração passa pela corrente: quem depende de um estado parcial também fica parcial
  const sit = [
    { nome: 'crítico recente em parte', saida: { Speed: 1.5, CritChance: 20 } }, { nome: 'crítico recente sempre', saida: { Speed: 3, CritChance: 60 } }, { nome: 'quase sem crítico', saida: { Speed: 1, CritChance: 0.1 } },
    { nome: 'veneno em parte', saida: { Speed: 1.5, CritChance: 0, PoisonChanceOnHit: 30 }, pontos: ['Blind Targets when you Poison them'] },
  ], arq = path.join(os.tmpdir(), 'pqp-de-' + process.pid + '.json');
  fs.writeFileSync(arq, JSON.stringify(sit)); const r = spawnSync(L.LUAJIT, ['grilo-testar-ligar.lua', arq], { cwd: L.POB, encoding: 'utf8', windowsHide: true }); fs.unlinkSync(arq);
  let x = []; try { x = JSON.parse(r.stdout); } catch { console.log(r.stderr); }
  const perto = (a, b) => Math.abs(a - b) < 1e-6; teste('situações respondidas', x.length === 4);
  if (x.length === 4) {
    teste('fração do crítico', perto(x[0].tempo.critico, 1 - 0.8 ** 6), x[0].tempo.critico); teste('tempo todo conta inteiro', x[1].firme.critico && x[1].tempo.critico === undefined);
    teste('quase nunca não conta', !x[2].firme.critico && x[2].tempo.critico === undefined); teste('cegar herda a fração do veneno', x[3].tempo.veneno > 0 && perto(x[3].tempo.cega, x[3].tempo.veneno), JSON.stringify(x[3].tempo));
  }
  // listas medidas de novo: só na build em que foram medidas, sem mexer em mais nada dela
  const E = require('../otimizador/estados.js'), B = JSON.parse(fs.readFileSync(E.SAIDA, 'utf8')).builds, arqs = Object.values(B).map(b => b.de);
  teste('há listas corrigidas', arqs.length > 0);
  for (const d of arqs) {
    const res = JSON.parse(fs.readFileSync(path.join(L.DIR, d), 'utf8')), n = E.corrigir(res), outra = { ...res, vencedor: { ...res.vencedor, dps: res.vencedor.dps + 1 } };
    if (!(n !== res && n.vencedor === res.vencedor && n.interacoes.unicos)) teste(d + ': lista corrigida entra', false); else ok++;
    if (E.corrigir(outra) !== outra) teste(d + ': build recalculada não usa a lista antiga', false); else ok++;
  }
  console.log('degrau: ' + ok + ' ok, ' + falhas + ' falhas'); process.exit(falhas ? 1 : 0);
})();
