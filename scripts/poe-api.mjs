// Integração com a API oficial de personagens do Path of Exile 2 (OAuth)
// e controle de vínculo único: 1 build salva por personagem da conta.
import { readFile, writeFile, rm, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const API_BASE = 'https://api.pathofexile.com';

const RARIDADE_FRAME = {
  0: 'NORMAL',
  1: 'MAGIC',
  2: 'RARE',
  3: 'UNIQUE',
  9: 'RELIC',
};

const SLOT_POB = {
  Weapon: 'Weapon 1',
  Offhand: 'Weapon 2',
  Weapon2: 'Weapon 1 Swap',
  Offhand2: 'Weapon 2 Swap',
  Helm: 'Helmet',
  BodyArmour: 'Body Armour',
  Gloves: 'Gloves',
  Boots: 'Boots',
  Amulet: 'Amulet',
  Ring: 'Ring 1',
  Ring2: 'Ring 2',
  Ring3: 'Ring 3',
  Belt: 'Belt',
  Flask: 'Flask 1',
  Flask2: 'Flask 2',
  Flask3: 'Flask 3',
  Flask4: 'Flask 4',
  Flask5: 'Flask 5',
};

const escXml = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function propriedadeItem(item, nome) {
  const p = (item.properties || []).find(x => x.name === nome);
  return p && Array.isArray(p.values) && p.values[0] ? String(p.values[0][0]) : null;
}

function itemParaTextoPoB(item) {
  const raridade = RARIDADE_FRAME[item.frameType] || (item.rarity ? String(item.rarity).toUpperCase() : 'RARE');
  const linhas = [`Rarity: ${raridade}`];
  if (item.name) linhas.push(item.name);
  linhas.push(item.typeLine || item.baseType || 'Unknown');
  if (item.ilvl) linhas.push(`Item Level: ${item.ilvl}`);
  const q = propriedadeItem(item, 'Quality');
  if (q) linhas.push(`Quality: ${q.replace(/[^0-9]/g, '') || 0}`);
  const impl = [
    ...(item.enchantMods || []).map(m => `{crafted}${m}`),
    ...(item.implicitMods || []),
  ];
  linhas.push(`Implicits: ${impl.length}`);
  for (const m of impl) linhas.push(m);
  for (const m of item.runeMods || []) linhas.push(`{rune}${m}`);
  for (const m of item.fracturedMods || []) linhas.push(`{fractured}${m}`);
  for (const m of item.explicitMods || []) linhas.push(m);
  for (const m of item.craftedMods || []) linhas.push(`{crafted}${m}`);
  if (item.corrupted) linhas.push('Corrupted');
  return linhas.join('\n');
}

function resolverClasseEAscensao(char, ascensoes) {
  const rawClass = String(char.class || '').trim();
  const rawAsc = String(char.ascendancy || '').trim();
  // Na API do PoE, `char.class` frequentemente já vem com o nome da ascensão (ex: "Infiltrator").
  const porAsc = ascensoes.find(([, a]) => a.toLowerCase() === (rawAsc || rawClass).toLowerCase());
  if (porAsc) return { classe: porAsc[0], ascensao: porAsc[1] };
  const porClasse = ascensoes.find(([c]) => c.toLowerCase() === rawClass.toLowerCase());
  if (porClasse) return { classe: porClasse[0], ascensao: 'None' };
  return { classe: rawClass || 'Ranger', ascensao: rawAsc || 'None' };
}

function extrairGemas(char) {
  const grupos = [];
  if (Array.isArray(char.skills) && char.skills.length) {
    for (const sk of char.skills) {
      const gems = [];
      const lista = Array.isArray(sk.gems) ? sk.gems : (sk.allGems || []);
      for (const g of lista) {
        const nome = g.typeLine || g.baseType || g.name;
        if (!nome) continue;
        const lvl = Number(String(propriedadeItem(g, 'Level') || g.level || '1').replace(/[^0-9]/g, '')) || 1;
        const qual = Number(String(propriedadeItem(g, 'Quality') || g.quality || '0').replace(/[^0-9]/g, '')) || 0;
        gems.push({ nome, nivel: lvl, qualidade: qual, ativa: g.enabled !== false });
      }
      if (gems.length) grupos.push({ slot: sk.slot || '', ativa: sk.enabled !== false, gems });
    }
  }
  if (!grupos.length) {
    for (const item of char.equipment || []) {
      const sock = item.socketedItems || [];
      if (!sock.length) continue;
      const porGrupo = new Map();
      sock.forEach((g, idx) => {
        const nome = g.typeLine || g.baseType || g.name;
        if (!nome) return;
        const sIdx = typeof g.socket === 'number' ? g.socket : idx;
        const grpId = item.sockets && item.sockets[sIdx] ? item.sockets[sIdx].group : 0;
        if (!porGrupo.has(grpId)) porGrupo.set(grpId, []);
        const lvl = Number(String(propriedadeItem(g, 'Level') || '1').replace(/[^0-9]/g, '')) || 1;
        const qual = Number(String(propriedadeItem(g, 'Quality') || '0').replace(/[^0-9]/g, '')) || 0;
        porGrupo.get(grpId).push({ nome, nivel: lvl, qualidade: qual, ativa: true });
      });
      for (const gems of porGrupo.values()) {
        if (gems.length) grupos.push({ slot: SLOT_POB[item.inventoryId] || '', ativa: true, gems });
      }
    }
  }
  return grupos;
}

export function converterParaPoBXml(char, ascensoes) {
  const { classe, ascensao } = resolverClasseEAscensao(char, ascensoes);
  const nivel = Math.max(1, Math.min(100, Number(char.level) || 1));
  const passives = char.passives || {};
  const nos = [
    ...(Array.isArray(passives.hashes) ? passives.hashes : []),
    ...(Array.isArray(passives.hashes_ex) ? passives.hashes_ex : []),
  ].filter(n => Number.isInteger(n) || /^\d+$/.test(String(n)));

  const grupos = extrairGemas(char);
  const equip = Array.isArray(char.equipment) ? char.equipment : [];

  const itensXml = [];
  const slotsXml = [];
  let itemId = 1;
  for (const item of equip) {
    const slotNome = SLOT_POB[item.inventoryId];
    if (!slotNome) continue;
    const id = itemId++;
    itensXml.push(`    <Item id="${id}">\n${escXml(itemParaTextoPoB(item))}\n    </Item>`);
    slotsXml.push(`      <Slot name="${escXml(slotNome)}" itemId="${id}"/>`);
  }

  const skillsXml = grupos.map(g => {
    const gemsXml = g.gems.map(gm =>
      `      <Gem nameSpec="${escXml(gm.nome)}" level="${gm.nivel}" quality="${gm.qualidade}" enabled="${gm.ativa ? 'true' : 'false'}"/>`
    ).join('\n');
    return `    <Skill enabled="${g.ativa ? 'true' : 'false'}"${g.slot ? ` slot="${escXml(g.slot)}"` : ''}>\n${gemsXml}\n    </Skill>`;
  }).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<PathOfBuilding2>
  <Build level="${nivel}" className="${escXml(classe)}" ascendClassName="${escXml(ascensao)}" mainSocketGroup="1" viewMode="TREE"/>
  <Tree activeSpec="1">
    <Spec treeVersion="0_1" nodes="${nos.join(',')}"/>
  </Tree>
  <Skills activeSkillSet="1">
    <SkillSet id="1">
${skillsXml}
    </SkillSet>
  </Skills>
  <Items activeItemSet="1" useSecondWeaponSet="false">
${itensXml.join('\n')}
    <ItemSet id="1" useSecondWeaponSet="false">
${slotsXml.join('\n')}
    </ItemSet>
  </Items>
</PathOfBuilding2>`;
}

export async function listarPersonagensPoE2(token, userAgent) {
  const r = await fetch(`${API_BASE}/character/poe2`, {
    signal: AbortSignal.timeout(20000),
    headers: {
      'Authorization': `Bearer ${token}`,
      'Accept': 'application/json',
      'User-Agent': userAgent,
    },
  });
  if (!r.ok) {
    const err = await r.text().catch(() => '');
    throw Object.assign(new Error(`API do PoE 2 respondeu ${r.status}: ${err.slice(0, 120)}`), { status: r.status });
  }
  const j = await r.json();
  const lista = Array.isArray(j.characters) ? j.characters : (Array.isArray(j) ? j : []);
  return lista.map(c => ({
    id: c.id || c.name,
    name: c.name,
    class: c.class || '',
    ascendancy: c.ascendancy || '',
    level: Number(c.level) || 1,
    league: c.league || '',
    experience: Number(c.experience) || 0,
    current: Boolean(c.current),
  }));
}

export async function buscarPersonagemPoE2(nome, token, userAgent) {
  const r = await fetch(`${API_BASE}/character/poe2/${encodeURIComponent(nome)}`, {
    signal: AbortSignal.timeout(20000),
    headers: {
      'Authorization': `Bearer ${token}`,
      'Accept': 'application/json',
      'User-Agent': userAgent,
    },
  });
  if (!r.ok) {
    const err = await r.text().catch(() => '');
    throw Object.assign(new Error(`API do PoE 2 respondeu ${r.status}: ${err.slice(0, 120)}`), { status: r.status });
  }
  const j = await r.json();
  return j.character || j;
}

// ---------- Vínculo único: 1 build por personagem da conta ----------
export function criarVinculos({ PERS }) {
  const ARQ = join(PERS, 'vinculos.json');

  async function lerTudo() {
    try { return JSON.parse(await readFile(ARQ, 'utf8')) || {}; } catch { return {}; }
  }
  async function gravarTudo(dados) {
    await writeFile(ARQ, JSON.stringify(dados, null, 2));
  }

  const chaveConta = conta => (conta && (conta.uuid || conta.name)) ? String(conta.uuid || conta.name) : 'local';

  async function apagarArquivosSeOrfaos(dados, buildId) {
    if (!buildId || !/^[0-9a-f]{16}$/.test(buildId)) return;
    for (const c of Object.values(dados)) {
      for (const v of Object.values(c || {})) {
        if (v && v.personagemId === buildId) return; // ainda vinculada a algum personagem
      }
    }
    const arqs = await readdir(PERS).catch(() => []);
    await Promise.all(
      arqs.filter(f => f === `${buildId}.xml` || f === `${buildId}.json` || f.startsWith(`${buildId}-`))
        .map(f => rm(join(PERS, f), { force: true }))
    );
  }

  async function listar(conta) {
    const tudo = await lerTudo();
    return tudo[chaveConta(conta)] || {};
  }

  async function vincular(conta, entrada) {
    const tudo = await lerTudo();
    const ck = chaveConta(conta);
    if (!tudo[ck]) tudo[ck] = {};
    const antigo = tudo[ck][entrada.personagemNome];
    const antigoId = antigo && antigo.personagemId;

    const progressoAnterior = Array.isArray(antigo && antigo.progresso) ? antigo.progresso : [];
    const novoPonto = {
      em: new Date().toISOString(),
      nivel: Number(entrada.nivel) || 1,
      dps: Number(entrada.dps) || 0,
      ehp: Number(entrada.ehp) || 0,
    };
    const ultimo = progressoAnterior[progressoAnterior.length - 1];
    const mudouProgresso = !ultimo || ultimo.nivel !== novoPonto.nivel || Math.round(ultimo.dps) !== Math.round(novoPonto.dps) || Math.round(ultimo.ehp) !== Math.round(novoPonto.ehp);
    const progresso = mudouProgresso ? [...progressoAnterior, novoPonto].slice(-30) : progressoAnterior;

    tudo[ck][entrada.personagemNome] = {
      personagemNome: entrada.personagemNome,
      liga: entrada.liga || '',
      classeChar: entrada.classeChar || '',
      modo: entrada.modo === 'personagem' ? 'personagem' : 'guia',
      classe: entrada.classe || '',
      ascensao: entrada.ascensao || '',
      arma: entrada.arma || '',
      gema: entrada.gema || '*',
      personagemId: entrada.personagemId || null,
      nivel: novoPonto.nivel,
      dps: novoPonto.dps,
      ehp: novoPonto.ehp,
      titulo: entrada.titulo || '',
      atualizadoEm: new Date().toISOString(),
      progresso,
    };

    await gravarTudo(tudo);
    if (antigoId && antigoId !== entrada.personagemId) {
      await apagarArquivosSeOrfaos(tudo, antigoId);
    }
    return tudo[ck][entrada.personagemNome];
  }

  async function desvincular(conta, personagemNome) {
    const tudo = await lerTudo();
    const ck = chaveConta(conta);
    const antigo = tudo[ck] && tudo[ck][personagemNome];
    if (!antigo) return false;
    const antigoId = antigo.personagemId;
    delete tudo[ck][personagemNome];
    await gravarTudo(tudo);
    await apagarArquivosSeOrfaos(tudo, antigoId);
    return true;
  }

  return { listar, vincular, desvincular };
}
