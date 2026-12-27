// As seis ascensões de prova, em esteira: enquanto uma é montada, a seguinte já é explorada. Retoma de onde parou.
//   node otimizador/pilotos.js [prefixo] [nomes...]
'use strict';
const { spawn } = require('child_process'), fs = require('fs'), path = require('path'), { RAIZ } = require('./descobrir.js');
const LISTA = [['Sorceress', 'Stormweaver'], ['Duelist', 'Master at Arms'], ['Monk', 'Invoker'], ['Warrior', 'Titan'], ['Ranger', 'Deadeye'], ['Witch', 'Lich']];
const no = (script, args) => new Promise(ok => { const p = spawn(process.execPath, [path.join(__dirname, script), ...args], { stdio: ['ignore', 'inherit', 'inherit'], windowsHide: true }); p.on('close', ok); p.on('error', () => ok(1)); });
const pasta = (pre, asc) => pre + '-' + asc.replace(/ /g, '');
async function main() {
  const [pre = 'V3', ...so] = process.argv.slice(2), l = LISTA.filter(x => !so.length || so.includes(x[1])); let antes = Promise.resolve();
  for (const [c, a] of l) { const d = pasta(pre, a); await no('descobrir.js', [c, a, d, 'busca', '10']); await antes; antes = (async () => { await no('descobrir.js', [c, a, d, 'montar', '8', 'avancado,entrada']); await no('descobrir.js', [c, a, d, 'fechar', '6']); await no('descobrir.js', [c, a, d, 'combate', '4']); console.log('PRONTA', a, new Date().toLocaleTimeString('pt-BR')); })(); }
  await antes; console.log('FIM');
}
module.exports = { LISTA, pasta };
if (require.main === module) main();
