// O que vinha no arquivo do personagem e o cálculo jogava fora calado: recompensas de missão, peça de base nova e Affinities. Conta de verdade no Path of Building.
// As fichas são montadas aqui a partir de uma build do próprio app (sem personagem de ninguém). Uns 40 segundos.
const { execFile } = require('child_process'), path = require('path'), fs = require('fs'), os = require('os');
const lua = [process.env.LUAJIT, path.join(process.env.LOCALAPPDATA || '', 'Programs/LuaJIT/bin/luajit.exe')].find(p => p && fs.existsSync(p)) || 'luajit';
const R = p => path.join(__dirname, '..', p), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pqp-leit-')), Cob = require(R('motor/cobertura.js')); let n = 0, ruins = 0;
const teste = (nome, ok, obs) => { n++; if (!ok) { ruins++; console.log('FALHOU', nome, obs === undefined ? '' : JSON.stringify(obs).slice(0, 500)); } };
const base = fs.readFileSync(R('testes/ficha/dano-no-tempo.xml'), 'utf8'), D = JSON.parse(fs.readFileSync(R('dados/missoes-arvore.json'))), A = JSON.parse(fs.readFileSync(R('dados/afinidades.json')));
const ler = (nome, xml) => new Promise(ok => { const e = path.join(tmp, nome + '.xml'), s = path.join(tmp, nome + '.json'); fs.writeFileSync(e, xml); execFile(lua, ['grilo-otimizar.lua', 'personagem', e, s], { cwd: R('pob'), env: { ...process.env, PQP_PRINCIPAL: '' }, maxBuffer: 1e8, windowsHide: true }, () => { try { ok(JSON.parse(fs.readFileSync(s))); } catch { ok(null); } }); });
// ids: pontos do centro; ov: { ponto: efeito }
const comPontos = (ids, ov = {}) => base.replace(/(<Spec [^>]* nodes=")([^"]*)("[^>]*>)/, (_, a, b, c) => `${a}${b},${ids.join(',')}${c}<VariantOverrides>${Object.entries(ov).map(([p, e]) => `<VariantOverride effectId="${e}" nodeId="${p}"/>`).join('')}</VariantOverrides>`);
const efeito = texto => Object.entries(D.efeitos).find(([, l]) => l.some(x => x.val === texto))[0], fixo = linha => Object.entries(D.fixas).find(([, f]) => f.linha === linha)[0], livre = D.centro.map(String).filter(c => !D.fixas[c]);
const HASH = 'Unique ID: 5e1d3a9b7c2f3d7a8c2b9f3d2c1b3f7e4e1a3d0f7c4e7b3f8e2a7a6b1c2d3e4f', item = (id, slot, linhas) => x => x.replace('</Item>', `</Item>\n<Item id="${id}">\nRarity: RARE\n${[linhas[0], linhas[1], HASH, ...linhas.slice(2)].join('\n')}\n</Item>`).replace(new RegExp(`itemId="\\d+"( itemPbURL="" name="${slot}")`), `itemId="${id}"$1`);
const joia = linhas => item(71, 'Ring 2', ['Anel de teste', 'Ruby Ring', 'Item Level: 82', 'Implicits: 0', ...linhas]);
(async () => {
  const t0 = Date.now();
  const F5 = '+5% to Fire Resistance', nada = [livre[0]], spirit = Object.entries(D.fixas).filter(([, f]) => /to Spirit/.test(f.linha)).map(([k]) => k), tudo = Object.keys(D.fixas);
  const anel = b => item(70, 'Ring 2', ['Anel de teste', b, 'Item Level: 82', 'Implicits: 0', '+100 to maximum Life', '+20 to Strength'])(base), vazio = base;
  const [b, so1, todas, fogo, estranho, conhecido, novo, sumido, jv, jt, jt2] = await Promise.all([
    ler('base', vazio), ler('so1', comPontos(nada)), ler('todas', comPontos(tudo)), ler('fogo', comPontos([...tudo, livre[1]], { [livre[1]]: efeito(F5) })), ler('estranho', comPontos([...tudo, livre[1]], { [livre[1]]: 999999 })),
    ler('conhecido', anel('Ruby Ring')), ler('novo', anel('Enriched Ruby Ring')), ler('sumido', anel('Peça Que Não Existe')),
    ler('jv', joia(['Grants Lesser Vitae Affinity'])(base)), ler('jt', joia(['+30 to maximum Life'])(base)), ler('jt2', joia(['Grants Greater Bewitchment Affinity'])(base))]);
  teste('identificação comprida não trava a leitura', Date.now() - t0 < 45000, Date.now() - t0);
  const a = r => r && r.atual || {};
  teste('arquivo sem pontos de missão não muda', b && !b.missoes);
  teste('quem não fez a missão não ganha o Spirit dela', so1 && a(todas).espiritoTotal !== undefined ? a(todas).espiritoTotal > a(so1).espiritoTotal : a(todas).vida > a(so1).vida, [a(so1), a(todas)]);
  teste('toda missão feita é igual a hoje', a(todas).vida === a(b).vida && a(todas).fogo === a(b).fogo, [a(todas).vida, a(b).vida]);
  teste('faltam e feitas são contadas', so1 && so1.missoes.faltam.length === tudo.length && todas.missoes.tem.length === tudo.length, so1 && so1.missoes);
  teste('a escolha da pessoa entra na conta', a(fogo).fogo === Math.min(75, a(todas).fogo + 5) || a(fogo).fogoSobra > a(todas).fogoSobra, [a(fogo).fogo, a(todas).fogo, Object.keys(a(fogo))]);
  teste('escolha registrada', fogo && fogo.missoes.escolhas.includes(F5), fogo && fogo.missoes);
  teste('efeito desconhecido vira aviso, nunca zero calado', estranho && estranho.missoes.semLeitura.length === 1 && Cob.leitura(estranho).some(x => /missão/.test(x.texto)), estranho && estranho.missoes);
  teste('peça de base nova entra inteira', a(novo).vida === a(conhecido).vida && a(novo).vida > a(b).vida && (novo.pecasBase || {}).trocadas.length === 1, [a(b).vida, a(conhecido).vida, a(novo).vida, novo && novo.pecasBase]);
  teste('a pessoa é avisada da base nova', novo && Cob.leitura(novo).some(x => !x.grave && /Enriched Ruby Ring/.test(x.texto)));
  teste('base conhecida não gera aviso', conhecido && !conhecido.pecasBase && !Cob.leitura(conhecido).length, conhecido && conhecido.pecasBase);
  teste('peça sem base parecida é declarada perdida', sumido && sumido.pecasBase && sumido.pecasBase.perdidas.length === 1 && Cob.leitura(sumido)[0].grave, sumido && sumido.pecasBase);
  const af = jv && jv.afinidades && jv.afinidades[0];
  teste('Affinity conta as peças com a etiqueta', af && af.etiqueta === 'life' && af.pecas >= 1, jv && jv.afinidades);
  teste('Affinity contada não aparece como linha sem conta', jv && !(jv.naoMede || []).some(x => (x.linhas || []).some(l => /Affinity/.test(l))), jv && jv.naoMede);
  teste('Affinity soma o mesmo que a linha escrita', af && a(jv).vida === a(jt).vida && a(jv).vida > a(b).vida, [a(jv).vida, a(jt).vida, a(b).vida]);
  teste('sem peça da etiqueta a Affinity vale zero', jt2 && a(jt2).vida === a(b).vida && (jt2.afinidades || [{ pecas: 0 }])[0].pecas === 0, jt2 && jt2.afinidades);
  teste('as 97 Affinities têm todos os degraus', Object.keys(A.lista).length === 97 && Object.entries(A.lista).every(([k, v]) => v.efeitos.length === { L: 3, M: 5, G: 7 }[k[0]]));
  teste('cada ponto do centro ligado a uma missão existe', Object.keys(D.fixas).every(k => D.centro.map(String).includes(k)));
  console.log(`leitura completa: ${n - ruins} ok, ${ruins} falhas`); if (ruins) process.exit(1);
})();
