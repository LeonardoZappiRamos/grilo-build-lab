// Simula uma luta contra um chefe, golpe a golpe: mana, frasco, energia do gatilho, reembolso, recarga e tempo parado.
// Independente do Path of Building: recebe só os números da ficha (velocidade, custo, dano por uso...) e refaz a conta do tempo. Serve em Node e no app.
(function (raiz) {
  'use strict';
  const TEMPOS = [3, 10, 30, 60], TIQUE = 0.033; // o jogo anda em passos de 33 ms; recarga só termina num passo
  function sorteio(s) { let a = (s || 1) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // f: { velocidade, custo, danoPorUso, continuo, preparo, mana, manaPorSegundo, manaPorUso, frasco: { mana, dura, usos },
  //      gatilho: { fontes: [{ porUso, energia }], custo, maximo, reembolso, meioCusto, guardaSobra, recarga, dano } , rola: { parte, energiaPorSegundo } }
  function umaLuta(f, dura, rnd) {
    const g = f.gatilho, passo = 1 / Math.max(0.01, f.velocidade || 1), teto = f.mana || 0, fr = f.frasco || {};
    let t = f.preparo || 0, ult = 0, mana = teto, usosFr = fr.usos || 0, frFim = -1, energia = 0, livre = 0, dano = 0, disparado = 0, disparos = 0, usos = 0, parado = 0, perdida = 0, ganha = 0, semMana = 0, acabou = null;
    const anda = ate => { const dt = ate - ult; if (dt <= 0) return; const comFr = Math.max(0, Math.min(ate, frFim) - ult); mana = Math.min(teto, mana + dt * (f.manaPorSegundo || 0) + comFr * (fr.mana || 0) / (fr.dura || 1)); ult = ate; };
    const bebe = () => { if (usosFr > 0 && ult >= frFim && teto - mana >= (fr.mana || 0) * 0.8) { usosFr--; frFim = ult + fr.dura; } };
    const solta = () => { // dispara enquanto houver energia e a recarga deixar
      while (g && energia >= g.maximo - 1e-9 && t >= livre - 1e-9) {
        if ((g.custoMana || 0) > mana + 1e-9) { semMana++; break; } // hipótese cautelosa: a magia disparada também paga mana
        mana -= g.custoMana || 0;
        const custo = (g.meioCusto && rnd() < g.meioCusto ? 0.5 : 1) * g.custo, volta = g.reembolso && rnd() < g.reembolso ? custo / 2 : 0;
        if (!g.guardaSobra) { perdida += energia - g.maximo; energia = g.maximo; }
        energia -= custo - volta; disparos++; disparado += g.dano || 0; livre = g.recarga ? Math.ceil((t + g.recarga) / TIQUE - 1e-9) * TIQUE : t;
        if (!g.recarga && !g.guardaSobra) break;
      }
    };
    while (t < dura - 1e-9) {
      anda(t); bebe();
      if ((f.custo || 0) > mana + 1e-9) { if (acabou === null) acabou = t; const taxa = (f.manaPorSegundo || 0) + (ult < frFim ? fr.mana / fr.dura : 0); if (taxa <= 0 && usosFr <= 0) { parado += dura - t; break; } const e = Math.min(passo, Math.max(0.05, taxa > 0 ? ((f.custo - mana) / taxa) : 0.05)); t += e; parado += e; anda(Math.min(t, dura)); solta(); continue; }
      mana = Math.min(teto, mana - (f.custo || 0) + (f.manaPorUso || 0)); usos++; dano += f.danoPorUso || 0;
      if (g) for (const s of g.fontes) { let n = Math.floor(s.porUso); if (rnd() < s.porUso - n) n++; for (; n > 0; n--) { const cabe = g.guardaSobra ? g.capacidade || Infinity : g.maximo; ganha += s.energia; energia += s.energia; if (g.guardaSobra && energia > cabe) { perdida += energia - cabe; energia = cabe; } solta(); } }
      t += passo;
    }
    const cont = (f.continuo || 0) * Math.max(0, dura - (f.preparo || 0)) * (dura > 0 ? 1 - parado / dura : 0);
    return { total: dano + disparado + cont, golpes: dano, disparado, disparos, usos, parado, perdida, ganha, acabou };
  }
  function simular(f, op = {}) {
    const n = op.vezes || 200, saida = {};
    for (const T of op.tempos || TEMPOS) {
      const rnd = sorteio(op.semente || 20261227), s = { total: 0, disparos: 0, parado: 0, usos: 0, disparado: 0, perdida: 0, ganha: 0 }; let ac = 0, q = 0;
      for (let i = 0; i < n; i++) { const r = umaLuta(f, T, rnd); for (const k in s) s[k] += r[k]; if (r.acabou !== null) { ac += r.acabou; q++; } }
      saida[T] = { acumulado: s.total / n, dps: s.total / n / T, disparosPorSegundo: s.disparos / n / T, danoDisparado: s.disparado / n, tempoAtacando: 1 - s.parado / n / T, energiaGanhaPorSegundo: s.ganha / n / T, energiaPerdida: s.ganha ? s.perdida / s.ganha : 0, manaAcabaEm: q > n / 2 ? ac / q : null };
    }
    return saida;
  }
  // As fórmulas fechadas, para conferir uma contra a outra.
  const formulas = {
    sustento: (f, T) => { const c = (f.custo || 0) * f.velocidade; if (!(c > 0)) return 1; const fr = f.frasco || {}; return Math.min(1, ((f.mana || 0) + ((f.manaPorSegundo || 0) + (f.manaPorUso || 0) * f.velocidade) * T + (fr.mana || 0) * Math.min(fr.usos || 0, T / (fr.dura || 1))) / (c * T)); },
    // um tipo de evento: custo médio em eventos inteiros. É a conta do Path of Building.
    gatilho: (g, porSegundo, energia) => { const r = g.reembolso || 0, ev = x => g.guardaSobra ? x / energia : Math.ceil(x / energia - 1e-9); return Math.min(g.recarga ? 1 / (Math.ceil(g.recarga / TIQUE - 1e-9) * TIQUE) : Infinity, porSegundo / ((1 - r) * ev(g.custo) + r * ev(g.custo / 2))); },
  };
  const M = { simular, umaLuta, formulas, sorteio, TEMPOS };
  if (typeof module !== 'undefined' && module.exports) module.exports = M; else raiz.PQPLuta = M;
})(typeof window !== 'undefined' ? window : this);
