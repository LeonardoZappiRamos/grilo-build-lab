// Login OAuth Path of Exile 2 + vínculo único (1 build salva por personagem da conta) + progressão.
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const el = (tag, props, ...filhos) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : String(v));
    }
    for (const f of filhos.flat(Infinity)) if (f !== null && f !== undefined && f !== false) e.append(f instanceof Node ? f : document.createTextNode(String(f)));
    return e;
  };
  const fmt = n => Math.round(Number(n) || 0).toLocaleString('pt-BR');
  const CHAVE_CHAR = 'griloPoEChar';

  let oauthEstado = null;
  let personagens = [];
  let selecionado = '';
  try { selecionado = localStorage.getItem(CHAVE_CHAR) || ''; } catch { /* sem storage */ }
  let mostrarConfig = false;
  let painelVisivel = false;
  let carregando = false;
  let mensagem = null; // { tipo: 'ok'|'erro'|'info', texto: string }

  function lerRetornoOAuth() {
    const u = new URL(location.href);
    const st = u.searchParams.get('oauth');
    if (!st) return;
    if (st === 'ok') mensagem = { tipo: 'ok', texto: 'Conta do Path of Exile 2 conectada com sucesso.' };
    else if (st === 'erro') mensagem = { tipo: 'erro', texto: u.searchParams.get('msg') || 'Falha no login OAuth.' };
    u.searchParams.delete('oauth');
    u.searchParams.delete('msg');
    history.replaceState(null, '', u.pathname + (u.search ? u.search : '') + u.hash);
  }

  async function carregarEstado() {
    if (location.protocol === 'file:') return;
    try {
      const r = await fetch('/api/oauth/estado');
      oauthEstado = r.ok ? await r.json() : null;
      if (oauthEstado && oauthEstado.autenticado) await carregarPersonagens();
    } catch { oauthEstado = null; }
    desenhar();
  }

  async function carregarPersonagens() {
    try {
      const r = await fetch('/api/poe/personagens');
      const j = await r.json();
      if (!r.ok) {
        if (r.status === 401) { oauthEstado = { ...oauthEstado, autenticado: false, conta: null }; personagens = []; }
        mensagem = { tipo: 'erro', texto: j.erro || 'Não consegui listar seus personagens.' };
        return;
      }
      personagens = Array.isArray(j.personagens) ? j.personagens : [];
      if (personagens.length && !personagens.some(c => c.name === selecionado)) {
        const atual = personagens.find(c => c.current) || personagens[0];
        selecionado = atual.name;
        try { localStorage.setItem(CHAVE_CHAR, selecionado); } catch { /* ok */ }
      }
    } catch {
      mensagem = { tipo: 'erro', texto: 'Erro de rede ao buscar personagens do PoE 2.' };
    }
  }

  async function salvarConfig(e) {
    e.preventDefault();
    const f = e.target;
    carregando = true; desenhar();
    try {
      const r = await fetch('/api/oauth/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: f.clientId.value.trim(),
          clientSecret: f.clientSecret.value.trim(),
          redirectUri: f.redirectUri.value.trim(),
          userAgent: f.userAgent.value.trim(),
        }),
      });
      const j = await r.json();
      if (!r.ok) mensagem = { tipo: 'erro', texto: j.erro || 'Não consegui salvar a configuração.' };
      else { oauthEstado = j; mostrarConfig = false; mensagem = { tipo: 'ok', texto: 'Configuração OAuth salva.' }; }
    } catch { mensagem = { tipo: 'erro', texto: 'Erro ao salvar configuração OAuth.' }; }
    carregando = false; desenhar();
  }

  async function sincronizar() {
    if (!selecionado || carregando) return;
    carregando = true;
    mensagem = { tipo: 'info', texto: `Puxando "${selecionado}" da API do Path of Exile 2 e calculando no PoB…` };
    desenhar();
    try {
      const r = await fetch('/api/poe/sincronizar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome: selecionado }),
      });
      const j = await r.json();
      if (!r.ok) {
        mensagem = { tipo: 'erro', texto: j.erro || 'Não consegui sincronizar este personagem.' };
      } else {
        const idx = personagens.findIndex(c => c.name === selecionado);
        if (idx >= 0) personagens[idx] = { ...personagens[idx], vinculo: j.vinculo };
        mensagem = { tipo: 'ok', texto: `Build de "${selecionado}" sincronizada e vinculada.` };
        if (window.PQP_CONTA && j.personagem) window.PQP_CONTA.abrirPersonagem(j.personagem);
      }
    } catch {
      mensagem = { tipo: 'erro', texto: 'Erro ao sincronizar personagem.' };
    }
    carregando = false; desenhar();
  }

  async function vincularAtual() {
    if (!selecionado || !window.PQP_CONTA || carregando) return;
    const ch = personagens.find(c => c.name === selecionado);
    const b = window.PQP_CONTA.buildAtual();
    carregando = true; desenhar();
    try {
      const r = await fetch('/api/vinculos/vincular', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          personagemNome: selecionado,
          liga: ch ? ch.league : '',
          classeChar: ch ? (ch.ascendancy || ch.class) : '',
          ...b,
        }),
      });
      const j = await r.json();
      if (!r.ok) {
        mensagem = { tipo: 'erro', texto: j.erro || 'Não consegui vincular esta build.' };
      } else {
        const idx = personagens.findIndex(c => c.name === selecionado);
        if (idx >= 0) personagens[idx] = { ...personagens[idx], vinculo: j.vinculo };
        mensagem = { tipo: 'ok', texto: `Build vinculada a "${selecionado}" (a anterior foi substituída).` };
      }
    } catch { mensagem = { tipo: 'erro', texto: 'Erro ao vincular build.' }; }
    carregando = false; desenhar();
  }

  async function desvincular() {
    if (!selecionado || carregando) return;
    carregando = true; desenhar();
    try {
      const r = await fetch('/api/vinculos/desvincular', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personagemNome: selecionado }),
      });
      if (r.ok) {
        const idx = personagens.findIndex(c => c.name === selecionado);
        if (idx >= 0) personagens[idx] = { ...personagens[idx], vinculo: null };
        mensagem = { tipo: 'info', texto: `Vínculo removido de "${selecionado}" e build antiga apagada.` };
      }
    } catch { mensagem = { tipo: 'erro', texto: 'Erro ao desvincular.' }; }
    carregando = false; desenhar();
  }

  async function abrirVinculada(v) {
    if (!v || !window.PQP_CONTA) return;
    if (v.modo === 'personagem' && v.personagemId) {
      const r = await fetch('/api/personagem?id=' + encodeURIComponent(v.personagemId));
      if (r.ok) {
        window.PQP_CONTA.abrirPersonagem(await r.json());
        return;
      }
      mensagem = { tipo: 'erro', texto: 'Build salva não encontrada. Clique em "Sincronizar do jogo".' };
      desenhar();
      return;
    }
    window.PQP_CONTA.abrirGuia({ classe: v.classe, ascensao: v.ascensao, arma: v.arma, gema: v.gema, nivel: v.nivel });
  }

  async function sair() {
    await fetch('/api/oauth/sair', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    oauthEstado = { ...oauthEstado, autenticado: false, conta: null };
    personagens = [];
    mensagem = { tipo: 'info', texto: 'Sessão encerrada.' };
    desenhar();
  }

  function resumoProgressao(v) {
    const p = Array.isArray(v && v.progresso) ? v.progresso : [];
    if (p.length < 2) return null;
    const ini = p[0], fim = p[p.length - 1];
    const partes = [];
    if (fim.nivel !== ini.nivel) partes.push(`Nível ${ini.nivel} → ${fim.nivel}`);
    if (ini.dps > 0 && fim.dps > 0) {
      const pct = Math.round(((fim.dps - ini.dps) / ini.dps) * 100);
      partes.push(`Dano/s ${fmt(ini.dps)} → ${fmt(fim.dps)} (${pct >= 0 ? '+' : ''}${pct}%)`);
    }
    if (ini.ehp > 0 && fim.ehp > 0) {
      const pct = Math.round(((fim.ehp - ini.ehp) / ini.ehp) * 100);
      partes.push(`Vida efetiva ${fmt(ini.ehp)} → ${fmt(fim.ehp)} (${pct >= 0 ? '+' : ''}${pct}%)`);
    }
    return partes.length ? `Progressão: ${partes.join(' · ')}` : null;
  }

  function desenhar() {
    const box = $('conta-poe');
    const btnTopo = $('btn-conta-poe');
    if (btnTopo) {
      const pode = location.protocol !== 'file:' && !!oauthEstado;
      btnTopo.hidden = !pode;
      if (pode) {
        btnTopo.textContent = oauthEstado.autenticado ? `Conta: ${(oauthEstado.conta && oauthEstado.conta.name) || 'Conectada'}` : 'Conta PoE 2';
        btnTopo.setAttribute('aria-expanded', (oauthEstado.autenticado || painelVisivel) ? 'true' : 'false');
        btnTopo.onclick = () => { painelVisivel = !painelVisivel; desenhar(); };
      }
    }
    if (!box) return;
    if (location.protocol === 'file:' || !oauthEstado || (!oauthEstado.autenticado && !painelVisivel && !mostrarConfig)) { box.hidden = true; return; }
    box.hidden = false;

    const acoes = [];
    if (!oauthEstado.autenticado) {
      if (oauthEstado.configurado) {
        acoes.push(el('a', { class: 'btn principal', href: '/api/oauth/entrar' }, 'Entrar com Path of Exile 2'));
      }
      acoes.push(el('button', { type: 'button', onclick: () => { mostrarConfig = !mostrarConfig; desenhar(); } }, oauthEstado.configurado ? 'Configurar conexão' : 'Configurar conexão (OAuth)'));
      acoes.push(el('button', { type: 'button', class: 'miudo', onclick: () => { painelVisivel = false; mostrarConfig = false; desenhar(); } }, 'Fechar'));
    } else {
      acoes.push(el('button', { type: 'button', disabled: carregando, onclick: async () => { carregando = true; desenhar(); await carregarPersonagens(); carregando = false; desenhar(); } }, 'Atualizar lista'));
      acoes.push(el('button', { type: 'button', disabled: carregando, onclick: sair }, 'Sair'));
    }

    const filhos = [
      el('div', { class: 'conta-poe-topo' },
        el('div', {},
          el('span', { class: 'titulo' }, oauthEstado.autenticado ? `Conta PoE 2: ${(oauthEstado.conta && oauthEstado.conta.name) || 'Conectada'}` : 'Conta do Path of Exile 2'),
          ' ',
          el('small', {}, oauthEstado.autenticado ? `${personagens.length} ${personagens.length === 1 ? 'personagem' : 'personagens'} · 1 build vinculada por personagem` : 'Opcional: conecte sua conta para sincronizar personagens direto do jogo.')
        ),
        el('div', { class: 'conta-poe-acoes' }, acoes)
      )
    ];

    if (mensagem) {
      const cls = mensagem.tipo === 'erro' ? 'e-erro' : mensagem.tipo === 'ok' ? 'e-ok' : 'e-info';
      filhos.push(el('p', {}, el('span', { class: `etiqueta ${cls}` }, mensagem.tipo === 'erro' ? 'Aviso' : mensagem.tipo === 'ok' ? 'Pronto' : 'Info'), ' ', mensagem.texto));
    }

    if (!oauthEstado.autenticado && mostrarConfig) {
      filhos.push(el('details', { class: 'oauth-avancado', open: !oauthEstado.configurado },
        el('summary', {}, 'Configuração de desenvolvedor (OAuth / GGG)'),
        el('form', { class: 'conta-poe-cfg', onsubmit: salvarConfig },
          el('label', {}, 'Client ID (GGG Developer)', el('input', { name: 'clientId', required: true, value: oauthEstado.clientId || '', placeholder: 'seu-client-id' })),
          el('label', {}, 'Client Secret (opcional se usar PKCE)', el('input', { name: 'clientSecret', type: 'password', value: '', placeholder: oauthEstado.temSecret ? '(já configurado)' : 'deixe vazio para cliente público PKCE' })),
          el('label', {}, 'Redirect URI cadastrada na GGG', el('input', { name: 'redirectUri', value: oauthEstado.redirectUri || `${location.origin}/api/oauth/callback` })),
          el('label', {}, 'User-Agent (contato)', el('input', { name: 'userAgent', value: oauthEstado.userAgent || '' })),
          el('div', { class: 'conta-poe-acoes' },
            el('button', { type: 'submit', class: 'principal', disabled: carregando }, 'Salvar OAuth'),
            el('button', { type: 'button', onclick: () => { mostrarConfig = false; desenhar(); } }, 'Cancelar')
          )
        )
      ));
    }

    if (oauthEstado.autenticado && personagens.length) {
      const ch = personagens.find(c => c.name === selecionado) || personagens[0];
      const v = ch && ch.vinculo;
      filhos.push(el('div', { class: 'conta-poe-pers' },
        el('label', {}, 'Personagem da conta',
          el('select', {
            onchange: e => {
              selecionado = e.target.value;
              try { localStorage.setItem(CHAVE_CHAR, selecionado); } catch { /* ok */ }
              desenhar();
            }
          }, personagens.map(c => el('option', { value: c.name, selected: c.name === selecionado }, `${c.name} · Nível ${c.level} · ${c.ascendancy || c.class} (${c.league || 'Standard'})${c.vinculo ? ' ★' : ''}`)))
        ),
        el('div', { class: 'conta-poe-acoes' },
          el('button', { type: 'button', class: 'principal', disabled: carregando, onclick: sincronizar }, 'Sincronizar do jogo'),
          el('button', { type: 'button', disabled: carregando, onclick: vincularAtual }, v ? 'Trocar para build atual do PQP' : 'Vincular build atual do PQP')
        )
      ));

      if (v) {
        const prog = resumoProgressao(v);
        filhos.push(el('div', { class: 'conta-poe-vinculo' },
          el('div', {},
            el('div', {}, el('span', { class: 'etiqueta e-ok' }, 'Build vinculada'), ' ', el('b', {}, v.titulo || `${v.classe} ${v.ascensao}`), ` · Nível ${v.nivel}${v.dps ? ` · ${fmt(v.dps)} Dano/s` : ''}${v.ehp ? ` · ${fmt(v.ehp)} Vida efetiva` : ''}`),
            prog ? el('div', { class: 'conta-poe-prog' }, prog) : null
          ),
          el('div', { class: 'conta-poe-acoes' },
            el('button', { type: 'button', onclick: () => abrirVinculada(v) }, 'Abrir build'),
            el('button', { type: 'button', disabled: carregando, onclick: desvincular }, 'Desvincular')
          )
        ));
      } else {
        filhos.push(el('p', {}, el('small', {}, 'Nenhuma build vinculada a este personagem ainda. Clique em "Sincronizar do jogo" ou "Vincular build atual do PQP".')));
      }
    }

    box.replaceChildren(...filhos);
  }

  lerRetornoOAuth();
  carregarEstado();
})();
