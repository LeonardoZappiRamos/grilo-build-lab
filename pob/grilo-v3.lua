-- Descoberta em etapas (V3): vários pontos de partida, fronteira de Pareto e trocas que no começo pioram a build.
-- Nada aqui cita uma build pronta. Peças: item único, arma única, ponto que muda regra, suporte de linhagem, gatilho e magia disparada.
local X, M, I = ...
local floor, max, min, ln = math.floor, math.max, math.min, math.log
local D = X.DISPARO
local function P() return I.P() end

---------------------------------------------------------------- contexto real: os melhores raros de cada habilidade com cada arma, sem ascensão
local ESPACOS = { "Weapon 1", "Weapon 2", "Amulet", "Gloves", "Ring 1", "Ring 2" }
function M.kits(arqA, saida, parte)
  local i, n = parte:match("(%d+)/(%d+)") i, n = tonumber(i), tonumber(n)
  local out, k = {}, 0
  for _, e in ipairs(X.habilidades(arqA, "", true)) do k = k + 1 if k % n == i then
    local ok, erro = pcall(function()
      local g = data.gems[e.id] I.P(nil, true) I.kit(nil, true)
      X.preparar("Ranger", "", X.nivelFim()) I.arvoreMedia(true) I.armar(e.arma, X.nivelFim(), g)
      local s = {} for _, x in ipairs(e.suportes or {}) do s[#s + 1] = X.gemaPorNome(x) end
      if I.INCERTAS[g.name] then I.porAcertos(g.name, 1) end
      X.montar1(g, s) X.melhorParte()
      local l = {}
      for _, slot in ipairs(ESPACOS) do local sl = build.itemsTab.slots[slot] local it = sl and build.itemsTab.items[sl.selItemId]
        if it and it.base then local t = I.A0.topoDoEspaco(slot, it.baseName or it.base.name) X.equipar({ t }) I.reconstruir() l[#l + 1] = { slot = slot, raw = t.raw, base = t.base } end end
      out[e.arma .. "|" .. e.gema] = l
    end)
    if not ok then X.log("erro kit", e.gema, e.arma, erro) end
  end end
  X.gravar(saida, { kits = out })
end

---------------------------------------------------------------- as peças que a busca pode combinar
local function texto(n) return table.concat(n.sd or {}, "\n") end
local REGRA_NO = { "Converted to", "Contributes? to", "[Cc]an %a+ enemies as though", "Damage can", "Energy", "Trigger", "Infusion", "All Damage", "additional time", "twice", "count as", "instead", "[Cc]annot", "refund", "Break Armour", "Ward" }
local function pontosDeRegra() -- keystones e notáveis que mudam uma regra; o custo do caminho entra na nota da busca
  local l = {}
  for id, n in pairs(build.spec.nodes) do if not n.ascendancyName and not n.alloc and (n.pathDist or 1000) < 40 then
    local vale = n.type == "Keystone" if n.type == "Notable" then local t = texto(n) for _, r in ipairs(REGRA_NO) do if t:find(r) then vale = true break end end end
    if vale then l[#l + 1] = { tipo = "no", id = id, nome = n.dn, dist = n.pathDist, no = n } end
  end end
  table.sort(l, function(a, b) return a.id < b.id end) return l
end
local CUSTO_PONTO = 0.006 -- cada ponto de caminho deixa de comprar perto de 0,6% de dano
local function peso(m) local c = 0 for _, n in ipairs(m.nos) do c = c + (n.dist or 0) end return 1 - min(0.6, CUSTO_PONTO * c) end
local function medida(o, m) -- o: resultado; m: estado da busca
  local v = max(0, I.dps(o)) * peso(m)
  return { total = v, rajada = I.bruto(o), disparo = o.GriloPacote or 0, porSegundo = o.GriloDisparos, energia = o.GriloEnergia or 0, sustenta = o.GriloSustenta or 1, ehp = X.ehp(o) }
end
local function identidade(m) local t = {} for _, u in ipairs(m.itens) do t[#t + 1] = u.nome end for _, n in ipairs(m.nos) do t[#t + 1] = "no" .. n.id end table.sort(t) return (m.gatilho or "") .. "|" .. (m.disparada or "") .. "|" .. (m.linhagem or "") .. "|" .. table.concat(t, "|") end
local function copia(m) return { itens = { unpack(m.itens) }, nos = { unpack(m.nos) }, gatilho = m.gatilho, disparada = m.disparada, linhagem = m.linhagem, passos = { unpack(m.passos) } } end

local raros = {} -- o raro que estava em cada espaço, para devolver
local ligados = {} -- pontos ligados por esta busca
local lin -- suporte de linhagem encaixado
local daArma -- habilidade concedida pela arma: trocar a arma apaga o grupo de gemas, e ele precisa ser montado de novo
local function vestir(m)
  for id, n in pairs(ligados) do n.alloc = false build.spec.allocNodes[id] = nil ligados[id] = nil end
  for _, n in ipairs(m.nos) do n.no.alloc = true build.spec.allocNodes[n.id] = n.no ligados[n.id] = n.no end
  local it = {} for _, u in ipairs(m.itens) do local s = I.vaga(it, u) if s then it[s] = I.pino(u, s) end end
  for s, id in pairs(raros) do if not it[s] and build.itemsTab.slots[s].selItemId ~= id then build.itemsTab.slots[s]:SetSelItemId(id) end end
  for s, u in pairs(it) do if not raros[s] then raros[s] = build.itemsTab.slots[s].selItemId end X.equipar({ { slot = s, raw = u.raw } }) end
  local w = build.itemsTab.slots["Weapon 1"].selItemId
  if daArma and daArma.arma ~= w then daArma.arma = w lin = nil I.P(nil, true) X.montar1(daArma.gema, daArma.suportes) X.melhorParte() end
  local gl = X.grupo().gemList if lin then for k = #gl, 1, -1 do if gl[k] == lin then table.remove(gl, k) end end lin = nil end
  if m.linhagem then local g = X.gemaPorNome(m.linhagem) lin = X.instancia(g, g.naturalMaxLevel or 1, 0) gl[#gl + 1] = lin end
  local p = P() if not (p and p.gatilho == m.gatilho and p.disparada == m.disparada) then local q = p or {} q.itens = nil I.P(p, true) I.porPacote(m.gatilho, m.disparada) end
  p = P() if next(it) then if not p then p = {} I.P(p, true) end p.itens = it elseif p then p.itens = nil end
  D.guardado = {} I.reconstruir() build.mainSocketGroup = X.indiceGrupo()
end
local function tem(m, nome) for _, u in ipairs(m.itens) do if u.nome == nome then return true end end return false end

local function piscina(e, C, filtro) -- tudo o que pode entrar nesta habilidade
  local p = { itens = {}, nos = pontosDeRegra(), linhagens = {}, gatilhos = {} }
  for _, l in ipairs({ I.regra(), I.armasUnicas(e.arma) }) do for _, u in ipairs(l) do p.itens[#p.itens + 1] = u end end
  local ativa = X.grupo().displaySkillList and X.grupo().displaySkillList[1]
  for _, s in ipairs(X.LINHAGEM) do if ativa and calcLib.canGrantedEffectSupportActiveSkill(s.grantedEffect, ativa) then p.linhagens[#p.linhagens + 1] = s.name end end table.sort(p.linhagens)
  for _, t in ipairs(C.gatilhos) do local v, l = I.valendo(t.cargas), {} for q = 1, min(4, #v) do l[q] = v[q].gema end
    local s = I.semRecarga(v) if s then local ja for _, x in ipairs(l) do ja = ja or x == s.gema end if not ja then l[#l + 1] = s.gema end end
    p.gatilhos[#p.gatilhos + 1] = { gatilho = t.gatilho, magias = l } end
  if filtro then filtro(p) end return p
end

local contas = 0
-- todos os vizinhos de um estado: uma peça a mais (ou o gatilho trocado)
local INERTE = {} -- peça que não mexeu em nada em nenhum estado das duas primeiras rodadas: sai das seguintes
local function expandir(m, pool, soItens)
  vestir(m) local base = medida(I.calcular(nil), m) contas = contas + 1
  local l = {}
  local function por(novo, r, nome, tipo) novo.passos[#novo.passos + 1] = { peca = nome, tipo = tipo, antes = floor(base.total), depois = floor(r.total) } novo.r, novo.pai = r, base.total l[#l + 1] = novo end
  local usados = {} for _, u in ipairs(m.itens) do usados[u.slot == "Ring 1" and usados["Ring 1"] and "Ring 2" or u.slot] = true end
  for _, u in ipairs(pool.itens) do local s = u.slot if s == "Ring 1" and usados[s] then s = "Ring 2" end
    if not usados[s] and not tem(m, u.nome) and INERTE[u.nome] ~= "fora" then local ok, o = pcall(I.calcular, { repSlotName = s, repItem = u.item }) contas = contas + 1
      if ok then local n = copia(m) n.itens[#n.itens + 1] = u por(n, medida(o, n), u.nome, "item") end end end
  for _, n0 in ipairs(pool.nos) do if not ligados[n0.id] and #m.nos < 3 and INERTE[n0.nome] ~= "fora" then local ok, o = pcall(I.calcular, { addNodes = { [n0.no] = true } }) contas = contas + 1
    if ok then local n = copia(m) n.nos[#n.nos + 1] = n0 por(n, medida(o, n), n0.nome, "ponto") end end end
  if not soItens then
    local gl = X.grupo().gemList
    if not m.linhagem then for _, nome in ipairs(pool.linhagens) do local n = copia(m) n.linhagem = nome local g = X.gemaPorNome(nome) gl[#gl + 1] = X.instancia(g, g.naturalMaxLevel or 1, 0) local ok, o = pcall(I.calcular, nil) gl[#gl] = nil contas = contas + 1
      if ok then por(n, medida(o, n), nome, "linhagem") end end end
    for _, t in ipairs(pool.gatilhos) do for _, mag in ipairs(t.magias) do if not (m.gatilho == t.gatilho and m.disparada == mag) then
      local n = copia(m) n.gatilho, n.disparada = t.gatilho, mag local ok, o = pcall(function() vestir(n) return I.calcular(nil) end) contas = contas + 1
      if ok and o and (o.GriloPacote or 0) > 0 then por(n, medida(o, n), t.gatilho .. " + " .. mag, "gatilho") end
    end end end
  end
  return l, base
end
-- Pareto: ninguém é melhor em tudo. Dano sustentado, rajada, energia, dano disparado e vida efetiva.
local EIXOS = { "total", "rajada", "energia", "disparo", "sustenta", "ehp" }
local function domina(a, b) local melhor = false for _, k in ipairs(EIXOS) do local x, y = a.r[k] or 0, b.r[k] or 0 if x < y * 0.999 then return false end if x > y * 1.001 then melhor = true end end return melhor end
local LARGURA = { melhores = 3, pareto = 3, contra = 2 }
M.LARGURA = LARGURA
local function escolher(l, vistos)
  local sai, tenho = {}, {}
  table.sort(l, function(a, b) if a.r.total ~= b.r.total then return a.r.total > b.r.total end return identidade(a) < identidade(b) end)
  local function poe(m, porque) local id = identidade(m) if tenho[id] or vistos[id] then return false end tenho[id] = true vistos[id] = true m.porque = porque sai[#sai + 1] = m return true end
  local q, tipos = 0, {} for _, m in ipairs(l) do if q >= LARGURA.melhores then break end local t = m.passos[#m.passos].peca if not tipos[t] and poe(m, "maior dano") then tipos[t] = true q = q + 1 end end
  -- frente de Pareto entre os 60 primeiros de cada eixo, espalhada: o melhor de cada eixo que ainda não entrou
  local topo, dentro = {}, {} for _, k in ipairs(EIXOS) do local c = { unpack(l) } table.sort(c, function(a, b) local x, y = a.r[k] or 0, b.r[k] or 0 if x ~= y then return x > y end return a.r.total > b.r.total end) for i = 1, min(10, #c) do if not dentro[c[i]] then dentro[c[i]] = true topo[#topo + 1] = c[i] end end end
  local frente = {} for _, a in ipairs(topo) do local fora = a.r.total <= 0 for _, b in ipairs(topo) do if b ~= a and domina(b, a) then fora = true break end end if not fora then frente[#frente + 1] = a end end
  q = 0 for _, k in ipairs({ "energia", "disparo", "sustenta", "rajada", "ehp" }) do if q >= LARGURA.pareto then break end table.sort(frente, function(a, b) local x, y = a.r[k] or 0, b.r[k] or 0 if x ~= y then return x > y end if a.r.total ~= b.r.total then return a.r.total > b.r.total end return identidade(a) < identidade(b) end)
    for _, m in ipairs(frente) do if poe(m, "Pareto: " .. k) then q = q + 1 break end end end
  -- de propósito, quem perde dano agora mas melhora outra coisa: é daí que sai a peça que só rende junto com a próxima
  local contra = {} for _, m in ipairs(l) do if m.r.total < m.pai and m.r.total > 0.25 * m.pai then m.abre = max((m.r.energia or 0) / max(1, m.base.energia), (m.r.sustenta or 1) / max(0.01, m.base.sustenta), m.r.rajada / max(1, m.base.rajada), (m.r.disparo or 0) / max(1, m.base.disparo or 0) > 1.2 and 1.2 or 0) if m.abre > 1.02 then contra[#contra + 1] = m end end end
  table.sort(contra, function(a, b) if a.abre ~= b.abre then return a.abre > b.abre end return identidade(a) < identidade(b) end)
  q = 0 for _, m in ipairs(contra) do if q >= LARGURA.contra then break end if poe(m, "perde agora, abre depois") then q = q + 1 end end
  return sai, #frente
end
local function ficha(m) local it, nos = {}, {} for _, u in ipairs(m.itens) do it[#it + 1] = u.nome end for _, n in ipairs(m.nos) do nos[#nos + 1] = { id = n.id, nome = n.nome, dist = n.dist } end
  return { itens = it, nos = nos, gatilho = m.gatilho, disparada = m.disparada, linhagem = m.linhagem, total = m.r.total, rajada = m.r.rajada, sustenta = m.r.sustenta, energia = m.r.energia, disparo = m.r.disparo, porSegundo = m.r.porSegundo, ehp = m.r.ehp, passos = m.passos, porque = m.porque } end
local function subir(comeco, pool, fundo, soItens, anota)
  local nivel, vistos, todos, frentes = comeco, {}, {}, {} INERTE = {}
  for prof = 1, fundo do
    local l = {}
    if prof == 3 then for k, v in pairs(INERTE) do if v == true then INERTE[k] = "fora" end end end
    if prof == 4 then while #nivel > 4 do nivel[#nivel] = nil end end
    for _, m in ipairs(nivel) do local v, base = expandir(m, pool, soItens) if anota then anota(prof, m, v, base) end for _, x in ipairs(v) do x.base = base l[#l + 1] = x
      if prof < 3 then local ps = x.passos[#x.passos] if ps.tipo == "item" or ps.tipo == "ponto" then local pz = ps.tipo == "ponto" and peso(x) / max(0.01, peso(m)) or 1 local mexe = false
        for _, k in ipairs(EIXOS) do local a, b = x.r[k] or 0, (base[k] or 0) * (k == "total" and pz or 1) if math.abs(a - b) > 0.004 * max(1e-6, math.abs(b)) then mexe = true break end end
        if mexe then INERTE[ps.peca] = false elseif INERTE[ps.peca] == nil then INERTE[ps.peca] = true end end end
    end end
    local f nivel, f = escolher(l, vistos) frentes[prof] = { testadas = #l, frente = f, seguem = #nivel }
    for _, m in ipairs(l) do if #todos < 80 or m.r.total > todos[#todos].r.total then local id, ja = identidade(m), false for _, t in ipairs(todos) do if t.id == id then ja = true break end end
      if not ja then m.id = id todos[#todos + 1] = m table.sort(todos, function(a, b) return a.r.total > b.r.total end) if #todos > 80 then todos[#todos] = nil end end end end
    if #nivel == 0 then break end
  end
  return todos, frentes
end
local function abrir(classe, asc, e) -- palco limpo para uma habilidade
  I.P(nil, true) raros, ligados, lin = {}, {}, nil
  I.palco(classe, asc, e.arma, data.gems[e.id], e.suportes) daArma = nil
  local g = data.gems[e.id] if g.grantedEffect.fromItem then local s = {} for _, n in ipairs(e.suportes or {}) do s[#s + 1] = X.gemaPorNome(n) end daArma = { gema = g, suportes = s, arma = build.itemsTab.slots["Weapon 1"].selItemId } end
  return { itens = {}, nos = {}, passos = {} }
end
-- 1ª etapa: toda habilidade com toda arma, uma peça de cada vez. Guarda a melhor de cada tipo para escolher as partidas.
function M.triar(classe, asc, arqA, arqC, saida, parte)
  local i, n = parte:match("(%d+)/(%d+)") i, n = tonumber(i), tonumber(n)
  local C, out, cortes = X.ler(arqC), {}, {}
  for k, e in ipairs(X.habilidades(arqA, asc, true)) do if k % n == i then
    local t0 = os.clock()
    local ok, erro = pcall(function()
      local m = abrir(classe, asc, e) local pool = piscina(e, C)
      local l, base = expandir(m, pool)
      if base.total <= 0 then local algum for _, x in ipairs(l) do algum = algum or x.r.total > 0 end if not algum then cortes[#cortes + 1] = { gema = e.gema, arma = e.arma, motivo = "sem dano neste contexto, nem com uma peça a mais" } return end end
      local r = { gema = e.gema, id = e.id, arma = e.arma, tipo = e.tipo, tags = e.tags, suportes = e.suportes, sozinha = base, porTipo = {}, gatilhos = {}, contas = #l + 1 }
      table.sort(l, function(a, b) if a.r.total ~= b.r.total then return a.r.total > b.r.total end return identidade(a) < identidade(b) end)
      for _, x in ipairs(l) do local p = x.passos[1] if not r.porTipo[p.tipo] then r.porTipo[p.tipo] = { peca = p.peca, total = x.r.total } end if p.tipo == "gatilho" and not r.gatilhos[x.gatilho] then r.gatilhos[x.gatilho] = { disparada = x.disparada, total = x.r.total, disparo = x.r.disparo, porSegundo = x.r.porSegundo, energia = x.r.energia } end end
      r.melhor = l[1] and l[1].r.total or base.total
      out[#out + 1] = r
    end)
    if not ok then cortes[#cortes + 1] = { gema = e.gema, arma = e.arma, motivo = "erro na conta: " .. tostring(erro):sub(1, 200) } X.log("erro triar", e.gema, erro) end
    X.log("triada", e.gema, e.arma, floor(os.clock() - t0))
  end end
  X.gravar(saida, { triadas = out, cortes = cortes })
end
-- 2ª etapa: cada partida cresce até quatro peças. As partidas já vêm variadas (sozinha e com o melhor de cada gatilho).
function M.explorar(classe, asc, arqS, arqC, saida, parte)
  local i, n = parte:match("(%d+)/(%d+)") i, n = tonumber(i), tonumber(n)
  local S, C, out = X.ler(arqS).partidas, X.ler(arqC), {}
  for k, s in ipairs(S) do if k % n == i then
    local t0 = os.clock() contas = 0
    local ok, erro = pcall(function()
      local m = abrir(classe, asc, s) local pool = piscina(s, C) local comeco = { m }
      for _, g in ipairs(s.comGatilho or {}) do local c = copia(m) c.gatilho, c.disparada = g.gatilho, g.disparada c.passos[1] = { peca = g.gatilho .. " + " .. g.disparada, tipo = "partida" } comeco[#comeco + 1] = c end
      vestir(m) local solo = medida(I.calcular(nil), m)
      local melhores, frentes = subir(comeco, pool, 4)
      -- encadeamento: tira uma peça de cada vez, e mede cada uma sozinha. Peça que sozinha perde e no conjunto ganha é dependência de verdade.
      -- conferidas: as quatro maiores, mais a melhor com ponto que muda regra e a melhor com outro gatilho
      local ver = { unpack(melhores, 1, 4) } local function mais(f) for q = 5, #melhores do if f(melhores[q]) then ver[#ver + 1] = melhores[q] return end end end
      local function algum(f) for q = 1, min(4, #melhores) do if f(melhores[q]) then return true end end end
      local comPonto = function(x) return #x.nos > 0 end local outro = function(x) return x.gatilho ~= melhores[1].gatilho end
      if not algum(comPonto) then mais(comPonto) end if #melhores > 0 and not algum(outro) then mais(outro) end
      local top = {}
      for q = 1, #ver do local x = ver[q] local f = ficha(x) f.dependencias = {}
        local function sem(tira) local c = copia(x) tira(c) vestir(c) contas = contas + 1 return medida(I.calcular(nil), c).total end
        local function so(poe) local c = copia(m) poe(c) vestir(c) contas = contas + 1 return medida(I.calcular(nil), c).total end
        local function anota(nome, a, b) f.dependencias[#f.dependencias + 1] = { peca = nome, semEla = a / x.r.total, sozinha = solo.total > 0 and b / solo.total or nil, encadeada = b < solo.total * 1.005 and a < x.r.total * 0.97 or nil } end
        for j, u in ipairs(x.itens) do anota(u.nome, sem(function(c) table.remove(c.itens, j) end), so(function(c) c.itens = { u } end)) end
        for j, u in ipairs(x.nos) do anota(u.nome, sem(function(c) table.remove(c.nos, j) end), so(function(c) c.nos = { u } end)) end
        if x.gatilho then anota(x.gatilho .. " + " .. x.disparada, sem(function(c) c.gatilho, c.disparada = nil, nil end), so(function(c) c.gatilho, c.disparada = x.gatilho, x.disparada end)) end
        if x.linhagem then anota(x.linhagem, sem(function(c) c.linhagem = nil end), so(function(c) c.linhagem = x.linhagem end)) end
        vestir(x) f.conferido = medida(I.calcular(nil), x).total top[q] = f
      end
      out[#out + 1] = { gema = s.gema, id = s.id, arma = s.arma, tipo = s.tipo, suportes = s.suportes, entrou = s.entrou, sozinha = solo, melhores = top, etapas = frentes, contas = contas, segundos = floor(os.clock() - t0) }
    end)
    if not ok then out[#out + 1] = { gema = s.gema, id = s.id, arma = s.arma, erro = tostring(erro):sub(1, 300) } X.log("erro explorar", s.gema, erro) end
    X.log("explorada", s.gema, s.arma, floor(os.clock() - t0), contas)
  end end
  X.gravar(saida, { feitas = out })
end
-- Busca exaustiva num pedaço pequeno: todas as combinações de até três peças entre poucas, contra a busca em etapas com as mesmas peças.
function M.exaustivo(classe, asc, arqS, arqC, saida, qual, quantas)
  local s, C = X.ler(arqS).partidas[tonumber(qual)], X.ler(arqC) local q = tonumber(quantas) or 18
  local m = abrir(classe, asc, s) local g = s.comGatilho and s.comGatilho[1] if g then m.gatilho, m.disparada = g.gatilho, g.disparada end
  local pool = piscina(s, C) local l = expandir(m, pool, true)
  table.sort(l, function(a, b) if a.r.total ~= b.r.total then return a.r.total > b.r.total end return identidade(a) < identidade(b) end)
  -- metade são as melhores sozinhas; a outra metade vem espalhada pela lista inteira, inclusive do fim
  local pecas, vis = {}, {} local function poe(x) if x and not vis[x] then vis[x] = true pecas[#pecas + 1] = x end end
  for k = 1, floor(q / 2) do poe(l[k]) end for k = 1, q - #pecas do poe(l[floor(q / 2 + (#l - q / 2) * k / (q - floor(q / 2)))]) end
  local p2 = { itens = {}, nos = {}, linhagens = {}, gatilhos = {} } for _, x in ipairs(pecas) do if x.itens[1] then p2.itens[#p2.itens + 1] = x.itens[1] else p2.nos[#p2.nos + 1] = x.nos[1] end end
  local t0, melhor, n, lista = os.clock(), nil, 0, {}
  local tudo = {} for _, u in ipairs(p2.itens) do tudo[#tudo + 1] = { u = u } end for _, x in ipairs(p2.nos) do tudo[#tudo + 1] = { no = x } end
  local function testa(ix) local c = copia(m) local ocupa = {} for _, k in ipairs(ix) do local t = tudo[k] if t.u then local v = I.vaga(ocupa, t.u) if not v then return end ocupa[v] = true c.itens[#c.itens + 1] = t.u else c.nos[#c.nos + 1] = t.no end end
    vestir(c) local r = medida(I.calcular(nil), c) n = n + 1 c.r = r lista[#lista + 1] = c end
  for a = 1, #tudo do testa({ a }) for b = a + 1, #tudo do testa({ a, b }) for c = b + 1, #tudo do testa({ a, b, c }) end end end
  table.sort(lista, function(a, b) return a.r.total > b.r.total end) local tE = os.clock() - t0
  t0 = os.clock() contas = 0 local achou = subir({ m }, p2, 3, true) local tB, cB = os.clock() - t0, contas
  local posto = 0 vestir(achou[1]) local real = medida(I.calcular(nil), achou[1]).total for k, x in ipairs(lista) do if x.r.total > real * 1.0001 then posto = k end end
  X.gravar(saida, { gema = s.gema, arma = s.arma, gatilho = m.gatilho, pecas = #tudo, exaustiva = { combinacoes = n, segundos = tE, melhor = ficha(lista[1]) }, etapas = { contas = cB, segundos = tB, melhor = ficha(achou[1]), conferido = real }, perda = 1 - real / lista[1].r.total, posicao = posto + 1 })
end

-- Prova de limpeza: veste cada peça, tira, e o resultado tem de voltar ao mesmo número. Peça que deixa resto no estado estraga todas as contas seguintes.
function M.limpeza(classe, asc, arqS, arqC, saida, gema)
  local C, r = X.ler(arqC), { sujas = {}, testadas = 0 } local s for _, x in ipairs(X.ler(arqS).partidas) do if x.gema == gema then s = x break end end
  local m = abrir(classe, asc, s) local pool = piscina(s, C) vestir(m) local base = medida(I.calcular(nil), m).total r.base = base r.gema = gema
  local function prova(nome, c) local ok, e = pcall(vestir, c) local com = ok and medida(I.calcular(nil), c).total vestir(m) local v = medida(I.calcular(nil), m).total r.testadas = r.testadas + 1 if not ok or math.abs(v - base) > 0.002 * base then r.sujas[#r.sujas + 1] = { peca = nome, com = com, depois = v, erro = not ok and tostring(e) or nil } base = v end end
  for _, u in ipairs(pool.itens) do local c = copia(m) c.itens = { u } prova(u.slot .. " " .. u.nome, c) end
  for _, n in ipairs(pool.linhagens) do local c = copia(m) c.linhagem = n prova(n, c) end
  for _, g in ipairs(pool.gatilhos) do if g.magias[1] then local c = copia(m) c.gatilho, c.disparada = g.gatilho, g.magias[1] prova(g.gatilho, c) end end
  X.gravar(saida, r)
end

---------------------------------------------------------------- joias: raras em todo encaixe e a única que solta pontos da árvore
local function soquetes() local l = {} for id, n in pairs(build.spec.nodes) do if n.type == "Socket" and build.itemsTab.sockets[id] and not n.ascendancyName then l[#l + 1] = n end end table.sort(l, function(a, b) if (a.pathDist or 99) ~= (b.pathDist or 99) then return (a.pathDist or 99) < (b.pathDist or 99) end return a.id < b.id end) return l end
local function porNoEncaixe(id, raw) local it = new("Item"):Item(raw) if not it.base then return nil end it:BuildModList() build.itemsTab:AddItem(it, true) build.itemsTab.sockets[id]:SetSelItemId(it.id) return it end
M.porNoEncaixe = porNoEncaixe
-- joia rara boa e que existe à venda: três atributos em valor mediano (joia perfeita quase não aparece). Os atributos de joia têm tabela própria no jogo.
local MEDIANA, valorJoia = 0.6, nil
local function linhaMediana(m) return (m[1]:gsub("%((%-?[%d%.]+)%-(%-?[%d%.]+)%)", function(x, y) x, y = tonumber(x), tonumber(y) local v = x + (y - x) * MEDIANA return tostring(x == floor(x) and y == floor(y) and floor(v) or floor(v * 10 + 0.5) / 10) end)) end
local function serve(m, marca) for i, k in ipairs(m.weightKey or {}) do if k == marca or k == "jewel" or k == "default" then return (m.weightVal[i] or 0) > 0 end end return false end
local function rawJoia(cor, l) return table.concat({ "Rarity: RARE", "Grilo Topo", cor, "Item Level: 82", "Implicits: 0", table.concat(l, "\n") }, "\n") end
local function joiaRara(no, cor, marca, antes)
  local slot, l = "Jewel " .. no, {}
  for nome, m in pairs(data.itemMods.Jewel) do if type(m[1]) == "string" and not m[2] and (m.type == "Prefix" or m.type == "Suffix") and serve(m, marca) then
    local linha = linhaMediana(m) local ok, v = pcall(function() local it = new("Item"):Item(rawJoia(cor, { linha })) it:BuildModList() return I.nota(I.calcular({ repSlotName = slot, repItem = it })) - antes end)
    if ok and v > 0.002 then l[#l + 1] = { nome = nome, m = m, linha = linha, v = v } end end end
  table.sort(l, function(x, y) if x.v ~= y.v then return x.v > y.v end return x.nome < y.nome end)
  local linhas, n, g = {}, { Prefix = 0, Suffix = 0 }, {}
  for _, x in ipairs(l) do if #linhas < 3 and n[x.m.type] < 2 and not g[x.m.group] then linhas[#linhas + 1] = x.linha n[x.m.type] = n[x.m.type] + 1 g[x.m.group] = true end end
  if #linhas == 0 then return nil end
  local it = new("Item"):Item(rawJoia(cor, linhas)) it:BuildModList() return { raw = it.raw, cor = cor, linhas = linhas, ganho = I.nota(I.calcular({ repSlotName = slot, repItem = it })) - antes }
end
-- ensaio rápido: que joia sai para uma build pronta
function M.provaJoias(classe, asc, arq, saida) M.remontar(classe, asc, X.ler(arq)) local r = M.porJoias() local n = 0 for id, s in pairs(build.itemsTab.sockets) do if s.selItemId and s.selItemId > 0 then n = n + 1 end end r.encaixesComJoia = n X.gravar(saida, r) end
function M.joiasEmTodos(raw) for _, n in ipairs(soquetes()) do porNoEncaixe(n.id, (raw:gsub("Grilo Topo", "Grilo Joia " .. n.id))) end end
function M.porJoias()
  local s = soquetes() if #s == 0 then return nil end
  local r = { raras = {}, unicas = {} }
  -- a melhor joia rara de cada cor, medida num encaixe já ligado
  local a = s[1] local era = a.alloc a.alloc = true build.spec.allocNodes[a.id] = a I.reconstruir()
  local antes, cores = I.nota(I.calcular(nil)), {}
  for _, c in ipairs({ { "Ruby", "strjewel" }, { "Emerald", "dexjewel" }, { "Sapphire", "intjewel" } }) do local t = joiaRara(a.id, c[1], c[2], antes) if t then cores[#cores + 1] = t end end
  table.sort(cores, function(x, y) return x.ganho > y.ganho end)
  if not era then a.alloc = false build.spec.allocNodes[a.id] = nil end
  if not cores[1] then I.reconstruir() return r end
  -- Controlled Metamorphosis: pontos dentro do anel dispensam caminho. Mede cada notável uma vez e soma os melhores de cada anel.
  local livres = {}
  for name, u in pairs(main.uniqueDB.list) do if u.type == "Jewel" then local t = u.raw or "" livres[#livres + 1] = { nome = u.title or name, solta = t:find("can be Allocated without being connected") and true or false } end end
  table.sort(livres, function(x, y) return x.nome < y.nome end) r.unicasNoJogo = livres
  -- em todos: encaixe longe só conta quando a árvore chega perto, e quem chegou perto precisa ver que ele vale alguma coisa
  r.raw = cores[1].raw M.joiasEmTodos(r.raw)
  build.spec:BuildAllDependsAndPaths() I.reconstruir()
  r.raras = { cor = cores[1].cor, linhas = cores[1].linhas, ganho = cores[1].ganho }
  return r
end
-- depois da árvore pronta: vale trocar uma joia rara pela única que solta pontos? Mede em cada encaixe ligado, gastando os mesmos pontos.
function M.testarSolta(classe, asc, arq, saida)
  local m = X.ler(arq) M.remontar(classe, asc, m) local n0 = I.nota(I.calcular(nil)) local d0 = I.dps(I.calcular(nil))
  local r = { nota = n0, dps = d0, testes = {} }
  local base for nome, u in pairs(main.uniqueDB.list) do if u.type == "Jewel" and (u.title or nome):find("Controlled Metamorphosis") then base = u end end
  if not base then r.motivo = "a joia não existe nos dados" X.gravar(saida, r) return end
  local ganho = {} for id, n in pairs(build.spec.nodes) do if (n.type == "Notable") and not n.alloc and not n.ascendancyName then local o = I.calcular({ addNodes = { [n] = true } }) ganho[id] = I.nota(o) - n0 end end
  -- pontos da ponta que menos valem: são eles que pagam os novos
  local pontas = {} for id, n in pairs(build.spec.allocNodes) do if not n.ascendancyName and n.type ~= "ClassStart" and n.type ~= "Socket" and n.type ~= "Keystone" and #(n.depends or {}) <= 1 then local o = I.calcular({ removeNodes = { [n] = true } }) pontas[#pontas + 1] = { id = id, custo = n0 - I.nota(o) } end end
  table.sort(pontas, function(a, b) return a.custo < b.custo end)
  for id, n in pairs(build.spec.allocNodes) do if n.type == "Socket" and n.nodesInRadius then for ri, dentro in pairs(n.nodesInRadius) do
    local l = {} for nid in pairs(dentro) do if ganho[nid] and ganho[nid] > 0 then l[#l + 1] = { id = nid, g = ganho[nid], nome = build.spec.nodes[nid].dn } end end table.sort(l, function(a, b) return a.g > b.g end)
    local s, q, nomes = 0, 0, {} for k, x in ipairs(l) do local paga = pontas[k] and pontas[k].custo or 1e9 if x.g > paga then s = s + x.g - paga q = q + 1 nomes[#nomes + 1] = x.nome end end
    r.testes[#r.testes + 1] = { encaixe = id, anel = ri, troca = q, ganhoEstimado = s, pontos = nomes }
  end end end
  table.sort(r.testes, function(a, b) return a.ganhoEstimado > b.ganhoEstimado end) while #r.testes > 5 do r.testes[#r.testes] = nil end
  X.gravar(saida, r)
end
---------------------------------------------------------------- fechar as defesas: build pronta com resistência abaixo de 75 troca as peças raras até fechar. A combinação não muda
function M.fechar(classe, asc, arq, saida)
  local m = X.ler(arq) M.remontar(classe, asc, m) local o = I.calcular(nil)
  local function buraco(x) return max(0, 75 - (x.FireResist or 0)) + max(0, 75 - (x.ColdResist or 0)) + max(0, 75 - (x.LightningResist or 0)) end
  local b0, d0, e0 = buraco(o), I.dps(o), X.ehp(o)
  if b0 > 0 or X.faltaAtributos(o) > 0.01 then
    X.trocar({ nota = function(x) return I.nota(x) - 0.06 * buraco(x or {}) end })
    local it = X.itensTopo() local n = X.acertar() X.trocar({ nota = I.nota }) I.reconstruir() o = I.calcular(nil)
    local fecha = { faltavaAntes = b0, faltaAgora = buraco(o), dano = 100 * (I.dps(o) / d0 - 1), defesa = 100 * (X.ehp(o) / e0 - 1) }
    if buraco(o) < b0 and X.faltaAtributos(o) <= 0.01 and (o.SpiritUnreserved or 0) >= 0 then
      m.itens, m.atributos, m.finalAntes = it, n, m.final m.final = {} for k, v in pairs(m.finalAntes) do m.final[k] = v end
      m.final.dps, m.final.rajada, m.final.ehp, m.final.nota, m.final.falta, m.final.sustenta, m.final.espiritoLivre, m.final.vida, m.final.escudo = I.dps(o), I.bruto(o), X.ehp(o), I.nota(o), X.faltaAtributos(o), o.GriloSustenta, o.SpiritUnreserved, o.Life, o.EnergyShield
      m.final.res = { o.FireResist, o.ColdResist, o.LightningResist, o.ChaosResist }
    else fecha.recusado = true end
    m.fecho = fecha
  end
  X.gravar(saida, m)
end

---------------------------------------------------------------- alternar armas: a primeira mata o chefe, a segunda limpa grupos. Árvore, equipamento e atributos são os mesmos
function M.conjuntos(classe, asc, arq, arqA, saida)
  local m = X.ler(arq) M.remontar(classe, asc, m) local cfg = build.configTab.input
  local function comum() cfg.enemyIsBoss = "None" build.configTab:BuildModList() X.ligar.zerar() D.guardado = {} I.reconstruir() end
  local antes = cfg.enemyIsBoss local function modo(v) if v then comum() else cfg.enemyIsBoss = antes build.configTab:BuildModList() X.ligar.zerar() D.guardado = {} I.reconstruir() end end
  modo(true) local o1 = I.calcular(nil) local base = { dps = I.dps(o1), ehp = X.ehp(o1), falta = X.faltaAtributos(o1), req = { o1.ReqStr or 0, o1.ReqDex or 0, o1.ReqInt or 0 } }
  local usados = {} for _, n in ipairs(m.suportes or {}) do usados[n] = true end for _, n in ipairs(m.suportesDisparo or {}) do usados[n] = true end
  local por, l = {}, {} for _, e in ipairs(X.habilidades(arqA, asc, true)) do if (e.tags or ""):find("AoE") and e.gema ~= m.spec.gema and e.arma ~= m.spec.arma and e.tipo ~= "Minion" then local p = por[e.arma] or {} por[e.arma] = p if #p < 2 then p[#p + 1] = e l[#l + 1] = e end end end
  local r = { primeira = { gema = m.spec.gema, arma = m.spec.arma, limpa = base.dps }, testadas = {} }
  I.P(nil, true)
  for _, e in ipairs(l) do local ok, erro = pcall(function()
      local g = data.gems[e.id] X.limparArmas() I.kit(nil, true) X.equipar(X.itensArma(e.arma, X.nivelFim(), X.elementoTags(g.tagString), g.name))
      for _, it in ipairs((I.kitDe(e.arma, g.name) or {})) do if it.slot:find("Weapon") then X.equipar({ it }) end end
      if I.INCERTAS[g.name] then I.porAcertos(g.name, 1) end
      X.montar1(g, {}) X.melhorParte() local lista = build.skillsTab.socketGroupList for _, b in ipairs(m.efeitos or {}) do local gr = D.grupoDe(X.gemaPorNome(b.gema), b.nivelGema or 20) lista[#lista + 1] = gr build.skillsTab:ProcessSocketGroup(gr) end
      D.guardado = {} I.reconstruir() X.suportesGulosos(5, nil, usados) X.melhorParte() local o = I.calcular(nil) local s = {} for k, x in ipairs(X.grupo().gemList) do if k > 1 then s[#s + 1] = x.gemData.name end end
      r.testadas[#r.testadas + 1] = { gema = e.gema, arma = e.arma, limpa = I.dps(o), porAcerto = o.AverageDamage, velocidade = o.Speed, ehp = X.ehp(o), falta = X.faltaAtributos(o), espiritoLivre = o.SpiritUnreserved or 0, suportes = s }
    end) if not ok then X.log("erro conjunto", e.gema, erro) end end
  modo(false) table.sort(r.testadas, function(a, b) if a.limpa ~= b.limpa then return a.limpa > b.limpa end return a.gema < b.gema end)
  -- só serve a que funciona com os atributos que a build já tem: ponto de atributo e equipamento não mudam ao trocar de arma
  for _, x in ipairs(r.testadas) do if x.falta <= 0.01 and x.espiritoLivre >= 0 then r.segunda = x break end end
  r.ganho = r.segunda and r.segunda.limpa / max(1, base.dps) or nil r.vale = r.ganho and r.ganho >= 1.1 or false
  X.gravar(saida, r)
end

---------------------------------------------------------------- por quanto tempo o efeito da magia disparada fica no alvo
-- O Path of Building liga o efeito (Exposure, Decay...) o tempo inteiro, mesmo quando a magia sai uma vez a cada 20 segundos.
-- Aqui o dano da habilidade vira a média entre o alvo com o efeito e sem o efeito, pelo tempo que cada disparo cobre.
local function duracaoDoEfeito(d, nome)
  local g = X.gemaPorNome(nome) local s = g and g.grantedEffect.statSets and g.grantedEffect.statSets[1] local fixo = {}
  for _, c in ipairs(s and s.constantStats or {}) do fixo[c[1]] = c[2] end
  local mult = (fixo.base_skill_effect_duration or 0) > 0 and (d.Duration or 0) > 0 and d.Duration * 1000 / fixo.base_skill_effect_duration or 1
  if not (fixo.base_skill_effect_duration or fixo.base_secondary_skill_effect_duration) then return d.Duration or 0 end
  return ((fixo.base_skill_detonation_time or 0) + max(fixo.base_skill_effect_duration or 0, fixo.base_secondary_skill_effect_duration or 0) * mult) / 1000
end
function M.cobertura(o, d, porSegundo) -- devolve nil quando não há efeito a contar; I.dps e os números de "o" continuam os do efeito ligado
  local p = P() if not (p and p.grupo and d and porSegundo and porSegundo > 0) then return nil end
  local com, k = I.A0.dps(o), nil for q, x in ipairs(p.grupo.gemList) do if x.gemData and x.gemData.name == p.disparada then k = q end end if not k then return nil end
  local dura = duracaoDoEfeito(d, p.disparada)
  local function conta(liga) -- refaz a lista de base antes de limpar: sem isso os estados entram repetidos (Wither 5 virava 15)
    p.grupo.gemList[k].enabled = liga build.configTab:BuildModList() X.ligar.zerar() D.guardado = {} I.A0.reconstruir() build.mainSocketGroup = X.indiceGrupo() return I.A0.dps(I.A0.calcular(nil))
  end
  local sem, volta = conta(false), conta(true) I.reconstruir()
  local parte = dura > 0 and min(1, porSegundo * dura) or 1 return { dura = dura, porSegundo = porSegundo, parte = parte, com = com, sem = sem, volta = volta, vale = (com + (o.GriloPacote or 0)) / max(1, sem) - 1, fica = com > 0 and (sem + (com - sem) * parte) / com or 1 }
end
---------------------------------------------------------------- a ficha de combate: o que motor/luta.js precisa para simular a luta
function M.combate(classe, asc, arq, saida)
  local m = X.ler(arq) local o = M.remontar(classe, asc, m) local p, d = P(), nil if p and p.grupo then d = I.medirDisparo(nil) end
  local f = I.usoReal(o) local vel = (o.HitSpeed or o.Speed or 0) * f local v = (o.Speed or 0) * f if v <= 0 then v = 1 end
  local q = d and I.taxaReal(o, d) or 0
  local r = { classe = classe, asc = asc, spec = m.spec, invest = m.invest, dps = I.dps(o), rajada = I.bruto(o), habilidade = I.A0.dps(o), sustenta = o.GriloSustenta, conferido = m.final and m.final.dps,
    velocidade = v, custo = max(0, o.ManaPerSecondCost or 0) * f / v, custoVida = max(0, o.LifePerSecondCost or 0) * f / v, mana = o.ManaUnreserved or o.Mana, manaPorSegundo = o.ManaRegenRecovery or 0, manaPorUso = (o.ManaLeechGainRate or 0) * f / v, frasco = I.FRASCO,
    vida = o.Life, escudo = o.EnergyShield, ehp = X.ehp(o), armadura = o.Armour, evasao = o.Evasion, movimento = o.MovementSpeedMod, bloqueio = o.EffectiveBlockChance, res = { o.FireResist, o.ColdResist, o.LightningResist, o.ChaosResist }, regenVida = o.LifeRegenRecovery, recargaEscudo = o.EnergyShieldRecharge,
    canaliza = (o.ChannelTime or 0) > 0 and o.ChannelTime or nil, estagios = D.ESTAGIOS and D.ESTAGIOS[m.spec.gema] or nil, rajadaCondicional = o.GriloRajada, estados = {} }
  if X.ligar.atuais then r.estados = X.ligar.atuais() end
  local cob = d and M.cobertura(o, d, o.GriloDisparos or (d.SkillTriggerRate or 0) * q) or nil
  if cob then r.cobertura = cob if cob.sem < cob.com then local perde = r.habilidade * (1 - cob.fica) r.dpsEfeitoFixo = r.dps r.dps = r.dps - perde * (o.GriloSustenta or 1) r.rajada = r.rajada - perde r.habilidade = r.habilidade - perde end end
  if d and (d.SkillTriggerRate or 0) > 0 then
    local mult = (d.GriloBase or 0) > 0 and d.GriloPorEvento / d.GriloBase or 1 local fontes = {}
    if d.GriloFontes then for k, x in ipairs(d.GriloFontes) do if x[1] > 0 then fontes[#fontes + 1] = { nome = ({ "Shock", "Ignite", "Freeze" })[k], porUso = x[1] * f / v, energia = x[2] * mult } end end elseif d.GriloEventos then fontes[1] = { nome = "evento", porUso = d.GriloEventos * f / v, energia = d.GriloPorEvento } end
    r.gatilho = { nome = p.gatilho, disparada = p.disparada, fontes = fontes, custo = d.MaxEnergy, maximo = d.MaxEnergy, reembolso = d.GriloReembolso, meioCusto = d.GriloMeioCusto, guardaSobra = p.gatilho:find("Invocation") and true or false, capacidade = 500, recarga = d.TriggerRateCap and 1 / d.TriggerRateCap or nil,
      dano = (d.CombinedDPS or 0) > 0 and d.SkillTriggerRate > 0 and d.CombinedDPS / d.SkillTriggerRate or d.AverageDamage, custoMana = max(0, d.ManaCost or 0), taxaPob = d.SkillTriggerRate, taxa = d.SkillTriggerRate * q }
  end
  -- limpeza: monstro comum, sem ser chefe
  local cfg = build.configTab.input local antes = cfg.enemyIsBoss cfg.enemyIsBoss = "None" build.configTab:BuildModList() X.ligar.zerar() D.guardado = {} I.reconstruir()
  local c = I.calcular(nil) r.comum = { dps = I.dps(c), porAcerto = c.AverageDamage, velocidade = c.Speed, vida = data.monsterLifeTable[min(82, build.characterLevel)], area = c.AreaOfEffectRadius or c.AreaOfEffectRadiusMetres, projeteis = c.ProjectileCount, perfura = c.PierceCount, encadeia = c.ChainMax }
  cfg.enemyIsBoss = antes build.configTab:BuildModList()
  X.gravar(saida, r)
end
assert(loadfile("grilo-caminho.lua"))(X, M, I)
-- de onde vem um salto: compara a mesma habilidade sem e com o gatilho, estado por estado e número por número
function M.salto(classe, asc, arqA, arqC, saida, qual)
  local gema, arma, gat, disp = qual:match("([^|]+)|([^|]+)|([^|]+)|([^|]+)") local r = {}
  for _, e in ipairs(X.habilidades(arqA, asc, true)) do if e.gema == gema and e.arma == arma then
    local m = abrir(classe, asc, e)
    for k = 1, 2 do local c = copia(m) if k == 2 then c.gatilho, c.disparada = gat, disp end vestir(c) local o = I.calcular(nil)
      local f = { estados = X.ligar.nomes(), saida = {} } for n, v in pairs(o) do if type(v) == "number" or type(v) == "boolean" then f.saida[n] = v end end r[k] = f end
    vestir(m) r.sem = medida(I.calcular(nil), m) do local c = copia(m) c.gatilho, c.disparada = gat, disp vestir(c) r.com = medida(I.calcular(nil), c) end
    if qual:find("|so$") then break end
    -- e se a conta vier depois das outras peças?
    local C = X.ler(arqC) local pool = piscina(e, C) r.ordem = {}
    local function ver(nome) local c = copia(m) c.gatilho, c.disparada = gat, disp vestir(c) local o = I.calcular(nil) r.ordem[#r.ordem + 1] = { depois = nome, total = medida(o, c).total, cond = o.GriloCond } if not r.sujo and #r.ordem > 1 and r.ordem[#r.ordem].total > 1.5 * r.ordem[1].total then local f = {} for n, v in pairs(o) do if type(v) == "number" or type(v) == "boolean" then f[n] = v end end r.sujo = f end end
    ver("nada")
    for _, n0 in ipairs(pool.nos) do vestir(m) pcall(I.calcular, { addNodes = { [n0.no] = true } }) ver("ponto " .. n0.nome) end
    for _, t in ipairs(pool.gatilhos) do for _, mag in ipairs(t.magias) do local c = copia(m) c.gatilho, c.disparada = t.gatilho, mag local ok = pcall(function() vestir(c) I.calcular(nil) end) ver(t.gatilho .. "+" .. mag .. (ok and "" or " ERRO")) end end
    break end end
  X.gravar(saida, r)
end
