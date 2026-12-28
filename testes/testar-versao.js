// O número da versão é o mesmo em todo lugar, tem lista do que mudou, e não repete o de uma versão já publicada quando o app mudou depois dela.
// Uso: node testes/testar-versao.js
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process'), R = path.join(__dirname, '..'), ler = p => fs.readFileSync(path.join(R, p), 'utf8');
let ok = 0, falhas = 0; const teste = (n, c, x) => { if (c) ok++; else { falhas++; console.log('FALHOU:', n, x === undefined ? '' : x); } };
const v = (ler('dados/versao.js').match(/VERSAO = '([\d.]+)'/) || [])[1], html = ler('PQP.html');
teste('há um número', /^\d+\.\d+\.\d+$/.test(v), v);
teste('título da página', html.includes(`<title>PQP ${v}</title>`)); teste('topo da tela', html.includes(`POE QUE PARIU ${v}<`));
teste('notas desta versão', ler('docs/notas-da-versao.md').startsWith(`## O que mudou na ${v}`));
teste('linha na lista de atualizações', ler('docs/atualizacoes.md').includes(`| **${v}** |`)); teste('página do projeto', ler('README.md').includes(`Versão do código: ${v}`));
// Só dá para comparar numa cópia do Git que tenha as etiquetas; no pacote baixado não há o que comparar.
const git = a => spawnSync('git', a, { cwd: R, encoding: 'utf8', windowsHide: true }), tag = git(['rev-parse', '-q', '--verify', `refs/tags/v${v}`]);
if (tag.status === 0) { const d = git(['diff', '--name-only', `v${v}`, 'HEAD', '--', 'app', 'motor', 'pob', 'guias', 'dados', 'otimizador', 'scripts', 'PQP.html']); teste(`o app mudou depois da v${v} publicada: precisa de número novo`, d.status === 0 && !d.stdout.trim(), d.stdout.split('\n').slice(0, 3).join(', ')); }
console.log(`versão ${v}: ${ok} ok, ${falhas} falhas`); process.exit(falhas ? 1 : 0);
