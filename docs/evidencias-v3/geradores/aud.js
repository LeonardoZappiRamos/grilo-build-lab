const fs=require('fs'),cp=require('child_process');const S='./';process.chdir(S+'novo');
const {ler}=require(S+'novo/otimizador/descobrir.js'),{conferir}=require(S+'novo/otimizador/conferir-v3.js');const g=c=>cp.execSync(c,{encoding:'utf8',maxBuffer:1e8}).trim(),n=x=>Math.round(x).toLocaleString('pt-BR'),d='otimizador/combina/',v=x=>String(x).replace('.',',');
const L=[['Stormweaver','Stormweaver','Sorceress'],['MasteratArms','Master at Arms','Duelist'],['Invoker','Invoker','Monk'],['Titan','Titan','Warrior'],['Deadeye','Deadeye','Ranger'],['Lich','Lich','Witch']];
const rel=ler(S+'rep/final.json'),R=k=>rel.pilotos.find(p=>p.asc===k);let inval=0,total=0,resis=0;const topo=[],vale=[];
for(const [k,a,cl] of L){const av=ler(d+'V3-'+k+'/avaliacao.json').candidatas;total+=av.length;inval+=av.filter(x=>!x.valida).length;for(const c of av.filter(x=>x.invest==='avancado')){const m=ler(d+'V3-'+k+'/'+c.arquivo),l=ler(d+'V3-'+k+'/l'+c.arquivo.slice(1));if(m.final.res.slice(0,3).some(x=>x<74))resis++;if(l.cobertura)vale.push([a,c.nome,l.cobertura.vale])}
 const s=av.filter(x=>x.valida&&x.invest==='avancado').sort((x,y)=>y.sustentado[60]-x.sustentado[60]),t=s[0],outra=s.find(x=>x.gema!==t.gema);topo.push(`| ${a} | ${t.nome} | ${n(t.rajada)} | ${n(t.sustentado[30])} | ${n(t.sustentado[60])} | ${n(t.sobrevivencia.ehp)} | ${outra.nome}, ${n(outra.sustentado[60])} |`)}
const contas=rel.pilotos.reduce((s,p)=>s+p.contas,0),seg=rel.pilotos.reduce((s,p)=>s+p.segundosDeCalculo,0),ex=fs.readdirSync(d+'EX').filter(f=>/json$/.test(f)).map(f=>[f.split('-')[0],ler(d+'EX/'+f)]);
const eC=ex.reduce((s,[,r])=>s+r.exaustiva.combinacoes,0),eS=ex.reduce((s,[,r])=>s+r.exaustiva.segundos,0),tC=ex.reduce((s,[,r])=>s+r.etapas.contas,0),tS=ex.reduce((s,[,r])=>s+r.etapas.segundos,0);
const alto=vale.filter(x=>x[2]>=.02).sort((a,b)=>b[2]-a[2]),bat=fs.readdirSync(S+'bat').filter(f=>/txt$/.test(f)),bom=bat.filter(f=>/saida 0/.test(fs.readFileSync(S+'bat/'+f,'utf8'))).length;
const refs=['MasteratArms','Invoker','Titan','Deadeye'].map(k=>{const l=ler(d+'REF-'+k+'/avaliacao.json').candidatas,b=l.slice().sort((x,y)=>y.sustentado[60]-x.sustentado[60])[0],t=ler(d+'V3-'+k+'/avaliacao.json').candidatas.filter(x=>x.valida).sort((x,y)=>y.sustentado[60]-x.sustentado[60])[0],r=R(L.find(x=>x[0]===k)[1]).real;return `| ${L.find(x=>x[0]===k)[1]} | ${r.gema} | ${r.posicao} de ${r.de} | ${n(b.sustentado[60])} | ${t.gema}, ${n(t.sustentado[60])} | ${v((t.sustentado[60]/b.sustentado[60]).toFixed(1))} vezes |`});
const rep=rel.repeticao,rp=o=>Object.entries(o).filter(([,l])=>l.length>=5).map(([a,l])=>`${a} (${l.length})`).join(', ');
const lin=k=>fs.readdirSync(d+k).filter(f=>/^t-\d+\.json$/.test(f)).flatMap(f=>ler(d+k+'/'+f).triadas||[]),mult={};
for(const k of ['Titan','MasteratArms','Invoker']){const A=new Map(lin('fator-'+k).map(x=>[x.gema+'|'+x.arma,x.melhor])),l=[];let c=0;for(const x of lin('V3-'+k)){const a=A.get(x.gema+'|'+x.arma);if(!a)continue;c++;if(Math.abs(a/x.melhor-1)>.001)l.push([x.gema,x.arma,a,x.melhor,a/x.melhor])}mult[k]={c,l:l.sort((x,y)=>y[4]-x[4])}}
const linhasM=['Titan','MasteratArms'].flatMap(k=>mult[k].l.slice(0,5).map(x=>`| ${x[0]} (${x[1]}) | ${k==='Titan'?'Titan':'Master at Arms'} | ${n(x[2])} | ${n(x[3])} | ${v(x[4].toFixed(1))} vezes |`));
const P=ler(d+'precos.json').itens,custo=L.map(([k,a])=>{const c=ler(d+'V3-'+k+'/avaliacao.json').candidatas.filter(x=>x.valida&&x.invest==='avancado').sort((x,y)=>y.sustentado[60]-x.sustentado[60])[0],m=ler(d+'V3-'+k+'/'+c.arquivo),u=m.itens.filter(x=>/^Rarity: UNIQUE/i.test((x.raw||'').trim())).map(x=>x.raw.trim().split('\n')[1]);return {a,mb:u.includes('Mageblood'),resto:u.filter(x=>x!=='Mageblood').reduce((t,x)=>t+(P[x]||0),0)}});
const F=g('git rev-parse --short HEAD'),lista=g('git diff --stat=200 b7183e9 HEAD').split('\n').map(x=>'- '+x.trim()).join('\n');
const md=`# AUDITORIA: motor de descoberta V3

27/12/2026. Ramo local \`mercado-e-migracao\`.

- **Commit inicial:** \`b7183e9\`
- **Commit final:** \`${F}\`
- **Publicado:** nada. Sem envio ao GitHub, sem junção na principal, sem versão nova e sem recálculo das 27 ascensões.

## 1. Resumo

O motor novo está pronto e testado em seis ascensões. Os maiores resultados:

| Ascensão | Mais forte em 60 s | 3 s | 30 s | 60 s | Vida efetiva | Melhor com outra habilidade (60 s) |
|---|---|---:|---:|---:|---:|---|
${topo.join('\n')}

São contas do Path of Building corrigidas por nós, com peças raras muito boas. **Nenhuma build foi testada dentro do jogo.**

**Recomendação: ainda não fazer o recálculo geral.** O que falta antes está na seção 15.

## 2. O que foi corrigido

| Defeito | Efeito antes | Conserto | Prova |
|---|---|---|---|
| Spark contava 3 acertos | Dano triplicado | Conta 1, com teto informado de 2 (uma vez por segundo, 2 s de duração) | testar-exploracao |
| Busca de gema por nome | Onze nomes têm mais de uma gema e podia vir a errada, inclusive a de item | Vale a que o jogador encaixa | testar-exploracao |
| Corte fixo de 25% de energia | Item que dava 24% sumia | Sai só quem é pior em tudo (total, disparo e energia) | testar-descobrir |
| 12 níveis fictícios de habilidade | Inflavam a comparação | Troca por equipamento e amuleto de verdade em cada contexto | testar-exploracao |
| Energia média dos gatilhos | Taxa 6,9% acima da simulação | Conta exata, com sobra perdida e reembolso | testar-energia |
| Mana ignorada | Rajada aparecia como dano contínuo | Custo da habilidade e do disparo, regeneração, roubo e frasco | testar-energia |
| **Multiplicador falso em habilidade de várias partes com gatilho** | **Até 148 vezes maior (Solar Orb)** | O fator só é medido com a habilidade certa na conta | testar-exploracao |
| Joia rara sem nenhum atributo | A árvore nunca pegava encaixe | Tabela de atributos própria e teste em todos os encaixes | testar-exploracao |
| Efeito da magia disparada contava sempre | Exposure de Cast on Block valia 100% do tempo; cobria 31% | Conta pelo tempo coberto | testar-exploracao |
| Build sem atributo para o próprio equipamento disputava | Servia até de base para orçamento | Sai da disputa e fica marcada | testar-exploracao |
| Resistências abertas nas avançadas | Reap com 13/58/13 | Etapa que fecha resistências trocando peças | conferir-v3 |
| Migração travava com 74% de resistência | Recusa sem explicação | Aceita 74% e mostra quanto dano e defesa mudam | testar-migrar-v3 |
| Conferidor contava pontos grátis da Master at Arms | 16 falsos alarmes | Reconhece os dois pontos grátis | testar-exploracao |

## 3. O multiplicador falso

Ao medir a magia disparada, o motor guardava o fator das partes da habilidade errada. Só afetava habilidades de várias partes testadas com gatilho.

| Habilidade | Ascensão | Antes | Depois | Erro |
|---|---|---:|---:|---:|
${linhasM.join('\n')}

- Refiz as buscas inteiras: o melhor resultado mudou em ${mult.MasteratArms.l.length} de ${mult.MasteratArms.c} habilidades na Master at Arms e em ${mult.Titan.l.length} de ${mult.Titan.c} na Titan.
- Na Stormweaver, 0 de 377. Na Invoker, ${mult.Invoker.l.length} das ${mult.Invoker.c} comparadas.
- **Os resultados da segunda via entregues em auditorias anteriores podem ter esse erro.** Não os use.
- Sobraram somas acima de 1,35 vez a base em três casos: Plasma Blast com Frost Bomb (1,53), que se explica por Exposure mais Shock; e Dark Effigy e Soul Extraction com Essence Drain (1,4 a 2,0), que contam o Decay como constante. Nenhuma das duas últimas chegou à final.

## 4. Energia dos gatilhos

Caso pedido: Spark com Cast on Elemental Ailment, Comet e Call of the Brotherhood. 125 de energia por segundo, 240 de custo.

**De onde vem o reembolso.** Cada disparo tem chance r (aqui 60%) de devolver metade da energia. O custo de um ciclo é 240 com chance 1 − r, ou 120 com chance r.

**Fórmulas**
- Conta média (Path of Building): taxa = eventos por segundo ÷ [ (1 − r) × C/e + r × (C/2)/e ].
- Conta exata: E(x) = 1 + Σ pᵢ × E(x − eᵢ), com E(x ≤ 0) = 0. Taxa = eventos por segundo ÷ [ (1 − r) × E(C) + r × E(C/2) ].
- pᵢ é a chance de cada evento (choque, queima, gelo) e eᵢ a energia dele. A sobra acima do custo se perde, menos nas Invocations.
- Teto: a taxa nunca passa de 1 ÷ recarga.

**O que há nas linhas 494 a 526 e 559.** O Path of Building sorteia, para cada disparo, devolver metade da energia. Nas Invocations sorteia também gastar só metade; se as duas acontecem, economiza três quartos. A taxa final é o menor valor entre energia e recarga. O próprio código arredonda para eventos inteiros, mas desliga isso no Cast on Elemental Ailment, porque os eventos têm tamanhos diferentes. Daí vem o exagero.

**Inconsistência confirmada na nossa \`taxaReal\`.** Com o gatilho preso na recarga, ela dividia energia por custo cheio e **esquecia o reembolso**. Fora desse caso, aceitava a taxa média sem descontar a sobra. As duas partes agora usam a conta exata. A \`CalcTriggers.lua\` não foi alterada.

| Conta | Comet por segundo |
|---|---:|
| Path of Building | 0,7302 |
| Fórmula média refeita por nós | 0,7310 |
| **Conta exata do motor** | **0,6709** |
| Simulação independente | 0,683 |
| Sem reembolso | perto de 0,49 |
| 125 ÷ 240 | 0,521 |

**O valor certo não é 0,521.** Essa divisão ignora o reembolso, que sobe a taxa, e a sobra perdida, que desce. O resultado fica entre 0,67 e 0,68. O Path of Building exagera de 7% a 9%.

O pacote de Spark, em 30 s: 415.057 de rajada, 120.372 com a mana e **112.009** com a energia exata.

## 5. Quanto o gatilho rende

Medi cada build pronta com e sem a magia disparada. Em ${vale.length} builds avançadas com gatilho, **${vale.length-alto.length} ganham menos de 2%** com ele.

Exceções:

${alto.map(x=>`- ${x[0]}, ${x[1]}: ${v((100*x[2]).toFixed(1))}%`).join('\n')}

Ou seja: na maioria das builds prontas o gatilho é quase enfeite. A ficha avisa quando ele pode ficar de fora. A montagem não refaz a escolha da magia disparada no fim.

## 6. Bone Blast com Elemental Invocation

- O 1,1 milhão antigo **não era válido**: usava um cajado que não dá a habilidade.
- Versão que funciona (varinha, joias, resistências fechadas): 3 s 1.443.155, 10 s 1.496.473, 30 s 1.502.956, **60 s 1.489.019**. Vida efetiva 115.017.
- Sem as peças especiais: 858.831 em 60 s. Com peças de entrada: 74.076.
- É sustentável, porque a Bone Blast não gasta mana. Quase todo o dano é dela, não da Comet.

## 7. Busca em etapas contra busca completa

Catorze peças por habilidade, todas as combinações de até três, com o motor já consertado:

| Ascensão | Habilidade | Completa | Tempo | Etapas | Tempo | Perda |
|---|---|---:|---:|---:|---:|---:|
${ex.map(([k,r])=>`| ${k} | ${r.gema} (${r.arma}) | ${r.exaustiva.combinacoes} | ${v(r.exaustiva.segundos.toFixed(1))} s | ${r.etapas.contas} | ${v(r.etapas.segundos.toFixed(1))} s | ${v((100*r.perda).toFixed(2))}% |`).join('\n')}

Achou a melhor em ${ex.filter(([,r])=>r.perda<1e-6).length} de ${ex.length}. Fez ${v((eC/tC).toFixed(1))} vezes menos contas e foi ${v((eS/tS).toFixed(1))} vezes mais rápida.

**Limite da prova:** vale para grupos pequenos e até três peças. Não prova a busca inteira nem a montagem final.

## 8. Seis ascensões

Regras congeladas no commit \`9877ea8\`, antes da validação. **Depois disso houve consertos**, iguais para as seis: joias, resistências, multiplicador falso, tempo de efeito e atributo. Eles nasceram de defeitos vistos nos próprios pilotos, então a validação não é totalmente cega.

- ${total} builds montadas, ${inval} inválidas por falta de atributo, todas marcadas.
- ${resis} avançadas ainda têm alguma resistência de elemento abaixo de 74%.
- Negrito: ninguém é melhor em todas as medidas ao mesmo tempo.
- "Entrada" usa peças simples e quase sempre tem resistência aberta. **Não é build pronta para mapa.**
- CoEA é Cast on Elemental Ailment; E. Invocation é Elemental Invocation.
${fs.readFileSync(S+'rep/tabelas.md','utf8')}

## 9. Comparação com guias reais

Um guia público da Maxroll por ascensão. Para a Stormweaver não achei guia utilizável. A busca não recebeu essas builds. Depois montei as habilidades por inteiro, com e sem as peças do guia:

| Ascensão | Habilidade do guia | Posição na triagem | Montada, 60 s | Finalista, 60 s | Diferença |
|---|---|---:|---:|---:|---:|
${refs.join('\n')}

- **Nenhuma habilidade dos guias foi descoberta pela busca.** Montadas, elas rendem menos na nossa conta, então a triagem foi coerente com ela.
- Isso não prova que os guias estejam errados. Eles podem priorizar conforto, limpeza e custo, e o motor pode contar golpes de menos.
- Rain of Arrows: 43 flechas, perto de 4,8 acertos no chefe parado. Com todas acertando, chegaria a cerca de 2,2 milhões, ainda abaixo.
- **Lich:** os Spectres do guia não são calculados pelo motor. É uma lacuna. Três das cinco peças do guia apareceram na build de lacaios.
- Peças achadas nas outras: só a gema Uul-Netol's Embrace, na Titan.

## 10. O que se repete entre classes

- Habilidades: ${rp(rep.habilidades)}
- Itens: ${rp(rep.itens)}
- Suportes de linhagem: ${rp(rep.linhagem)}

**Investigação da Flameblast.** Conta da Lich refeita à mão:

| Parte | Dano por segundo |
|---|---:|
| Golpe: 3.542.844 × 0,5047 uso por segundo | 1.788.000 |
| Queimadura | 3.131.000 |
| Veneno, um acúmulo | 5.847.000 |
| Total | 10.766.000 |

- Fecha com o motor. A repetição vem da perda da recarga no patch 1.0.0 e de 75% a mais por estágio.
- **Risco aberto:** a conta supõe que a velocidade de magia acelera os 10 estágios sem limite. Se houver tempo mínimo por estágio, cai.
- Na Titan vence Hammer of the Gods e na Deadeye Snipe disputa a ponta, então não há uma campeã única imposta.
- A Mageblood aparece em ${custo.filter(x=>x.mb).length} das 6 campeãs.

## 11. Migração, progressão e orçamento

- **Astramentis, regressão obrigatória:** passa. Ela só sai depois do peitoral que pede Força, ou no mesmo dia.
- Se duas peças só funcionam juntas, o plano manda ter as duas antes de largar a build atual.
- Preços do poe.ninja. **Vendedor aparece como não disponível**: essa fonte não informa, e não fiz busca no site de comércio.
- Cada compra no JSON traz nome, preço, link, dano, defesa, atributos e o que ficou barrado.

**Defeitos do orçamento**
1. De 5 a 100 Divines a lista quase não muda. Ele troca peças na árvore e na habilidade de entrada, e não chega à build avançada.
2. Tirando a Mageblood (${n(P.Mageblood)} Divines), os únicos das campeãs custam, em Divines: ${custo.map(x=>x.a+' '+v(x.resto.toFixed(2))).join(', ')}. O resto do poder vem de raras muito boas, joias e árvore, e raras não têm preço público.
3. Calcula o único com os melhores valores, mas usa o preço geral. Uma cópia boa custa mais.
4. Alguns orçamentos trocam dano por defesa, e o total de dano cai. Outros nem com 100 Divines fecham as resistências de elemento.
5. Em alguns casos a peça barrada sai sem o motivo escrito.
6. As opções econômica, intermediária e melhor existem no JSON, mas podem repetir a mesma peça.

## 12. Testes

- Bateria completa: **${bom} de ${bat.length}** arquivos aprovados.
- Conferidor independente (árvore ligada, travas, pontos, mãos, atributos, Espírito): só acusa as ${inval} já marcadas.
- Repetição: duas montagens da Invoker feitas duas vezes deram os mesmos valores.
- **Não testado:** nada no jogo, e nada na tela do aplicativo.

## 13. Desempenho

- ${n(contas)} contas nas buscas, ${v((seg/3600).toFixed(1))} horas de processador.
- Por ascensão: busca de 23 a 28 minutos com 10 processos. Montagem de 47 a 87 minutos. Plano de cerca de 30 minutos.
- Cada processo usa perto de 550 MB. Rodou em prioridade baixa.
- As 27 ascensões levariam cerca de **${Math.round(27*(26+65+30)/60)} horas** nesse ritmo, se rodassem uma etapa por vez. É estimativa.

## 14. Falhas e incompletos

**Falhas encontradas e não resolvidas**
- A montagem pode parar em solução ruim. Hammer of the Gods com Fire Spell on Hit deu 333 mil na Master at Arms e 320 mil na Lich; com outro gatilho, 2,0 e 2,1 milhões.
- Há build avançada com resistência aberta.
- Uma montagem da Lich parou sem mensagem e foi refeita com sucesso. Causa provável: editei o motor durante o cálculo.

**Interações sem resposta** (lista e teste em \`docs/interacoes-a-testar.md\`)
- Barrier Invocation, Cast on Charm Use e Cast on Melee Stun: a taxa não dá para calcular.
- Cast on Melee Kill, Reaper's Invocation e Cast on Minion Death: zero contra chefe sozinho; não medidos na limpeza.
- Cast on Dodge: supõe um quinto do tempo rolando.
- Greentusk e Parried: depende de teste no jogo.
- Magia disparada paga mana? Uso a versão cautelosa: paga.
- Dezessete habilidades têm número de acertos incerto e contam 1.

**Feito em parte**
- Troca de conjunto de armas: só para limpar mapa. Não simula alternância durante a luta.
- Joias únicas: testei as que soltam pontos da árvore, com ganho estimado. As demais, como Grand Spectrum, não.
- Preparo de combo e cargas: usa o ciclo do motor, sem simular cada botão.
- Clear: dano em monstro comum, área e golpes. Não simula um mapa.

**Não feito**
- **Tela no aplicativo.** Tudo isto existe só no motor e no JSON.
- Consulta ao mercado ao vivo.
- Spectres.

## 15. Recomendação sobre o recálculo geral

**Não recomendo ainda.** As contas estão bem mais confiáveis, mas o recálculo espalharia para 27 ascensões três problemas conhecidos. Antes dele:

1. Fazer o orçamento caminhar até a build avançada, com troca de árvore.
2. Tirar a montagem das soluções ruins, começando também da melhor build irmã.
3. Medir no jogo o tempo dos 10 estágios da Flameblast e se a magia disparada paga mana. As duas respostas podem mudar campeãs.

Depois, refazer as seis como prova e só então as 27.

## 16. Arquivos modificados

${lista}

Commits:

${g('git log --reverse --oneline b7183e9..HEAD').split('\n').map(x=>'- '+x).join('\n')}

O JSON que acompanha traz todas as builds, lutas, planos, preços e a prova da busca completa.
`;
fs.writeFileSync(S+'rep/AUDITORIA-MOTOR-DESCOBERTA-V3.md',md);
fs.writeFileSync(S+'rep/AUDITORIA-MOTOR-DESCOBERTA-V3.json',JSON.stringify({commitInicial:'b7183e9',commitFinal:F,...rel,buscaCompleta:ex.map(([a,r])=>({asc:a,...r})),guiasReais:['MasteratArms','Invoker','Titan','Deadeye'].map(k=>({asc:k,candidatas:ler(d+'REF-'+k+'/avaliacao.json').candidatas})),boneBlast:ler(d+'BB/avaliacao.json').candidatas,testes:{aprovados:bom,total:bat.length}},null,1));
console.log(md.length,'letras',bom+'/'+bat.length,alto.length,vale.length,resis,inval,total);
