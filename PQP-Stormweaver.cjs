/* PQP | Auditoria de cobertura, d33dd48. Salve na raiz e rode node PQP-Stormweaver.cjs
Claude: use este caso como teste de cobertura, sem forçar uma vencedora.
Guia https://mobalytics.gg/poe-2/builds/animeprincess-stormweaver-sorc-league-starter
1. Em pob/grilo-otimizar.lua o modo endgame recebe somente vencedor e finais. Acrescente uma via independente da nota de campanha para pacotes que dependem de itens, gatilhos, conversão e ascendência. Gere combinações pelas regras do patch para qualquer classe. Guarde o motivo dos cortes e a identidade do pacote na deduplicação.
2. Compare Essence Drain e Ember Fusillade + Orb of Storms na campanha. Nos mapas compare Flameblast, Spark sem gatilho e Spark com Call of the Brotherhood + Cast on Elemental Ailment + Comet. Simule também sem anel e sem gatilho para isolar efeitos. Não use o resultado de Comet manual como dano disparado.
3. Mesmo nível, orçamento total incluindo raros, alvo e exigências defensivas. Registrar tempo de limpeza e dano sustentado contra chefe móvel e parado, custo por ciclo, reserva de Espírito, energia por segundo do gatilho, acertos por uso e frequência efetiva de Comet. Medir sensibilidade à geometria de Spark. Não supor três acertos garantidos. Separar valores estimados de testes em jogo. Validar choque, congelamento e ignição após conversão. Se faltar evidência marcar A testar.
4. Mostrar quando migrar, compras e ordem que preservam atributos, resistências e recursos. Manter farm até o pacote fechar. Não recalcular tudo antes do piloto.
5. Para verificar a cobertura, exportar em cada candidata os campos ativa, gatilho, disparada, anel com nomes ingleses ou adaptar a leitura abaixo ao esquema real. Rodar node PQP-Stormweaver.cjs --exigir. Testar separadamente que o cálculo usa esses componentes. Nomes só provam presença. Não publicar.
*/
const fs=require('node:fs'),path=require('node:path');
const dir='otimizador/escolhas', read=f=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'));
let total=0,sem=0;
for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('-_endgame.json'))){
 const x=read(f), l=x.candidatas, s=l.filter(c=>c.gema==='Spark'||c.ativa==='Spark');
 total++;if(!s.length)sem++;
 if(x.ascensao!=='Stormweaver')continue;
 const t=read('Sorceress-Stormweaver-staff-_melhor.json');
 console.log('Cajado',t.triagem.findIndex(c=>c.gema==='Spark')+1,'de',t.triagem.length,'finalistas Spark',t.finais.filter(c=>c.gema==='Spark').length);
 const combos=s.filter(c=>c.gatilho==='Cast on Elemental Ailment'&&c.disparada==='Comet'&&c.anel==='Call of the Brotherhood');
 console.log('Stormweaver',l.length,'Spark principal',s.length,'pacotes documentados',combos.length);
 if(process.argv.includes('--exigir')&&!combos.length)process.exitCode=1;
}
console.log('Sem Spark principal',sem,'de',total);
if(!fs.existsSync(path.join(dir,'Sorceress-Stormweaver-_endgame.json')))throw Error('Sem dados da Stormweaver');
