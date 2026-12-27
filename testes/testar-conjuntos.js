// Troca só é aceita se serve em todos os conjuntos de armas em uso (pob/grilo-conjuntos.lua); casos em testes/ficha/conjuntos.lua.
const { execFileSync } = require('child_process'), path = require('path'), fs = require('fs');
const lua = [process.env.LUAJIT, path.join(process.env.LOCALAPPDATA || '', 'Programs/LuaJIT/bin/luajit.exe')].find(p => p && fs.existsSync(p)) || 'luajit';
try { process.stdout.write(execFileSync(lua, ['../testes/ficha/conjuntos.lua'], { cwd: path.join(__dirname, '../pob'), encoding: 'utf8' })); }
catch (e) { process.stdout.write((e.stdout || '') + (e.stderr || '')); console.log('REPROVADO'); process.exit(1); }
