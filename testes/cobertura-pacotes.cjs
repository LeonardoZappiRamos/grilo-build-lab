// Mesma exigência do PQP-Stormweaver.cjs (que fica intacto), lida no esquema da segunda via: otimizador/combina/piloto-<Classe>-<Ascensao>.json.
// Presença não é vitória: diz também se o motor levou o pacote adiante sozinho ou se ele só foi montado por ser referência.
// node testes/cobertura-pacotes.cjs --exigir
'use strict';
const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '../otimizador/combina');
const arqs = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => /^piloto-.*\.json$/.test(f)) : []; let achou = 0;
for (const f of arqs) {
  const x = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), s = x.candidatas.filter(c => c.ativa === 'Spark');
  const combos = s.filter(c => c.gatilho === 'Cast on Elemental Ailment' && c.disparada === 'Comet' && c.anel === 'Call of the Brotherhood');
  console.log(x.classe, x.ascensao, '| candidatas', x.candidatas.length, '| Spark principal', s.length, '| pacotes documentados', combos.length);
  for (const c of combos) console.log('  ', c.invest, '| dano', Math.round(c.dps), '| disparado', Math.round(c.disparado), '| Comet por segundo', c.disparosPorSegundo.toFixed(2), '|', c.entrou);
  if (x.ascensao === 'Stormweaver') achou += combos.length;
}
if (process.argv.includes('--exigir') && !achou) { console.log('FALTA o pacote de referência'); process.exitCode = 1; }
