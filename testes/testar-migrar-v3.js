// Migração entre duas builds quaisquer, com o Path of Building de verdade. A Astramentis é a regressão obrigatória: segura a Força do peitoral,
// e trocá-la antes da hora desliga a build com a calculadora ainda mostrando o mesmo dano.
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process'), R = path.join(__dirname, '..'), { LUAJIT } = require('../otimizador/lista.js');
let ok = 0, ruim = 0; const teste = (n, c, x) => { if (c) ok++; else { ruim++; console.log('FALHOU', n, x === undefined ? '' : JSON.stringify(x)); } };
const T = path.join(__dirname, 'ficha', 'tmp-migrar'), rel = n => `../testes/ficha/tmp-migrar-${n}.json`, ler = n => JSON.parse(fs.readFileSync(`${T}-${n}.json`, 'utf8')), grava = (n, o) => fs.writeFileSync(`${T}-${n}.json`, JSON.stringify(o));
const lua = (...a) => { const r = spawnSync(LUAJIT, ['grilo-via2.lua', 'combinar', ...a], { cwd: path.join(R, 'pob'), encoding: 'utf8', windowsHide: true, timeout: 280000 }); if (r.status) console.log((r.stderr || r.stdout || '').slice(-400)); return r.status === 0; };
const fotos = m => [m.antes, ...m.usarJa.map(x => x.foto), m.noDiaDaTroca, ...m.depois.map(x => x.foto), m.fim].filter(Boolean), nomes = l => l.map(x => x.slot);
try {
  teste('prova montada', lua('provaAtributo', 'Sorceress', 'Stormweaver', '../testes/ficha/migra-base.json', 'Astramentis', rel('a'), rel('b')));
  // 1) sair da Astramentis
  teste('migração calculada', lua('migrar', 'Sorceress', 'Stormweaver', rel('a'), rel('b'), rel('m'))); const m = ler('m'), ordem = [...nomes(m.usarJa), ...nomes(m.guardar), ...nomes(m.depois)];
  teste('nenhuma etapa deixa a build desligada', fotos(m).every(f => f.falta <= 0.01 && f.dps > 0), fotos(m).map(f => f.falta));
  teste('a Astramentis só sai depois do peitoral que pede Força, ou no mesmo dia', !nomes(m.usarJa).includes('Amulet') && (ordem.indexOf('Body Armour') >= 0 && ordem.indexOf('Body Armour') < ordem.indexOf('Amulet') || nomes(m.guardar).includes('Amulet') && nomes(m.guardar).includes('Body Armour')), ordem);
  teste('tudo o que muda aparece na lista', ordem.includes('Amulet') && ordem.includes('Body Armour') && m.trocaSegura, [ordem, m.pendente]);
  // 2) entrar nela: o peitoral novo só liga com o amuleto, e o amuleto sozinho perde dano. As duas têm de estar na mão antes de largar a build atual
  const de = ler('b'), para = ler('a'); para.itens.find(x => x.slot === 'Body Armour').raw += '\n200% more Spell Damage\n+300 to maximum Life\n+45% to Lightning Resistance'; grava('c', para); grava('d', de);
  teste('segunda migração calculada', lua('migrar', 'Sorceress', 'Stormweaver', rel('d'), rel('c'), rel('n'))); const n = ler('n');
  teste('duas peças que só funcionam juntas ficam guardadas para o mesmo dia', n.compras === 2 && ['Amulet', 'Body Armour'].every(s => nomes(n.guardar).includes(s)) && !n.usarJa.length, [nomes(n.usarJa), nomes(n.guardar), nomes(n.depois), n.pendente]);
  teste('cada peça guardada diz por que é indispensável', n.guardar.length > 0 && n.guardar.every(g => g.porque.length) && n.guardar.some(g => /faltam \d+ de (Força|Destreza|Inteligência)/.test(g.porque.join())), n.guardar);
  teste('nada desligado na segunda', fotos(n).every(f => f.falta <= 0.01), fotos(n).map(f => f.falta));
  // 3) trocar uma build forte por uma fraca: recusa e mostra os números para o jogador decidir
  const forte = ler('b'); forte.itens.find(x => x.slot === 'Body Armour').raw += '\n200% more Spell Damage'; grava('e', forte);
  teste('terceira migração calculada', lua('migrar', 'Sorceress', 'Stormweaver', rel('e'), rel('b'), rel('f'))); const p = ler('f');
  teste('troca que piora é recusada e diz quanto muda', !p.trocaSegura && /dano muda -\d+% e defesa muda [+-]\d+%/.test(p.pendente.join()), p.pendente);
  console.log(`migrar: ${ok} ok, ${ruim} falhas`);
} finally { for (const f of fs.readdirSync(path.dirname(T))) if (f.startsWith('tmp-migrar-')) fs.rmSync(path.join(path.dirname(T), f)); }
process.exit(ruim ? 1 : 0);
