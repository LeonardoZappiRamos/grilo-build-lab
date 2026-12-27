-- Segunda via de descoberta: monta COMBINAÇÕES (habilidade que age + gatilho + magia disparada + item ou ponto que liga tudo) sem olhar a nota da campanha.
-- Nada aqui cita uma build pronta: as peças saem dos dados do jogo, e quem decide é a conta. Interação que a conta não prova vai para "a testar".
local X = ...
local D, A0 = X.DISPARO, X.antes
local M = {}
local floor, max, min = math.floor, math.max, math.min
-- Existem gemas de mesmo nome (a Spark de verdade e a que um item único dispara). A busca por nome tem de achar sempre a que a pessoa encaixa.
local PORNOME = {}
for id, g in pairs(data.gems) do
  local function peso(x) return ((x.Tier or 0) > 0 and 4 or 0) + (x.grantedEffect.fromItem and 0 or 2) + ((x.grantedEffect.skillTypes or {})[SkillType.Triggered] and 0 or 1) end
  if g.grantedEffect then
    g.id = g.id or id local a = PORNOME[g.name]
    if not a or peso(g) > peso(a) or (peso(g) == peso(a) and tostring(g.id) < tostring(a.id)) then PORNOME[g.name] = g end
  end
end
X.gemaPorNome = function(n) return PORNOME[n] end
local function achar(gr, nome) for i, s in ipairs(gr.displaySkillList or {}) do if s.activeEffect.grantedEffect.name == nome then return i, s end end end

---------------------------------------------------------------- o pacote que está sendo medido
local P -- { gatilho, disparada, suportes, itens = { slot = peça } }
local function grupoGatilho(p)
  local meta, mag = X.gemaPorNome(p.gatilho), X.gemaPorNome(p.disparada)
  local gr = { label = "Gatilho", enabled = true, set1 = true, set2 = true, set3 = true, mainActiveSkill = 1, gemList = { X.instancia(meta, 20, 20), X.instancia(mag, 20, 20) } }
  for _, n in ipairs(p.suportes or {}) do local s = X.gemaPorNome(n) gr.gemList[#gr.gemList + 1] = X.instancia(s, s.naturalMaxLevel or 1, 0) end
  return gr
end
local function indiceDe(gr) for i, x in ipairs(build.skillsTab.socketGroupList) do if x == gr then return i end end end
-- mede a magia disparada com a mesma árvore, os mesmos itens e o mesmo teste (override) da habilidade principal
local function medirDisparo(ov)
  local gr = P and P.grupo if not gr then return nil end
  local i = indiceDe(gr) if not i then return nil end
  local k = achar(gr, P.disparada) if not k then return nil end
  local a, b = build.mainSocketGroup, gr.mainActiveSkill
  build.mainSocketGroup, gr.mainActiveSkill = i, k
  local ok, o = pcall(X.ligar.calcular, build.calcsTab:GetMiscCalculator(), ov)
  build.mainSocketGroup, gr.mainActiveSkill = a, b
  if not ok then X.log("erro disparo", o) return nil end
  return o
end
M.medirDisparo = medirDisparo
local function valorDisparo(o)
  if not o or not o.SkillTriggerRate then return 0 end -- sem taxa de disparo o Path of Building mostra a magia usada à mão: não vale como dano disparado
  return (o.CombinedDPS or 0) > 0 and o.CombinedDPS or o.TotalDPS or 0
end


---------------------------------------------------------------- a régua: igual para pacote e referência
-- dano da habilidade que age + dano do que ela dispara. Sem pacote, é a conta de sempre.
-- O Path of Building conta cada estágio de uma habilidade carregada como um uso, e ignora recarga de armadilha e limite de um por alvo.
-- A energia vem do uso de verdade, então a taxa do disparo desce na mesma proporção. Nunca sobe.
local function usoReal(o)
  local nome = D.gema() local pob = o.HitSpeed or o.Speed or 0 if not nome or pob <= 0 then return 1 end
  local real = pob
  if D.CANAL[nome] and o.ChannelTime then real = GRILO_RITMO(nome, o) end
  local rec = D.recarga() if rec and rec > 0 then real = min(real, 1 / rec) end
  real = real * min(1, D.teto(o))
  local t = D.PARTES.T[nome] if t and t.max then real = min(real, t.max) end
  return min(1, max(0, real / pob))
end
-- quanto da taxa mostrada vale. Gatilho preso na própria recarga só perde o que a energia real não paga.
local function taxaReal(o, d)
  local f = usoReal(o) if f >= 1 or not (d and (d.SkillTriggerRate or 0) > 0) then return 1, f end
  local tx, teto = d.SkillTriggerRate, d.TriggerRateCap
  if teto and tx >= teto * 0.999 and (d.MaxEnergy or 0) > 0 then return min(1, min(d.EnergyPerSecond * f / d.MaxEnergy, (o.HitSpeed or o.Speed) * f) / tx), f end
  return f, f
end
local function calcular(ov)
  local o = A0.calcular(ov)
  if P and P.conta and o then o.GriloPacote = P.conta(ov, o) - A0.dps(o) return o end
  if P and P.grupo and o then
    local d = medirDisparo(ov) local q, f = taxaReal(o, d) local v = valorDisparo(d) * q
    o.GriloPacote, o.GriloDisparos, o.GriloEnergia, o.GriloEnergiaMax, o.GriloPorDisparo = v, d and d.SkillTriggerRate and d.SkillTriggerRate * q, d and d.EnergyPerSecond and d.EnergyPerSecond * f, d and d.MaxEnergy, d and d.AverageDamage
    if o.GriloRajada then o.GriloRajada = o.GriloRajada + v end
  end
  return o
end
-- FOCO: segunda largada da montagem. Durante a escolha, o dano da habilidade que age vale pouco e o do disparo vale inteiro; a medida final é sempre a de verdade.
local FOCO
local function dps(o) return A0.dps(o) * (FOCO and 0.1 or 1) + (o and o.GriloPacote or 0) end
local function nota(o) return A0.nota(o) - 3 * max(0, -(o and o.SpiritUnreserved or 0)) / 100 end -- gatilho sem Espírito não liga
local function anotar() local m = build.calcsTab.mainOutput if not (P and m) then return end if P.conta then m.GriloPacote = P.conta(nil, m) - A0.dps(m) elseif P.grupo then local d = medirDisparo(nil) m.GriloPacote = valorDisparo(d) * (taxaReal(m, d)) end end
local function reconstruir()
  A0.reconstruir()
  anotar()
end
local function montarGrupo(...)
  A0.montarGrupo(...)
  if P and P.criadora and not P.montando then
    P.grupo = { label = "Cria infusão", enabled = true, set1 = true, set2 = true, set3 = true, mainActiveSkill = 1, gemList = { X.instancia(P.criadora, X.nivelGema(P.criadora, build.characterLevel), 0) } }
    table.insert(build.skillsTab.socketGroupList, 2, P.grupo) build.skillsTab:ProcessSocketGroup(P.grupo) build.mainSocketGroup = X.indiceGrupo() reconstruir()
  end
  if P and P.gatilho then
    P.grupo = grupoGatilho(P) table.insert(build.skillsTab.socketGroupList, 2, P.grupo) build.skillsTab:ProcessSocketGroup(P.grupo)
    build.mainSocketGroup = X.indiceGrupo() reconstruir()
  end
end
-- item que faz parte da combinação não é trocado por outro que dê mais número sozinho
local function topoDoEspaco(slot, base) if P and P.itens and P.itens[slot] then return P.itens[slot] end return A0.topoDoEspaco(slot, base) end
local function melhorUnico(slot, atual, usados) if P and P.itens and P.itens[slot] then return nil end return A0.melhorUnico(slot, atual, usados) end
local corpo0 = D.corpo
local FORTE -- amuleto fictício, igual para todos: imita o dano do equipamento de topo enquanto se descobre
function D.corpo(...)
  local l = corpo0(...)
  for _, it in ipairs(l) do
    if P and P.itens and P.itens[it.slot] then it.raw, it.base = P.itens[it.slot].raw, P.itens[it.slot].base end
    if FORTE and it.slot == "Amulet" then it.raw = FORTE end
  end
  return l
end
X.trocar({ calcular = calcular, dps = dps, nota = nota, reconstruir = reconstruir, montarGrupo = montarGrupo, topoDoEspaco = topoDoEspaco, melhorUnico = melhorUnico })
local function forte() return X.rawItem("Grilo Contexto Forte", "Crimson Amulet", { "+12 to Level of all Skills", "500% increased Damage", "500% more Damage", "60% increased Skill Speed", "100% increased Critical Hit Chance", "150% increased Critical Damage Bonus", "+200 to Spirit", "+400 to all Attributes" }) end

-- Quantas batidas de um uso acham o mesmo alvo. O jogo não informa para projétil que anda solto: vale 1, e a faixa é medida no fim.
local ACERTOS = {}
local PART = D.PARTES.T
local function porAcertos(nome, n)
  local g = X.gemaPorNome(nome) if not g then return end
  ACERTOS[nome] = n
  local t = PART[nome] if t and t[1] and t[1].n then PART[nome] = { { s = t[1].s, n = 1 } } end
  for _, set in ipairs(g.grantedEffect.statSets or {}) do
    set.baseMods = set.baseMods or {}
    for i = #set.baseMods, 1, -1 do if set.baseMods[i].grilo then table.remove(set.baseMods, i) end end
    if n ~= 1 then local m = modLib.createMod("SkillData", "LIST", { key = "dpsMultiplier", value = n }) m.grilo = true table.insert(set.baseMods, m) end
  end
end
-- habilidade cuja quantidade de acertos é uma suposição nossa (n > 1 em grilo-partes.lua): no pacote vale 1, para a energia do gatilho não nascer inflada
local INCERTAS = {}
for nome, t in pairs(PART) do if #t == 1 and (t[1].n or 1) > 1 then INCERTAS[nome] = t[1].n end end

---------------------------------------------------------------- peças da combinação, lidas dos dados do jogo
local function gatilhos()
  local l = {}
  for _, g in pairs(PORNOME) do
    local st = g.grantedEffect and g.grantedEffect.skillTypes or {}
    if st[SkillType.Meta] and not g.grantedEffect.support and not g.name:find("DNT") then l[#l + 1] = g end
  end
  table.sort(l, function(a, b) return a.name < b.name end)
  return l
end
local function magias()
  local l = {}
  for _, g in pairs(PORNOME) do
    local ge = g.grantedEffect
    if ge and not ge.support and not ge.hidden and (g.Tier or 0) > 0 and (ge.skillTypes or {})[SkillType.Spell] and (ge.skillTypes or {})[SkillType.Triggerable] and (ge.skillTypes or {})[SkillType.Damage] and not g.name:find("DNT") then l[#l + 1] = g end
  end
  table.sort(l, function(a, b) return a.name < b.name end)
  return l
end
-- linha que muda uma regra do dano ou do estado causado (não a que só soma número)
local REGRAS = { "Converted to", "Contributes? to", "as Extra", "[Cc]an %a+ enemies as though", "Damage can", "Energy", "Trigger", "Infusion", "All Damage", "inflict", "Exposure", "additional time", "twice", "count as", "instead" }
local function itensDeRegra()
  local l, vistos = {}, {}
  for _, slot in ipairs({ "Ring 1", "Amulet", "Belt", "Gloves", "Boots", "Helmet", "Body Armour" }) do
    for _, u in ipairs(X.unicosDoEspaco(slot)) do if not vistos[u.nome] and u.nome ~= "Kalandra's Touch" then
      local txt = table.concat(X.linhasDoItem(u.item), "\n")
      for _, r in ipairs(REGRAS) do if txt:find(r) then vistos[u.nome] = true l[#l + 1] = { slot = slot, nome = u.nome, raw = u.item.raw, base = u.item.baseName, item = u.item, naoLidas = u.naoLidas } break end end
    end end
  end
  return l
end
local function comAscensao(asc) local l = {} for n in pairs(X.nosDaAscensao(asc)) do l[#l + 1] = n end table.sort(l, function(a, b) return a.id < b.id end) for _, n in ipairs(l) do n.alloc = true build.spec.allocNodes[n.id] = n end end
local function palco(classe, asc, arma, g, sup)
  X.preparar(classe, asc, X.nivelFim()) comAscensao(asc)
  X.limparArmas() X.equipar(X.itensArma(arma, X.nivelFim(), X.elementoTags(g.tagString), g.name))
  local s = {} for _, n in ipairs(sup or {}) do s[#s + 1] = X.gemaPorNome(n) end
  if INCERTAS[g.name] and not ACERTOS[g.name] then porAcertos(g.name, 1) end
  montarGrupo(g, 20, s) X.melhorParte()
end

-- 1) o que cada gatilho aceita e quanto a magia rende por energia gasta. Gatilho que a conta não sabe calcular fica registrado, não some.
function M.cargas(classe, asc, saida)
  FORTE = forte()
  local base = X.gemaPorNome("Spark")
  P = nil palco(classe, asc, "staff", base)
  local r, lista = { gatilhos = {}, incertos = {} }, build.skillsTab.socketGroupList
  for _, t in ipairs(gatilhos()) do
    local cargas, viu = {}, nil
    for _, mg in ipairs(magias()) do
      local gr = grupoGatilho({ gatilho = t.name, disparada = mg.name })
      lista[2] = gr
      local ok, e = pcall(function()
        build.skillsTab:ProcessSocketGroup(gr) A0.reconstruir()
        local _, s = achar(gr, mg.name)
        if s and s.triggeredBy then viu = viu or s.infoMessage or "sem taxa no cálculo"
          P = { gatilho = t.name, disparada = mg.name, grupo = gr } local d = medirDisparo(nil) P = nil
          if d and d.MaxEnergy then cargas[#cargas + 1] = { gema = mg.name, dano = d.AverageDamage or 0, energia = d.MaxEnergy, rende = (d.AverageDamage or 0) / d.MaxEnergy } elseif d then viu = s.infoMessage or viu end
        end
      end)
      P = nil if not ok then X.log("erro carga", t.name, mg.name, e) end
    end
    lista[2] = nil
    table.sort(cargas, function(a, b) return a.rende > b.rende end)
    if #cargas > 0 then r.gatilhos[#r.gatilhos + 1] = { gatilho = t.name, cargas = cargas } else r.incertos[#r.incertos + 1] = { gatilho = t.name, motivo = viu or "não dispara magia de dano nesta conta", texto = t.grantedEffect.description } end
    X.log("gatilho", t.name, #cargas, viu)
  end
  X.gravar(saida, r)
end
---------------------------------------------------------------- 2) a varredura: habilidade que age x gatilho x item de regra
-- Magia que só funciona com cadáver, alvo quase morto ou gastando um estado: o gatilho não garante a condição. Fica registrada, não disputa.
local function condicao(g)
  local ok, m = X.ehDano(g) local d, t = g.grantedEffect.description or "", g.tagString or ""
  if D.soQuaseMorto(g.id) then return "só explode alvo quase morto" end
  if d:find("[Cc]orpse") or (not ok and m == "cadaver") then return "precisa de cadáver" end
  if t:find("Conditional") then return "só sai com uma condição no alvo ou em você" end
  if d:find("when enemies touch") then return "só acerta se o inimigo encostar" end
  if d:find("^Consume") or d:find("[Cc]onsum%a+ [^%.]-Curse") or d:find("[Dd]etonat%a* [^%.]-Curse") or d:find("[Cc]urse[^%.]-[Dd]etonat") or d:find("Dealing enough damage to the enemy") then return "gasta ou espera um estado do alvo" end
end
M.condicao = condicao
local function valendo(cargas) local l = {} for _, c in ipairs(cargas) do if not condicao(X.gemaPorNome(c.gema)) then l[#l + 1] = c end end return l end
-- na varredura a magia disparada não pode ter recarga própria: ela travaria a taxa e esconderia o item que gera mais energia. A conta funda testa todas depois.
local function semRecarga(cargas) for _, c in ipairs(cargas) do local ge = X.gemaPorNome(c.gema).grantedEffect local lv = ge.levels[20] or ge.levels[1] if not (lv and lv.cooldown) then return c end end return cargas[1] end
local function porPacote(t, mag) -- troca só o grupo do gatilho, com a habilidade principal e o resto da build no lugar
  local lista = build.skillsTab.socketGroupList
  if P and P.grupo then for k = #lista, 1, -1 do if lista[k] == P.grupo then table.remove(lista, k) end end end
  P = t and { gatilho = t, disparada = mag, itens = P and P.itens, suportes = {} } or nil
  if P then P.grupo = grupoGatilho(P) table.insert(lista, 2, P.grupo) build.skillsTab:ProcessSocketGroup(P.grupo) end
  build.mainSocketGroup = X.indiceGrupo() reconstruir() build.mainSocketGroup = X.indiceGrupo()
end
function M.varrer(classe, asc, arqA, arqC, saida, parte)
  FORTE = forte()
  local i, n = parte:match("(%d+)/(%d+)") i, n = tonumber(i), tonumber(n)
  local C, regra, out, cortes = X.ler(arqC), itensDeRegra(), {}, {}
  local todas = X.habilidades(arqA, asc, true)
  for k, e in ipairs(todas) do if k % n == i then
    local t0 = os.clock()
    local ok, erro = pcall(function()
      local g = data.gems[e.id]
      P = nil palco(classe, asc, e.arma, g, e.suportes)
      local o0 = calcular(nil) local base = dps(o0)
      if base <= 0 then cortes[#cortes + 1] = { gema = e.gema, arma = e.arma, motivo = "sem dano neste contexto" } return end
      local semGatilho = {} for _, u in ipairs(regra) do local v = dps(calcular({ repSlotName = u.slot, repItem = u.item })) semGatilho[u.nome] = v end
      local melhorItem, mv for u, v in pairs(semGatilho) do if not mv or v > mv or v == mv and u < melhorItem then melhorItem, mv = u, v end end
      local r = { gema = e.gema, id = e.id, arma = e.arma, tags = e.tags, suportes = e.suportes, sozinha = base, sozinhaComItem = mv, itemSozinha = melhorItem, pacotes = {}, acertosSupostos = INCERTAS[e.gema] and 1 or nil }
      for _, t in ipairs(C.gatilhos) do
        local c = t.gatilho ~= "Cast on Dodge" and semRecarga(valendo(t.cargas)) -- a conta supõe rolar sem parar: vai para a lista a testar
        if c then
          porPacote(t.gatilho, c.gema)
          local o = calcular(nil)
          local l = { { item = "", total = dps(o), disparo = o.GriloPacote, porSegundo = o.GriloDisparos, energia = o.GriloEnergia } }
          for _, u in ipairs(regra) do
            local x = calcular({ repSlotName = u.slot, repItem = u.item }) local v = dps(x)
            l[#l + 1] = { item = u.nome, slot = u.slot, total = v, disparo = x.GriloPacote, porSegundo = x.GriloDisparos, energia = x.GriloEnergia, junto = v - semGatilho[u.nome] - (l[1].total - base) }
          end
          local todos = {} for _, x in ipairs(l) do todos[#todos + 1] = { x.item, floor(x.total), floor(x.disparo or 0), floor(100 * (x.energia or 0)) / 100 } end
          local s = l[1] table.sort(l, function(a, b) if a.total ~= b.total then return a.total > b.total end return a.item < b.item end)
          local top = {} for q = 1, min(6, #l) do top[q] = l[q] end
          -- o item que mais destrava o disparo (e não só o que mais soma) também segue: é ele que costuma ser a chave da combinação
          table.sort(l, function(a, b) if (a.disparo or 0) ~= (b.disparo or 0) then return (a.disparo or 0) > (b.disparo or 0) end return a.item < b.item end)
          for q = 1, min(4, #l) do local tem for _, x in ipairs(top) do if x == l[q] then tem = true end end if not tem then top[#top + 1] = l[q] end end
          r.pacotes[#r.pacotes + 1] = { gatilho = t.gatilho, disparada = c.gema, semItem = s, itens = top, todos = todos }
        end
      end
      out[#out + 1] = r
    end)
    if not ok then cortes[#cortes + 1] = { gema = e.gema, arma = e.arma, motivo = "erro na conta: " .. tostring(erro):sub(1, 200) } X.log("erro varrer", e.gema, erro) end
    X.log("varrida", e.gema, e.arma, floor(os.clock() - t0))
  end end
  X.gravar(saida, { varridas = out, cortes = cortes, itensDeRegra = #regra, total = #todas })
end
---------------------------------------------------------------- 3) cada semente a fundo: todas as magias que o gatilho aceita e o segundo item que ajuda
local function itemDe(regra, nome) for _, u in ipairs(regra) do if u.nome == nome then return u end end end
local function pinos(regra, nomes) local t for _, n in ipairs(nomes or {}) do local u = n ~= "" and itemDe(regra, n) if u then t = t or {} t[u.slot] = { slot = u.slot, raw = u.raw, base = u.base, unico = u.nome, linhas = X.linhasDoItem(u.item), naoLidas = u.naoLidas, tipo = u.item.base.type, sub = u.item.base.subType } end end return t end
function M.fundo(classe, asc, arqS, arqC, saida, parte)
  FORTE = forte()
  local i, n = parte:match("(%d+)/(%d+)") i, n = tonumber(i), tonumber(n)
  local S, C, regra, out = X.ler(arqS), X.ler(arqC), itensDeRegra(), {}
  for k, s in ipairs(S.sementes) do if k % n == i then
    local ok, erro = pcall(function()
      local g = data.gems[s.id]
      P = { itens = pinos(regra, { s.item }) } palco(classe, asc, s.arma, g, s.suportes)
      local cargas for _, t in ipairs(C.gatilhos) do if t.gatilho == s.gatilho then cargas = valendo(t.cargas) end end
      local l = {}
      for _, c in ipairs(cargas) do
        porPacote(s.gatilho, c.gema) local o = calcular(nil)
        l[#l + 1] = { disparada = c.gema, total = dps(o), disparo = o.GriloPacote, porSegundo = o.GriloDisparos, energiaPorSegundo = o.GriloEnergia, energia = o.GriloEnergiaMax }
      end
      table.sort(l, function(a, b) if a.total ~= b.total then return a.total > b.total end return a.disparada < b.disparada end)
      for q = 1, min(3, #l) do
        porPacote(s.gatilho, l[q].disparada)
        local m, mv
        for _, u in ipairs(regra) do if not (P.itens and P.itens[u.slot]) then
          local v = dps(calcular({ repSlotName = u.slot, repItem = u.item })) if not mv or v > mv or v == mv and u.nome < m then m, mv = u.nome, v end
        end end
        l[q].segundo, l[q].totalComSegundo = m, mv
      end
      out[#out + 1] = { semente = s, magias = l }
    end)
    if not ok then out[#out + 1] = { semente = s, erro = tostring(erro):sub(1, 300) } X.log("erro fundo", s.gema, erro) end
  end end
  X.gravar(saida, { feitas = out })
end

---------------------------------------------------------------- 4) a montagem completa. Pacote e referência passam pelos mesmos passos
local function compativel(s) local gr = P.grupo for _, a in ipairs(gr.displaySkillList or {}) do if calcLib.canGrantedEffectSupportActiveSkill(s.grantedEffect, a) then return true end end return false end
local function usadosPrincipal() local t = {} for k, x in ipairs(X.grupo().gemList) do if k > 1 then t[x.gemData.name] = true end end return t end
local function suportesDisparo(n, maxNivel) -- cada suporte só pode estar numa habilidade da build
  local gr, us, fam = P.grupo, usadosPrincipal(), {}
  while #gr.gemList > (P.base or 2) do table.remove(gr.gemList) end P.suportes = {}
  reconstruir()
  for _ = 1, n do
    local base, m, mv = nota(calcular(nil))
    for _, s in ipairs(X.SUPORTES) do if (not maxNivel or X.nivelDoTier(s) <= maxNivel) and not us[s.name] and not D.repete(fam, s) and compativel(s) then
      gr.gemList[#gr.gemList + 1] = X.instancia(s, s.naturalMaxLevel or 1, 0) local v = nota(calcular(nil)) gr.gemList[#gr.gemList] = nil
      if v > base + 1e-4 and (not mv or v > mv) then m, mv = s, v end
    end end
    if not m then break end
    gr.gemList[#gr.gemList + 1] = X.instancia(m, m.naturalMaxLevel or 1, 0) D.marca(fam, m) P.suportes[#P.suportes + 1] = m.name
  end
  reconstruir()
end
-- suporte que impede o estado de que o gatilho vive (Elemental Focus proíbe choque, gelo e fogo) não entra na habilidade que o alimenta
local function matam(gatilho)
  local g, t = gatilho and X.gemaPorNome(gatilho), {} if not g then return t end
  local d = g.grantedEffect.description or "" if not (d:find("Shock") or d:find("Freeze") or d:find("Ignite")) then return t end
  for _, s in ipairs(X.SUPORTES) do local x = s.grantedEffect.description or "" if x:find("[Cc]annot [Ii]nflict") or x:find("unable to [Ii]nflict") or x:find("cost of being unable to") or x:find("[Pp]revent[^%.]-[Ii]nflict[^%.]-Ailment") then t[s.name] = true end end
  return t
end
M.matam = matam
local function proibePrincipal() local t = matam(P and P.gatilho) for _, n in ipairs(P and P.suportes or {}) do t[n] = true end return t end
local function resumo(rotulo)
  local o = calcular(nil)
  local r = { fase = rotulo, dps = dps(o), habilidade = A0.dps(o), disparo = o.GriloPacote or 0, disparosPorSegundo = o.GriloDisparos, energiaPorSegundo = o.GriloEnergia, energiaPorDisparo = o.GriloEnergiaMax, danoPorDisparo = o.GriloPorDisparo,
    ehp = X.ehp(o), nota = nota(o), choque = o.ShockChance, queima = o.IgniteChancePerHit, gelo = o.FreezeBuildupAvg, velocidade = o.Speed, critico = o.CritChance, espirito = o.Spirit, espiritoLivre = o.SpiritUnreserved, falta = X.faltaAtributos(o),
    manaPorSegundo = o.ManaPerSecondCost, manaCusto = o.ManaCost, manaRecupera = o.ManaRegenRecovery or o.ManaRegen, mana = o.Mana, vida = o.Life, escudo = o.EnergyShield, res = { o.FireResist, o.ColdResist, o.LightningResist, o.ChaosResist } }
  X.log("medida", rotulo, floor(r.dps), "disparo", floor(r.disparo), "por s", r.disparosPorSegundo, "ehp", floor(r.ehp), "nota", r.nota, "falta", r.falta, "esp", r.espiritoLivre)
  return r
end
local function guardar() -- fotografia da build para voltar ao melhor ponto
  local g = {} for k, x in ipairs(X.grupo().gemList) do g[k] = x end
  local eq = {} for nome, sl in pairs(build.itemsTab.slots) do eq[nome] = sl.selItemId end
  return { spec = build.spec:CreateUndoState(), gemas = g, disparo = P and P.grupo and { unpack(P.grupo.gemList) }, sup = P and P.suportes, itens = eq, lista = { unpack(build.skillsTab.socketGroupList) }, parte = X.grupo().mainActiveSkill }
end
local function voltar(e)
  build.spec:RestoreUndoState(e.spec) build.spec:BuildAllDependsAndPaths()
  local gl = X.grupo().gemList for k = #gl, 1, -1 do gl[k] = nil end for k, x in ipairs(e.gemas) do gl[k] = x end
  if e.disparo then local d = P.grupo.gemList for k = #d, 1, -1 do d[k] = nil end for k, x in ipairs(e.disparo) do d[k] = x end P.suportes = e.sup end
  for nome, id in pairs(e.itens) do build.itemsTab.slots[nome]:SetSelItemId(id) end
  local sg = build.skillsTab.socketGroupList for k = #sg, 1, -1 do sg[k] = nil end for k, x in ipairs(e.lista) do sg[k] = x end
  X.grupo().mainActiveSkill = e.parte build.mainSocketGroup = X.indiceGrupo() reconstruir()
end
local function semEfeitos() local l = build.skillsTab.socketGroupList for k = #l, 1, -1 do if l[k] ~= X.grupo() and not (P and l[k] == P.grupo) and not l[k].source then table.remove(l, k) end end D.refazer1() end
local refazer0 = D.refazer1
function D.refazer1() refazer0() anotar() end
D.calcular = A0.calcular -- a soma das partes de uma habilidade não leva o disparo junto

-- spec: { nome, gema, id, arma, suportes, gatilho, disparada, itens = { nomes }, acertos }. invest: "entrada" (itens modelo), "medio" (melhores raros) ou "avancado" (melhor item em cada peça)
function M.montar(classe, asc, arqSpec, qual, invest, saida)
  local spec, regra, t0 = X.ler(arqSpec)[tonumber(qual)], itensDeRegra(), os.clock()
  X.vida1(false) local ob = X.obriga() for k in pairs(ob) do ob[k] = nil end
  local g, pontos, r = data.gems[spec.id], X.pontosNoNivel(X.nivelFim()), { spec = spec, invest = invest, fases = {} }
  if spec.acertos then porAcertos(spec.gema, spec.acertos) elseif INCERTAS[spec.gema] then porAcertos(spec.gema, 1) end
  FORTE = invest ~= "entrada" and forte() or nil
  FOCO = spec.foco == "disparo" and spec.gatilho and true or nil
  P = { gatilho = spec.gatilho, disparada = spec.disparada, itens = pinos(regra, spec.itens), suportes = {} } if not spec.gatilho and not P.itens then P = nil end
  X.preparar(classe, asc, X.nivelFim()) X.limparArmas() X.equipar(X.itensArma(spec.arma, X.nivelFim(), X.elementoTags(g.tagString), g.name))
  local s = {} for _, n in ipairs(spec.suportes or {}) do s[#s + 1] = X.gemaPorNome(n) end
  montarGrupo(g, 20, s) X.melhorParte()
  local ordemAsc, ordem = {}, {}
  local function fase(n) r.fases[#r.fases + 1] = resumo(n) r.fases[#r.fases].segundos = floor(os.clock() - t0) return r.fases[#r.fases] end
  local function gemas() X.suportesGulosos(5, nil, proibePrincipal()) X.melhorParte() if P and P.grupo then suportesDisparo(5) end end
  if P and P.grupo then suportesDisparo(2) end
  X.arvoreGulosa(8, asc, ordemAsc) X.arvoreGulosa(pontos, nil, ordem) gemas()
  ordemAsc, ordem = X.revisar(asc, pontos, ordemAsc, ordem) gemas() fase("árvore")
  local itens
  if invest ~= "entrada" then
    local vestir = invest == "avancado" and X.itensTopo or X.itensTopoRaros -- "medio": os melhores raros, e de único só o que faz parte da combinação
    FORTE = nil -- sai o amuleto fictício: daqui em diante só item que existe
    for _, it in ipairs(D.corpo(classe, asc, X.nivelFim())) do if it.slot == "Amulet" then X.equipar({ it }) end end reconstruir()
    X.acertar() itens = vestir() gemas() X.acertar() fase("itens de topo")
    local e0, n0 = guardar(), nota(calcular(nil))
    -- com o equipamento de verdade no corpo, a árvore é refeita do zero: o que valia com item comum pode não valer mais
    for id, n in pairs(build.spec.allocNodes) do if n.type ~= "ClassStart" and n.type ~= "AscendClassStart" then n.alloc = false build.spec.allocNodes[id] = nil end end
    build.spec:BuildAllDependsAndPaths() reconstruir()
    local oa, od = {}, {} X.arvoreGulosa(8, asc, oa) X.arvoreGulosa(pontos, nil, od) gemas()
    oa, od = X.revisar(asc, pontos, oa, od) X.acertar() gemas() X.acertar()
    local it2 = vestir() gemas() X.acertar() fase("árvore refeita com os itens")
    if nota(calcular(nil)) > n0 then ordemAsc, ordem, itens = oa, od, it2 r.arvoreRefeita = true else voltar(e0) end
  end
  if FOCO then FOCO = nil reconstruir() end -- acabou a escolha: daqui em diante só a medida real
  X.acertar()
  local ef, at, falta = D.efeitos(3) r.efeitos = {} for _, b in ipairs(ef or {}) do r.efeitos[#r.efeitos + 1] = { gema = b.gema, espirito = b.espirito, nivelGema = b.nivelGema } end
  r.final = fase("com efeitos e maldições")
  local nomes = {} for k, x in ipairs(X.grupo().gemList) do if k > 1 then nomes[#nomes + 1] = x.gemData.name end end
  r.suportes, r.suportesDisparo, r.itens, r.ordem, r.ordemAsc, r.atributos = nomes, P and P.suportes, itens, ordem, ordemAsc, at
  r.principal, r.ascensaoNos = X.nosAlocados(false), X.nosAlocados(true)
  -- o que cada parte vale: tira uma de cada vez, com o resto da build no lugar
  r.isolado = {}
  local cheio = r.final.dps
  if P and P.grupo then
    local gr = P.grupo gr.enabled = false reconstruir() local o = A0.calcular(nil) r.isolado.semGatilho = A0.dps(o) gr.enabled = true reconstruir()
  end
  if P and P.itens then r.isolado.semItem = {}
    for slot, it in pairs(P.itens) do
      local raro do local pin = P.itens P.itens = nil local ok, x = pcall(A0.topoDoEspaco, slot, slot:find("Ring") and "Sapphire Ring" or slot == "Amulet" and "Stellar Amulet" or it.base) P.itens = pin raro = ok and x end
      if raro then local o = calcular({ repSlotName = slot, repItem = new("Item"):Item(raro.raw) }) r.isolado.semItem[#r.isolado.semItem + 1] = { item = it.unico, slot = slot, dps = dps(o), disparo = o.GriloPacote, porSegundo = o.GriloDisparos, ehp = X.ehp(o) } end
    end
  end
  -- quanto o resultado depende de quantas batidas acham o alvo
  if INCERTAS[spec.gema] and not spec.acertos then r.sensibilidade = {}
    for _, n in ipairs({ 1, 2 }) do porAcertos(spec.gema, n) D.guardado = {} reconstruir() local o = calcular(nil) r.sensibilidade[#r.sensibilidade + 1] = { acertos = n, dps = dps(o), habilidade = A0.dps(o), disparo = o.GriloPacote, porSegundo = o.GriloDisparos } end
    porAcertos(spec.gema, 1) D.guardado = {} reconstruir()
  end
  -- monstros comuns: o alvo deixa de ser o chefe
  do local cfg = build.configTab.input local antes = cfg.enemyIsBoss
    cfg.enemyIsBoss = "None" build.configTab:BuildModList() X.ligar.zerar() D.guardado = {} reconstruir()
    local o = calcular(nil) local nv = min(82, build.characterLevel) local vidaM = data.monsterLifeTable[nv]
    r.comuns = { dps = dps(o), habilidade = A0.dps(o), disparo = o.GriloPacote, porSegundo = o.GriloDisparos, vidaDoMonstro = vidaM, porAcerto = o.AverageDamage, velocidade = o.Speed }
    cfg.enemyIsBoss = antes build.configTab:BuildModList() X.ligar.zerar() D.guardado = {} reconstruir()
  end
  r.segundos = floor(os.clock() - t0)
  X.gravar(saida, r)
end
---------------------------------------------------------------- 5) campanha: uma habilidade deixa a infusão, a outra gasta
local function estat(g, nome) for _, set in ipairs(g.grantedEffect.statSets or {}) do for _, c in ipairs(set.constantStats or {}) do if c[1] == nome then return c[2] end end end end
local function porNivel(g, nome, nv) -- valor de um atributo que cresce com o nível da gema
  for _, set in ipairs(g.grantedEffect.statSets or {}) do for k, s in ipairs(set.stats or {}) do if s == nome then local l = set.levels[nv] return l and l[k] end end end
end
local function infusoes()
  local cria, gasta = {}, {}
  for _, g in pairs(PORNOME) do local d = g.grantedEffect.description or "" if not g.grantedEffect.support and (g.Tier or 0) > 0 then
    local e = d:match("leaves behind an? (%a+) Infusion") or d:match("leaving behind an? (%a+) Infusion") if e then cria[#cria + 1] = { g = g, el = e, porque = condicao(g) } end
    e = d:match("Consumes an? (%a+) Infusion if possible") if e and X.ehDano(g) then
      local set for _, p in ipairs(PART[g.name] or {}) do if p.taxa == D.PARTES.FREQ.INFUSAO then set = p.s end end
      for k, s in ipairs(g.grantedEffect.statSets or {}) do if not set and (s.label or ""):find("Infused") or s.label == "Beam" then set = k end end
      gasta[#gasta + 1] = { g = g, el = e, set = set }
    end
  end end
  local function o(a, b) return a.g.name < b.g.name end table.sort(cria, o) table.sort(gasta, o)
  return cria, gasta
end
local function cru(ov, set) local gi = X.grupo().gemList[1] local a, b = gi.statSet, gi.statSetCalcs if set then GRILO_PARTE(gi, set) end local ok, o = pcall(X.ligar.calcular, build.calcsTab:GetMiscCalculator(), ov) gi.statSet, gi.statSetCalcs = a, b return ok and o or {} end
local function golpe(o) return (o.AverageDamage or 0) end
-- volta completa: cria a infusão, gasta com o próximo uso e repete a habilidade principal até a próxima. Tempos saem do cálculo; nada sai de graça.
local function volta(g, set, cria, nv)
  local parte = PART[g.name] or { { s = 1 } }
  local rajada = porNivel(g, "blazing_cluster_maximum_number_of_projectiles_allowed", nv) -- junta vários e solta de uma vez
  local espera, sobe = (estat(g, "base_skill_effect_duration") or 0) / 1000, (estat(g, "ember_fusillade_damage_+%_final_per_ember_fired") or 0) / 100
  local raios = cria and (estat(cria, "orb_of_storms_maximum_number_of_hits") or 1) or 0
  local solo = cria and estat(cria, "base_skill_detonation_time") or 0
  local det = {}
  return function(ov)
    local n = cru(ov, parte[1].s) local vel = n.Speed or 0 if vel <= 0 then return 0 end
    local tc, tm, dm = 1 / vel, 0, 0
    if cria then local o = P.criaMede(ov) tm = (o.Speed or 0) > 0 and 1 / o.Speed or 1 dm = golpe(o) end
    local gi = cria and golpe(cru(ov, set)) or 0
    local total, T
    if rajada then
      local cresce = rajada * (1 + sobe * (rajada - 1) / 2)
      T = rajada * tc + max(espera * (n.DurationMod or 1), tm)
      total = golpe(n) * cresce + (cria and gi * cresce + dm * min(raios, rajada + floor(T / 4)) or 0)
      det = { usos = rajada, tempo = T, criadora = dm * min(raios, rajada + floor(T / 4)) / T, infusao = gi * cresce / T, base = golpe(n) * cresce / T }
    else
      local k = max(1, math.ceil((max(solo / 1000, raios > 1 and raios * tc or 0) - tm) / tc)) -- usos entre uma infusão e outra
      T = tm + k * tc
      local d = golpe(n) * (parte[1].n or 1) total = d * (k - 1) + max(d, gi * (parte[1].n or 1)) + dm * max(1, min(raios, k + 1))
      if not cria then T, total = tc, d end
      det = { usos = k, tempo = T, criadora = dm * max(1, min(raios, k + 1)) / T }
    end
    return total / T
  end, function() return det end
end
function M.campanha(classe, asc, arqSpec, qual, nivel, saida)
  local spec, L = X.ler(arqSpec)[tonumber(qual)], tonumber(nivel)
  X.nivelFim(L) X.vida1(false)
  local g, cria = data.gems[spec.id] or X.gemaPorNome(spec.gema), spec.criadora and X.gemaPorNome(spec.criadora)
  local abre = max(X.nivelDoTier(g), cria and X.nivelDoTier(cria) or 1)
  if abre > L then X.gravar(saida, { spec = spec, nivel = L, fechada = abre }) return end
  if INCERTAS[g.name] then porAcertos(g.name, 1) end
  local nv, detalhe = X.nivelGema(g, L) P = nil
  X.preparar(classe, asc, L) X.limparArmas() X.equipar(X.itensArma(spec.arma, L, X.elementoTags(g.tagString), g.name))
  if cria or spec.volta then
    local _, gasta = infusoes() local set for _, x in ipairs(gasta) do if x.g == g then set = x.set end end
    P = { criadora = cria, base = 1, suportes = {} }
    P.criaMede = function(ov) local i = indiceDe(P.grupo) if not i then return {} end local a = build.mainSocketGroup build.mainSocketGroup = i local ok, o = pcall(X.ligar.calcular, build.calcsTab:GetMiscCalculator(), ov) build.mainSocketGroup = a return ok and o or {} end
    A0.montarGrupo(g, nv, {})
    if cria then montarGrupo(g, nv, {}) end
    P.conta, detalhe = volta(g, set, cria, nv) reconstruir()
  else montarGrupo(g, nv, {}) X.melhorParte() end
  local n = X.soquetes(L)
  local function gemas() X.suportesGulosos(n, L, proibePrincipal()) if not (P and P.conta) then X.melhorParte() end if P and P.grupo then suportesDisparo(n, L) end end
  gemas()
  local oa, od = {}, {}
  if X.ascNoNivel(L) > 0 then X.arvoreGulosa(X.ascNoNivel(L), asc, oa) end X.arvoreGulosa(X.pontosNoNivel(L), nil, od) gemas() X.acertar()
  local r = resumo("nível " .. L) calcular(nil)
  local nomes = {} for k, x in ipairs(X.grupo().gemList) do if k > 1 then nomes[#nomes + 1] = x.gemData.name end end
  r.spec, r.nivel, r.suportes, r.suportesDisparo, r.volta = spec, L, nomes, P and P.suportes, detalhe and detalhe()
  X.gravar(saida, r)
end
function M.pares(saida) -- todos os pares cria/gasta do jogo, para qualquer classe
  if not (build and build.spec) then newBuild() end
  local cria, gasta = infusoes() local l, incertos = {}, {}
  for _, c in ipairs(cria) do if c.porque then incertos[#incertos + 1] = { criadora = c.g.name, elemento = c.el, motivo = c.porque } else
    for _, x in ipairs(gasta) do if x.el == c.el then
      if x.set then l[#l + 1] = { criadora = c.g.name, gema = x.g.name, id = x.g.id, elemento = c.el, abre = max(X.nivelDoTier(c.g), X.nivelDoTier(x.g)) } else incertos[#incertos + 1] = { criadora = c.g.name, gema = x.g.name, motivo = "a conta não separa a parte com infusão" } end
    end end end end
  X.gravar(saida, { pares = l, incertos = incertos })
end
function M.sonda(classe, asc, arma, gema, meta, mag, item)
  FORTE = forte() local regra = itensDeRegra()
  P = { gatilho = meta, disparada = mag, itens = pinos(regra, { item or "" }) } palco(classe, asc, arma, X.gemaPorNome(gema))
  local t = os.clock() local o for _ = 1, 10 do o = calcular(nil) end t = (os.clock() - t) / 10
  print("R", gema, item, "dps", floor(dps(o)), "sem", floor(A0.dps(o)), "disparos", o.GriloDisparos, "energia/s", o.GriloEnergia, "max", o.GriloEnergiaMax, "uso real", usoReal(o), "choque", o.ShockChance, "queima", o.IgniteChancePerHit, "gelo", o.FreezeBuildupAvg, "s por conta", t)
end
function M.regras(saida) -- o que a via considera regra, condição e suporte proibido: para teste e auditoria
  if not (build and build.spec) then newBuild() end
  local r = { condicoes = {}, matam = {}, itens = {}, slots = {}, incertas = INCERTAS }
  for _, g in ipairs(magias()) do local c = condicao(g) if c then r.condicoes[g.name] = c end end
  for _, g in ipairs(gatilhos()) do local l = {} for n in pairs(matam(g.name)) do l[#l + 1] = n end table.sort(l) if #l > 0 then r.matam[g.name] = l end end
  for _, u in ipairs(itensDeRegra()) do r.itens[#r.itens + 1] = u.nome r.slots[#r.slots + 1] = { nome = u.nome, slot = u.slot } end
  X.gravar(saida, r)
end
return M
