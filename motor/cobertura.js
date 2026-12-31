// O que a conta sabe e o que ela não sabe do dano deste personagem. Os fatos vêm do grilo-mudar.lua (cobertura); aqui saem o aviso e a trava.
// Quando quem mata é outro ator que o cálculo não tem (ex.: o companheiro que usa as gemas encaixadas nele), o app não compara dano nem recomenda compra por dano.
(function (raiz, fazer) { if (typeof module === 'object' && module.exports) module.exports = fazer(); else raiz.Cobertura = fazer(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const lista = v => Array.isArray(v) ? v : [], juntar = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1];
  const ATOR = { jogador: 'você', companheiro: 'companheiro', lacaio: 'lacaio', totem: 'totem', armadilha: 'armadilha', miragem: 'cópia sua' };
  const ESTADO = { calculado: 'calculado', zero: 'não causa dano', desconhecido: 'não sabemos calcular', falhou: 'a conta falhou', inativo: 'desligada no jogo' };
  const unicos = l => [...new Set(l.filter(Boolean))];
  function ler(p) {
    const c = p && p.cobertura; if (!c) return { bloqueia: false, completa: true, faltam: [], material: [], leves: [] };
    const faltam = lista(c.faltam), material = faltam.filter(x => x.material), leves = faltam.filter(x => !x.material);
    return { bloqueia: c.bloqueia === true, completa: c.completa !== false, faltam, material, leves, donos: unicos(material.map(x => x.dono || x.gema)), companheiro: c.companheiro || null };
  }
  // Uma linha por habilidade: quem usa, quanto rende e se o número existe. Não há total, porque elas não acontecem todas ao mesmo tempo.
  function fontes(p) {
    return lista(p && p.habilidades).filter(x => x.estado).map(x => ({ gema: x.gema, dono: x.gatilho || null, ator: ATOR[x.ator] || x.ator, dps: x.estado === 'calculado' ? x.dps : null, estado: ESTADO[x.estado] || x.estado, principal: x.principal === true }));
  }
  function aviso(p) {
    const c = ler(p); if (c.completa) return null;
    if (c.bloqueia) {
      const usa = unicos(c.material.filter(x => x.dono).map(x => x.gema));
      return { tipo: 'erro', titulo: 'Leitura incompleta: falta o dano de ' + juntar(c.donos), texto: `${usa.length ? `Quem usa ${juntar(usa)} é ${juntar(c.donos)}, e não o seu personagem. ` : ''}O cálculo não tem esse aliado, então o dano mostrado aqui é só uma parte e pode ser a menor. Por isso o app não compara dano nem recomenda compras de dano para esta build.` };
    }
    return { tipo: 'aviso', titulo: 'Parte do dano ficou fora', texto: `O cálculo não sabe quanto rende ${juntar(unicos(c.leves.map(x => x.gema)))}. O número principal não inclui essa parte.` };
  }
  // O que veio no arquivo e o cálculo não leu, ou leu por aproximação. grave = a conta está sem uma peça inteira. slot traduz o nome da posição para a tela.
  function leitura(p, slot = s => s) {
    const pb = p && p.pecasBase || {}, r = [], onde = x => x.slot && x.slot !== 'joia' ? slot(x.slot) : 'joia';
    for (const x of lista(pb.perdidas)) r.push({ grave: true, texto: `${x.nome} (${onde(x)}) ficou fora da conta: o cálculo não conhece ${x.base}. O dano e a defesa daqui estão sem essa peça.` });
    for (const x of lista(pb.trocadas)) r.push({ grave: false, texto: `${x.nome} (${onde(x)}) é de uma base nova, ${x.base}. Todas as linhas dela contam; só o nível e a defesa da base foram lidos pela ${x.lida}.` });
    const m = lista(p && p.missoes && p.missoes.semLeitura).length; if (m) r.push({ grave: false, texto: `${m === 1 ? 'Uma recompensa de missão não foi reconhecida' : m + ' recompensas de missão não foram reconhecidas'} e não ${m === 1 ? 'entra' : 'entram'} na conta.` });
    for (const a of lista(p && p.afinidades)) { const fora = lista(a.linhas).filter(l => !l.conta).map(l => l.texto); if (fora.length) r.push({ grave: false, texto: `${a.nome}: você tem ${a.pecas} ${a.pecas === 1 ? 'peça que conta' : 'peças que contam'} para ela. Fica fora da conta: ${fora.join('; ')}.` }); }
    return r;
  }
  // Por que o app escolheu esta habilidade como a que mata. Se outra mostra mais dano, a frase tem de dizer por que ela não foi a escolhida.
  function motivo(p) {
    const l = lista(p && p.habilidades).filter(x => x.estado === 'calculado' && !x.desligada), hp = l.find(x => x.principal); if (p && p.escolhida) return 'Escolhida por você.'; if (!hp) return '';
    const mais = unicos(l.filter(x => x.dps > hp.dps * 1.001).map(x => x.gema)), fim = ' Se não é com ela que você joga, troque aqui: itens, árvore e suportes passam a ser feitos para a sua.';
    if (/marcada/.test(p.porque || '')) return 'É a que está marcada no seu perfil, e nenhuma outra rende muito mais.' + fim;
    if (mais.length) return `O app escolheu a de maior dano entre as que têm suportes ou vêm de item e ascensão. ${juntar(mais)} ${mais.length > 1 ? 'mostram' : 'mostra'} número maior, mas ${mais.length > 1 ? 'são ataque básico da arma ou estão' : 'é ataque básico da arma ou está'} sem suportes: quase sempre isso é habilidade de apoio.` + fim;
    return 'O app escolheu pelo dano calculado.' + fim;
  }
  // O que se pode pedir com a leitura incompleta: só o que não depende do dano.
  const permite = (p, objetivo) => !ler(p).bloqueia || objetivo === 'defesa';
  const recusa = p => { const a = aviso(p); return `${a ? a.titulo + '. ' : ''}Sem esse número, o app não sabe dizer se uma troca melhora ou piora o seu dano. Use o objetivo "Sobreviver mais".`; };
  return { ATOR, ESTADO, ler, fontes, aviso, leitura, motivo, permite, recusa };
});
