// O inventário (scripts/gerar-cobertura.mjs) conta certo, usa identificadores únicos e não promete o que não sabe. Só lê dados.
const { spawnSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'); let ok = 0, falhas = 0; const teste = (n, c, x) => { if (c) ok++; else { falhas++; console.log('FALHA', n, x === undefined ? '' : JSON.stringify(x).slice(0, 500)); } };
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'pqp-inv-')), r = spawnSync(process.execPath, [path.join(__dirname, '../scripts/gerar-cobertura.mjs'), d], { encoding: 'utf8', windowsHide: true, maxBuffer: 1e8 });
teste('gerou', r.status === 0, r.stderr); if (r.status !== 0) process.exit(1);
const c = JSON.parse(fs.readFileSync(path.join(d, 'cobertura.json'), 'utf8')), s = c.resumo, porId = new Map(c.itens.map(x => [x.id, x]));
teste('gemas batem com a base: 1243 registros, 36 Meta, 11 nomes repetidos', s.gemas.registros === 1243 && s.gemas.meta === 36 && s.gemas.nomesRepetidos === 11, s.gemas);
teste('27 nomes de ascensão, 26 árvores próprias, 506 pontos', s.ascensoes.nomes === 27 && s.ascensoes.comArvorePropria === 26 && s.ascensoes.pontos === 506 && s.ascensoes.semArvorePropria.join() === 'Abyssal Lich', s.ascensoes);
teste('nenhum identificador repetido', porId.size === c.itens.length); const regras = c.itens.flatMap(x => x.regras || []); teste('nenhuma regra repetida', new Set(regras.map(x => x.id)).size === regras.length);
teste('nome igual não junta gemas', Object.values(c.nomesRepetidos).every(v => v.length > 1 && v.every(i => porId.has(i))));
teste('os estados de uma categoria somam o total', Object.values(s.categorias).filter(x => x.regras).every(x => x.lidas + x.lidasEmParte + x.semLeitura + x.reconhecidasSemEfeito === x.regras));
teste('nada aparece como validado em jogo sem medição registrada', s.total.validadasEmJogo === 0 || fs.existsSync(path.join(__dirname, '../docs/medicoes-em-jogo.json')));
teste('as duas opções do ponto 52121 da Knight são regras diferentes', porId.has('no:52121/996') && porId.has('no:52121/48839') && porId.get('no:52121/996').regras[0].texto !== undefined);
// toda gema que entrega o que está dentro dela a outra entidade é Meta: se surgir um suporte comum assim, a leitura do personagem não pega
const outras = c.itens.filter(x => x.categoria === 'efeitoSuporte' && (x.quemUsa || []).some(q => /^skill_unusable$|disabled_unless_cloned|^used_by_/.test(q)) && !/Triggered/.test(x.id));
teste('quem entrega habilidades a outra entidade é sempre gema Meta', outras.length >= 10 && outras.every(x => (x.gemas || []).every(g => porId.get('gema:' + g).categoria === 'meta')), outras.map(x => x.id));
fs.rmSync(d, { recursive: true, force: true }); console.log(`inventário: ${ok} ok, ${falhas} falhas`); process.exit(falhas ? 1 : 0);
