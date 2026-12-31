// O aviso e a trava da leitura incompleta (motor/cobertura.js). Sem Path of Building e sem internet.
const C = require('../motor/cobertura.js'), fs = require('fs'), path = require('path'); let ok = 0, falhas = 0; const teste = (n, c, x) => { if (c) ok++; else { falhas++; console.log('FALHA', n, x === undefined ? '' : JSON.stringify(x)); } };
const hab = (gema, ator, estado, dps, x) => ({ gema, ator, estado, dps, ...x });
const companheiro = dono => ({ habilidades: [hab('Skeletal Warrior', 'lacaio', 'calculado', 115.6, { principal: true }), hab(dono, 'companheiro', 'desconhecido', 0), hab('Viper Strike', 'companheiro', 'desconhecido', 0, { gatilho: dono })],
  cobertura: { bloqueia: true, completa: false, faltam: [{ gema: dono, ator: 'companheiro', material: true }, { gema: 'Viper Strike', dono, ator: 'companheiro', material: true }], companheiro: { gema: dono, veste: true } } });
for (const dono of ['Summon Squire', 'Spirit Vessel', 'Keeper of the Flame', 'Demon Magus', 'Dead Ringer']) { // a trava não depende do nome
  const p = companheiro(dono), a = C.aviso(p);
  teste(dono + ': avisa com o nome certo', a.tipo === 'erro' && a.titulo.includes(dono) && a.texto.includes('Viper Strike') && !a.titulo.includes('Viper'), a);
  teste(dono + ': trava compra por dano e deixa a de defesa', !C.permite(p, 'dano') && !C.permite(p, 'mapas') && !C.permite(p, 'equilibrio') && C.permite(p, 'defesa'));
}
const f = C.fontes(companheiro('Summon Squire')); teste('fonte sem conta não vira zero', f[2].dps === null && f[2].dono === 'Summon Squire' && f[0].dps === 115.6 && f[0].ator === 'lacaio', f);
const leve = { habilidades: [hab('Comet', 'jogador', 'calculado', 9)], cobertura: { bloqueia: false, completa: false, faltam: [{ gema: 'Kalguuran Standard', material: false }] } };
teste('falta pequena avisa e não trava', C.aviso(leve).tipo === 'aviso' && C.permite(leve, 'dano') && C.aviso(leve).texto.includes('Kalguuran Standard'));
const cheio = { habilidades: [hab('Comet', 'jogador', 'calculado', 9)], cobertura: { bloqueia: false, completa: true, faltam: [] } };
teste('controle: build completa não tem aviso nem trava', C.aviso(cheio) === null && C.permite(cheio, 'dano'));
teste('personagem antigo, sem a leitura nova, não quebra', C.aviso({ habilidades: [] }) === null && C.permite({}, 'dano') && C.fontes({}).length === 0);
// a trava está nos lugares que recomendam, e não só na tela
const le = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
teste('servidor recusa melhorar, ofertas e pedido de dano', /Cobertura\.permite\(v\.p, 'dano'\)/.test(le('scripts/servidor.mjs')) && (le('scripts/ofertas.mjs').match(/Cobertura\.permite/g) || []).length >= 2 && /Cobertura\.permite\(p, 'dano'\)/.test(le('scripts/pedidos.mjs')));
teste('a tela não decide pelo nome da habilidade', !/x\.gema === 'Summon Squire'/.test(le('app/app.js')) && /Cobertura\.aviso\(meu\)/.test(le('app/app.js')));
teste('a leitura não cita companheiro por nome', !/Summon Squire|Spirit Vessel|Keeper of the Flame|Demon Magus|Dead Ringer/.test(le('pob/grilo-atores.lua') + le('pob/grilo-mudar.lua') + le('motor/cobertura.js')));
{ const h = (gema, dps, principal) => ({ gema, dps, principal, estado: 'calculado' }), m = l => C.motivo({ porque: 'maior dano calculado', habilidades: l });
  teste('a explicação da escolha não se contradiz', /Golpe Basico mostra número maior/.test(m([h('Lacaio', 100, true), h('Golpe Basico', 500)])) && !/número maior/.test(m([h('Lacaio', 100, true), h('Outra', 50)])));
  teste('a escolha da pessoa e a do perfil são ditas', C.motivo({ escolhida: 'X', habilidades: [] }) === 'Escolhida por você.' && /marcada no seu perfil/.test(C.motivo({ porque: 'marcada no perfil', habilidades: [h('A', 1, true), h('B', 1.2)] }))); }
console.log(`cobertura: ${ok} ok, ${falhas} falhas`); process.exit(falhas ? 1 : 0);
