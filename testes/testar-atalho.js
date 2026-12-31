// Estado parcial que não muda nada na build (crítico recente numa build que não liga para crítico) não pode custar uma conta a mais por ponto testado.
// Já aconteceu: o Path of Building põe uma lista vazia de joias em todo pedido, o atalho desligava e a busca levava o dobro do tempo.
// Aqui a mesma build testa pontos com o atalho e sem ele: os danos têm de ser iguais, e com o atalho as contas a mais têm de sumir. Uso: node testes/testar-atalho.js
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process');
const L = require('../otimizador/lista.js'); let ok = 0, falhas = 0;
const teste = (n, c, x) => { if (c) ok++; else { falhas++; console.log('FALHOU:', n, x === undefined ? '' : x); } };
const troca = (t, a, b) => { if (t.split(a).length !== 2) throw Error('trecho do motor mudou, ajuste o teste: ' + a.slice(0, 60)); return t.replace(a, () => b); };
const marca = 'tmp-atalho-' + process.pid, lig = marca + '-l.lua', oti = marca + '-o.lua', PONTOS = 60;
const CASOS = ['Shadow-Infiltrator-bow', 'Warrior-Titan-mace2', 'Druid-Oracle-spear'];
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pqp-at-'));
  try {
    // cópia do motor com um contador; o motor de verdade não muda
    fs.writeFileSync(path.join(L.POB, lig), troca(fs.readFileSync(path.join(L.POB, 'grilo-ligar.lua'), 'utf8'), 'local function com(ids) local s = {}', 'local function com(ids) CONTA = (CONTA or 0) + 1 local s = {}'));
    let t = fs.readFileSync(path.join(L.POB, 'grilo-otimizar.lua'), 'utf8'); t = troca(t, 'loadfile("grilo-ligar.lua")', `loadfile("${lig}")`);
    t = troca(t, 'elseif modo == "affinity" then', `elseif modo == "atalho" then (function()
  local res = json.decode(ler(a1)) montarVencedor(res.classe, a3, res.vencedor)
  local nos, v = {}, {} for _, n in pairs(build.spec.nodes) do if not n.alloc and n.path and #n.path > 0 and #n.path <= 6 then nos[#nos + 1] = n end end table.sort(nos, function(a, b) return a.id < b.id end)
  calcular(nil) CONTA = 0
  for i = 1, math.min(${PONTOS}, #nos) do local add = {} for _, p in ipairs(nos[i].path) do add[p] = true end v[i] = string.format("%.10g", dps(calcular({ addNodes = add }))) end
  gravar(a2, { conta = CONTA, v = v }) end)()
elseif modo == "affinity" then`);
    fs.writeFileSync(path.join(L.POB, oti), t);
    const um = (f, sem) => new Promise(r => { const de = path.join(L.DIR, f + '-_melhor.json'), s = path.join(tmp, f + sem + '.json'), env = { ...process.env }; delete env.GRILO_SEM_ATALHO; if (sem) env.GRILO_SEM_ATALHO = '1';
      spawn(L.LUAJIT, [oti, 'atalho', de, s, L.ascCalculo(JSON.parse(fs.readFileSync(de, 'utf8')).ascensao)], { cwd: L.POB, stdio: 'ignore', windowsHide: true, env }).on('close', () => { try { r(JSON.parse(fs.readFileSync(s, 'utf8'))); } catch { r(null); } }); });
    let menos = 0;
    await Promise.all(CASOS.map(async f => { const [a, b] = await Promise.all([um(f, ''), um(f, 1)]);
      teste(f + ': mediu', a && b && a.v.length === PONTOS && b.v.length === PONTOS); if (!a || !b) return;
      teste(f + ': mesmo dano com e sem o atalho', a.v.every((x, i) => Math.abs(x / b.v[i] - 1) < 1e-6 || x === b.v[i]));
      console.log(`  ${f}: ${a.conta} contas a mais com o atalho, ${b.conta} sem`); if (b.conta >= PONTOS && a.conta < b.conta / 4) menos++; }));
    // O vigia só vale para condição que o Path of Building lê pelo caminho comum (GetCondition). Se um patch passar a ler direto, o atalho erraria calado.
    const nomes = ['CritRecently', 'SkillCritRecently', 'CritInPast8Sec'], mods = path.join(L.POB, 'Modules');
    for (const m of fs.readdirSync(mods).filter(m => /^Calc.*\.lua$/.test(m))) { const x = fs.readFileSync(path.join(mods, m), 'utf8'); teste(m + ': não lê o crítico recente por fora', !nomes.some(n => x.includes('"' + n + '"') || x.includes('"Condition:' + n + '"'))); }
    teste('o vigia ainda acha a tabela de condições', /local conditionName = setmetatable/.test(fs.readFileSync(path.join(L.POB, 'Classes/ModStore.lua'), 'utf8')));
    teste('o atalho corta as contas a mais em pelo menos duas builds', menos >= 2, menos);
  } finally { for (const f of [lig, oti]) fs.rmSync(path.join(L.POB, f), { force: true }); fs.rmSync(tmp, { recursive: true, force: true }); }
  console.log(`atalho: ${ok} ok, ${falhas} falhas`); process.exit(falhas ? 1 : 0);
})();
