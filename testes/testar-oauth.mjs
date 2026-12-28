// Testes unitários para OAuth PoE 2, conversão de personagem e vínculo único (1 build por personagem).
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { criarOAuth } from '../scripts/oauth.mjs';
import { converterParaPoBXml, criarVinculos } from '../scripts/poe-api.mjs';

const require = createRequire(import.meta.url);
const L = require('../otimizador/lista.js');

const pasta = await mkdtemp(join(tmpdir(), 'pqp-oauth-test-'));
try {
  // 1. OAuth config + URL PKCE
  const oauth = criarOAuth({ PERS: pasta, portaPadrao: 5173 });
  await oauth.salvarConfig({ clientId: 'meu-app-poe2', clientSecret: 'segredo-123', redirectUri: 'http://127.0.0.1:5173/api/oauth/callback', userAgent: 'OAuth meu-app/1.0' });
  const st = await oauth.estado('127.0.0.1:5173');
  assert.equal(st.configurado, true);
  assert.equal(st.temSecret, true);
  assert.equal(st.clientSecret, undefined, 'Segredo nunca deve ir para o estado público');

  const urlStr = await oauth.iniciar('127.0.0.1:5173');
  const url = new URL(urlStr);
  assert.equal(url.origin + url.pathname, 'https://www.pathofexile.com/oauth/authorize');
  assert.equal(url.searchParams.get('client_id'), 'meu-app-poe2');
  assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
  assert.ok(url.searchParams.get('scope').includes('account:characters'));

  // 2. Conversão de personagem PoE2 JSON -> XML do PoB2
  const xml = converterParaPoBXml({
    name: 'GriloTeste',
    class: 'Infiltrator',
    level: 78,
    passives: { hashes: [101, 202, 303], hashes_ex: [404] },
    equipment: [
      {
        inventoryId: 'Weapon',
        frameType: 2,
        name: 'Storm Edge',
        typeLine: 'Gemini Bow',
        ilvl: 80,
        implicitMods: ['+10% to Critical Hit Chance'],
        explicitMods: ['Adds 15 to 30 Lightning Damage'],
        corrupted: true,
      },
    ],
    skills: [
      { slot: 'Weapon 1', enabled: true, gems: [{ typeLine: 'Lightning Arrow', level: 18, quality: 20, enabled: true }] },
    ],
  }, L.ASCENSOES);
  assert.ok(xml.includes('<PathOfBuilding2>'));
  assert.ok(xml.includes('className="Shadow"'));
  assert.ok(xml.includes('ascendClassName="Infiltrator"'));
  assert.ok(xml.includes('nodes="101,202,303,404"'));
  assert.ok(xml.includes('Lightning Arrow'));
  assert.ok(xml.includes('Gemini Bow'));
  assert.ok(xml.includes('Corrupted'));

  // 3. Vínculo único: 1 build por personagem + limpeza ao trocar ou desvincular
  const vinculos = criarVinculos({ PERS: pasta });
  const idA = 'aaaa1111bbbb2222', idB = 'cccc3333dddd4444';
  await writeFile(join(pasta, `${idA}.xml`), '<PathOfBuilding2/>');
  await writeFile(join(pasta, `${idA}.json`), '{}');
  await writeFile(join(pasta, `${idB}.xml`), '<PathOfBuilding2/>');
  await writeFile(join(pasta, `${idB}.json`), '{}');

  const conta = { uuid: 'acc-1', name: 'Jogador#1234' };
  const v1 = await vinculos.vincular(conta, {
    personagemNome: 'GriloTeste',
    modo: 'personagem',
    classe: 'Shadow',
    ascensao: 'Infiltrator',
    personagemId: idA,
    nivel: 75,
    dps: 12000,
    ehp: 18000,
  });
  assert.equal(v1.progresso.length, 1);

  // Troca de build no mesmo personagem: idA deve ser apagado!
  const v2 = await vinculos.vincular(conta, {
    personagemNome: 'GriloTeste',
    modo: 'personagem',
    classe: 'Shadow',
    ascensao: 'Infiltrator',
    personagemId: idB,
    nivel: 78,
    dps: 19500,
    ehp: 21000,
  });
  assert.equal(v2.progresso.length, 2);
  let arqs = await readdir(pasta);
  assert.ok(!arqs.includes(`${idA}.xml`), 'Build antiga desvinculada deve ser removida');
  assert.ok(!arqs.includes(`${idA}.json`), 'JSON da build antiga desvinculada deve ser removido');
  assert.ok(arqs.includes(`${idB}.xml`), 'Build vinculada atual deve permanecer');

  // Desvincular apaga idB também
  await vinculos.desvincular(conta, 'GriloTeste');
  arqs = await readdir(pasta);
  assert.ok(!arqs.includes(`${idB}.xml`), 'Build desvinculada deve ser removida');
  assert.ok(!arqs.includes(`${idB}.json`), 'JSON da build desvinculada deve ser removido');

  console.log('testar-oauth.mjs: todos os testes passaram.');
} finally {
  await rm(pasta, { recursive: true, force: true });
}
