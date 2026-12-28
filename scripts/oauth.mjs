// Login OAuth 2.1 + PKCE com o Path of Exile (PoE 2).
// Tokens e segredos ficam apenas no servidor, dentro de otimizador/pers/.
import { readFile, writeFile, rm } from 'node:fs/promises';
import { createHash, randomBytes } from 'node:crypto';
import { join } from 'node:path';

const AUTH_URL = 'https://www.pathofexile.com/oauth/authorize';
const TOKEN_URL = 'https://www.pathofexile.com/oauth/token';
const PROFILE_URL = 'https://api.pathofexile.com/profile';
const ESCOPO = 'account:profile account:characters';
const TTL_PENDENTE_MS = 10 * 60 * 1000;

function base64url(buf) {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function lerJsonSeguro(arq) {
  try { return JSON.parse(await readFile(arq, 'utf8')); } catch { return null; }
}

export function criarOAuth({ PERS, portaPadrao = 5173 }) {
  const ARQ_CONFIG = join(PERS, 'oauth-config.json');
  const ARQ_SESSAO = join(PERS, 'oauth-sessao.json');
  const pendentes = new Map(); // state -> { verifier, redirectUri, criadoEm }

  function limparPendentes() {
    const agora = Date.now();
    for (const [k, v] of pendentes) if (agora - v.criadoEm > TTL_PENDENTE_MS) pendentes.delete(k);
  }

  async function lerConfig(hostReq) {
    const salvo = (await lerJsonSeguro(ARQ_CONFIG)) || {};
    const clientId = (process.env.POE_CLIENT_ID || salvo.clientId || '').trim();
    const clientSecret = (process.env.POE_CLIENT_SECRET || salvo.clientSecret || '').trim();
    const redirectPadrao = hostReq ? `http://${hostReq}/api/oauth/callback` : `http://127.0.0.1:${portaPadrao}/api/oauth/callback`;
    const redirectUri = (process.env.POE_REDIRECT_URI || salvo.redirectUri || redirectPadrao).trim();
    const userAgent = (process.env.POE_USER_AGENT || salvo.userAgent || `OAuth ${clientId || 'pqp-build-lab'}/0.3.4 (contact: local)`).trim();
    return {
      clientId,
      clientSecret,
      redirectUri,
      userAgent,
      viaEnv: Boolean(process.env.POE_CLIENT_ID),
    };
  }

  async function salvarConfig({ clientId, clientSecret, redirectUri, userAgent }) {
    const atual = (await lerJsonSeguro(ARQ_CONFIG)) || {};
    const cid = typeof clientId === 'string' ? clientId.trim().slice(0, 120) : '';
    if (!cid || !/^[\w.-]{2,120}$/.test(cid)) throw new Error('Client ID inválido.');
    const novo = {
      clientId: cid,
      clientSecret: typeof clientSecret === 'string' && clientSecret.trim() ? clientSecret.trim().slice(0, 200) : (clientSecret === '' ? '' : (atual.clientSecret || '')),
      redirectUri: typeof redirectUri === 'string' && /^https?:\/\/[^\s]{5,200}$/.test(redirectUri.trim()) ? redirectUri.trim() : '',
      userAgent: typeof userAgent === 'string' && userAgent.trim() ? userAgent.trim().slice(0, 160) : '',
    };
    await writeFile(ARQ_CONFIG, JSON.stringify(novo, null, 2));
    return novo;
  }

  async function lerSessao() {
    return lerJsonSeguro(ARQ_SESSAO);
  }

  async function sair() {
    await rm(ARQ_SESSAO, { force: true });
  }

  async function estado(hostReq) {
    const cfg = await lerConfig(hostReq);
    const ses = await lerSessao();
    const autenticado = Boolean(ses && ses.access_token);
    return {
      configurado: Boolean(cfg.clientId),
      viaEnv: cfg.viaEnv,
      clientId: cfg.clientId,
      temSecret: Boolean(cfg.clientSecret),
      redirectUri: cfg.redirectUri,
      userAgent: cfg.userAgent,
      autenticado,
      conta: autenticado ? ses.conta || null : null,
      expiraEm: autenticado ? ses.expires_at || null : null,
    };
  }

  async function iniciar(hostReq) {
    limparPendentes();
    const cfg = await lerConfig(hostReq);
    if (!cfg.clientId) throw new Error('Configure o Client ID da aplicação OAuth do Path of Exile primeiro.');
    const state = base64url(randomBytes(24));
    const verifier = base64url(randomBytes(32));
    const challenge = base64url(createHash('sha256').update(verifier).digest());
    pendentes.set(state, { verifier, redirectUri: cfg.redirectUri, criadoEm: Date.now() });
    const params = new URLSearchParams({
      client_id: cfg.clientId,
      response_type: 'code',
      scope: ESCOPO,
      state,
      redirect_uri: cfg.redirectUri,
      code_challenge: challenge,
      code_challenge_method: 'S256',
    });
    return `${AUTH_URL}?${params.toString()}`;
  }

  async function trocarToken(body, userAgent) {
    const r = await fetch(TOKEN_URL, {
      method: 'POST',
      signal: AbortSignal.timeout(20000),
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json',
        'User-Agent': userAgent,
      },
      body: new URLSearchParams(body).toString(),
    });
    const texto = await r.text();
    let dados;
    try { dados = JSON.parse(texto); } catch { dados = { error_description: texto.slice(0, 200) }; }
    if (!r.ok || !dados.access_token) {
      throw new Error(dados.error_description || dados.error || `Erro HTTP ${r.status} no token OAuth.`);
    }
    return dados;
  }

  async function buscarPerfil(accessToken, userAgent) {
    const r = await fetch(PROFILE_URL, {
      signal: AbortSignal.timeout(15000),
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Accept': 'application/json',
        'User-Agent': userAgent,
      },
    });
    if (!r.ok) return null;
    try {
      const p = await r.json();
      return { name: p.name || '', uuid: p.uuid || '', realm: p.realm || 'poe2' };
    } catch {
      return null;
    }
  }

  async function concluirCallback(query, hostReq) {
    limparPendentes();
    if (query.error) throw new Error(query.error_description || query.error);
    const code = typeof query.code === 'string' ? query.code : '';
    const state = typeof query.state === 'string' ? query.state : '';
    const pend = pendentes.get(state);
    if (!code || !pend) throw new Error('Sessão OAuth inválida ou expirada. Tente entrar novamente.');
    pendentes.delete(state);

    const cfg = await lerConfig(hostReq);
    if (!cfg.clientId) throw new Error('Client ID não configurado.');
    const body = {
      client_id: cfg.clientId,
      grant_type: 'authorization_code',
      code,
      redirect_uri: pend.redirectUri,
      code_verifier: pend.verifier,
    };
    if (cfg.clientSecret) body.client_secret = cfg.clientSecret;

    const tok = await trocarToken(body, cfg.userAgent);
    const conta = await buscarPerfil(tok.access_token, cfg.userAgent);
    const sessao = {
      access_token: tok.access_token,
      refresh_token: tok.refresh_token || null,
      token_type: tok.token_type || 'Bearer',
      scope: tok.scope || ESCOPO,
      expires_at: Date.now() + (Number(tok.expires_in) || 36000) * 1000,
      conta,
    };
    await writeFile(ARQ_SESSAO, JSON.stringify(sessao, null, 2));
    return sessao;
  }

  async function tokenValido(hostReq) {
    const ses = await lerSessao();
    if (!ses || !ses.access_token) throw new Error('Você não está conectado à sua conta do Path of Exile 2.');
    const cfg = await lerConfig(hostReq);
    if (!ses.expires_at || Date.now() < ses.expires_at - 60000) {
      return { token: ses.access_token, conta: ses.conta, userAgent: cfg.userAgent };
    }
    if (!ses.refresh_token) {
      await sair();
      throw new Error('Sua sessão OAuth expirou. Entre novamente.');
    }
    try {
      const body = {
        client_id: cfg.clientId,
        grant_type: 'refresh_token',
        refresh_token: ses.refresh_token,
      };
      if (cfg.clientSecret) body.client_secret = cfg.clientSecret;
      const tok = await trocarToken(body, cfg.userAgent);
      const nova = {
        ...ses,
        access_token: tok.access_token,
        refresh_token: tok.refresh_token || ses.refresh_token,
        expires_at: Date.now() + (Number(tok.expires_in) || 36000) * 1000,
      };
      await writeFile(ARQ_SESSAO, JSON.stringify(nova, null, 2));
      return { token: nova.access_token, conta: nova.conta, userAgent: cfg.userAgent };
    } catch {
      await sair();
      throw new Error('Não consegui renovar a sessão OAuth. Entre novamente.');
    }
  }

  return { estado, salvarConfig, iniciar, concluirCallback, tokenValido, sair };
}
