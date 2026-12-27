// Affinities: linhas que dão bônus conforme quantas peças equipadas têm um atributo com aquela etiqueta. O Path of Building instalado não as calcula.
// Fonte: PoE2DB (CC BY-NC-SA 3.0). Uso: node scripts/gerar-afinidades.mjs [arquivo.html já baixado]
import { readFileSync, writeFileSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), url = 'https://poe2db.tw/us/Pale_Sovereigns_Demand';
const h = process.argv[2] ? readFileSync(process.argv[2], 'utf8') : await (await fetch(url, { headers: { 'User-Agent': 'GriloBuildLab/1.0' } })).text();
const limpo = s => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#0?39;|&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/[–−]/g, '-').replace(/\s+/g, ' ').trim(), lista = {};
for (const p of h.split('<div class="flex-grow-1 ms-2">').slice(1)) { const m = /^((?:Lesser|Moderate|Greater) [A-Z][a-z]+ Affinity)<div><span class="text-secondary">Tag:<\/span>([\s\S]*?)<\/div>/.exec(p); if (!m) continue;
  const v = [...p.matchAll(/<div><span class="text-secondary">(\d):<\/span>([\s\S]*?)<\/div>/g)].map(x => { const l = limpo(x[2].replace(/<br\s*\/?>/g, ' ')); return [+x[1], l]; }), fim = { Lesser: 3, Moderate: 5, Greater: 7 }[m[1].split(' ')[0]];
  if (v.length !== fim || v.some((x, i) => x[0] !== i + 1 || !x[1])) throw new Error('não entendi ' + m[1]); lista[m[1]] = { etiqueta: limpo(m[2]).toLowerCase().replace(' ', '_'), efeitos: v.map(x => x[1]) }; }
if (Object.keys(lista).length < 97) throw new Error('vieram só ' + Object.keys(lista).length);
writeFileSync(join(R, 'dados/afinidades.json'), JSON.stringify({ fonte: url, licenca: 'CC BY-NC-SA 3.0', conferidoEm: new Date().toISOString().slice(0, 10), lista }, null, 1) + '\n'); console.log(Object.keys(lista).length, 'affinities');
