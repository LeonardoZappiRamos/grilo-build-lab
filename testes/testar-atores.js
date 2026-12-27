// Quem executa cada habilidade, qual mata e se os requisitos cabem no mesmo conjunto. Regras em pob/grilo-atores.lua; casos em testes/ficha/atores.lua.
const { execFileSync } = require('child_process'), path = require('path'), fs = require('fs');
const lua = [process.env.LUAJIT, path.join(process.env.LOCALAPPDATA || '', 'Programs/LuaJIT/bin/luajit.exe')].find(p => p && fs.existsSync(p)) || 'luajit';
try { process.stdout.write(execFileSync(lua, ['../testes/ficha/atores.lua'], { cwd: path.join(__dirname, '../pob'), encoding: 'utf8' })); }
catch (e) { process.stdout.write((e.stdout || '') + (e.stderr || '')); console.log('REPROVADO'); process.exit(1); }
