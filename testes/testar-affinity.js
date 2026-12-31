// A joia das Affinities nos guias do zero: entra na mesma disputa das outras joias, com a build de cada um, e só vale para a build em que foi medida.
// Uso: node testes/testar-affinity.js   (mede de novo quatro builds, uns 10 segundos)
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process');
const L = require('../otimizador/lista.js'), A = require('../otimizador/affinity.js'), lista = v => Array.isArray(v) ? v : [];
let ok = 0, falhas = 0; const teste = (n, c, x) => { if (c) ok++; else { falhas++; console.log('FALHA', n, x === undefined ? '' : JSON.stringify(x).slice(0, 400)); } };
const AF = JSON.parse(fs.readFileSync(path.join(__dirname, '../dados/afinidades.json'), 'utf8')).lista, B = JSON.parse(fs.readFileSync(A.SAIDA, 'utf8')).builds;
// Builds do repositório. As que a pessoa calculou no computador dela não entram aqui.
const prontas = fs.readdirSync(L.DIR).filter(f => /_melhor\.json$/.test(f)).map(f => ({ f, res: JSON.parse(fs.readFileSync(path.join(L.DIR, f), 'utf8')) })).filter(x => x.res.vencedor && x.res.interacoes);
const bem = j => ['Lesser', 'Moderate', 'Greater'].every(g => j.linhas.filter(l => new RegExp(`^Grants ${g} `).test(l)).length === 1) && j.affinities.length === 3 && j.affinities.every(a => AF[a.nome] && a.linhas.length === Math.min(a.pecas, a.total) && a.linhas.every((l, i) => l.texto === AF[a.nome].efeitos[i]));
const semMedida = prontas.filter(x => !B[A.marca(x.res)]).map(x => x.f), tortas = Object.values(B).filter(b => b.joia && !bem(b.joia)).map(b => b.de);
teste('toda build pronta tem a joia medida nela', !semMedida.length, semMedida); teste('uma linha de cada degrau, com os bônus da tabela na ordem', !tortas.length, tortas);
teste('as três linhas têm código de busca', Object.values(B).every(b => !b.joia || b.joia.busca.length === 3));
// Desde o recálculo de 28/12 toda build nova já mede a joia. Para simular uma build de antes, a joia sai da lista primeiro.
const deAntes = res => { const r = JSON.parse(JSON.stringify(res)); r.interacoes.joias = lista(r.interacoes.joias).filter(j => !j.affinities); return r; };
{ // disputa sem vantagem
  let erradas = 0, dentro = 0; for (const { res } of prontas) { const j = lista(A.juntar(res).joias), m = B[A.marca(res)]; if (j.length > 4 || j.some((x, i) => i && x.valor > j[i - 1].valor + 1e-9)) erradas++; if (j.some(x => x.affinities)) dentro++; else if (m && m.joia && j.length && m.joia.valor > j.at(-1).valor) erradas++; }
  teste('fica entre as quatro só pelo valor', !erradas, erradas); teste('aparece em guias de todas as classes', dentro > 0 && new Set(prontas.filter(x => lista(A.juntar(x.res).joias).some(j => j.affinities)).map(x => x.res.classe)).size === new Set(prontas.map(x => x.res.classe)).size, dentro);
  const r = deAntes(prontas[0].res); r.vencedor.dps += 1; teste('build mudou: a medição antiga não aparece', !lista(A.juntar(r).joias).some(j => j.affinities));
  const s = JSON.parse(JSON.stringify(prontas[0].res)); s.interacoes = A.juntar(s); teste('build que já mediu a joia não a ganha duas vezes', lista(A.juntar(s).joias).filter(j => j.affinities).length <= 1);
}
{ global.window = global.window || {}; window.GUIAS = []; require('../guias/gerados.js'); const com = window.GUIAS.filter(g => g.itensUnicos && lista(g.itensUnicos.joias).some(j => lista(j.affinities).length)); teste('os guias publicados trazem a joia', com.length >= 20, com.length); }
const CASOS = [['Warrior', 'Titan', 'Warrior-Titan-mace2-_melhor'], ['Sorceress', 'Stormweaver', 'Sorceress-Stormweaver-staff-_melhor'], ['Ranger', 'Deadeye', 'Ranger-Deadeye-bow-_melhor'], ['Witch', 'Blood Mage', 'Witch-BloodMage-staff-Reap']];
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pqp-ta-'));
  const l = await Promise.all(CASOS.map(([c, a, f]) => new Promise(r => { const s = path.join(tmp, f + '.json'); spawn(L.LUAJIT, ['grilo-otimizar.lua', 'affinity', c, a, path.join(L.DIR, f + '.json'), s], { cwd: L.POB, stdio: 'ignore', windowsHide: true }).on('close', () => { try { r(JSON.parse(fs.readFileSync(s, 'utf8')).joia); } catch { r(null); } }); })));
  fs.rmSync(tmp, { recursive: true, force: true });
  l.forEach((j, i) => { const [, , f] = CASOS[i], g = Object.values(B).find(b => b.de === f + '.json'); teste(f + ': medir de novo dá o mesmo', j && g && g.joia && j.dano === g.joia.dano && j.defesa === g.joia.defesa && j.linhas.join() === g.joia.linhas.join(), j && [j.dano, j.defesa]); });
  teste('escolha segue a build: Titan não recebe a mesma joia da Stormweaver', l[0] && l[1] && l[0].linhas.join() !== l[1].linhas.join());
  { // build calculada pela pessoa: mede uma vez só, e não de novo
    const r = deAntes(prontas[0].res); r.vencedor.dps += 7; const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'pqp-tb-')); let vezes = 0;
    const falso = async a => { vezes++; fs.writeFileSync(a[5], JSON.stringify({ ok: true, ...B[A.marca(prontas[0].res)] })); return true; };
    await Promise.all([A.completar(r, 'x', pasta, falso), A.completar(r, 'x', pasta, falso)]); await A.completar(r, 'x', pasta, falso);
    teste('build da própria pessoa ganha a medição, uma vez só', vezes === 1 && lista(A.juntar(r).joias).some(j => j.affinities), vezes);
    r.vencedor.dps += 7; await A.completar(r, 'x', pasta, async () => false); teste('medição que falha não derruba o guia', !lista(A.juntar(r).joias).some(j => j.affinities));
    fs.rmSync(pasta, { recursive: true, force: true });
  }
  // a Reap está no limite do "crítico recente": 4% de velocidade ligava o estado e aparecia como 42,5% de dano
  teste('estado no limite não vira ganho da joia', l[3] && l[3].dano < 10, l[3] && l[3].dano);
  console.log(`affinity: ${ok} ok, ${falhas} falhas`); process.exit(falhas ? 1 : 0);
})();
