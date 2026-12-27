-- PQP: que outra habilidade rende mais ao lado da sua? Nada aqui é escrito por nome: cada habilidade do jogo que a pessoa consegue usar entra na
-- build de verdade, uma de cada vez, e a conta diz o que mudou. Assim aparece quem COLHE o que a sua já aplica (um totem que dispara mais
-- quanto mais danos de caos o alvo tiver) e não só quem dá um bônus (maldição, aura).
-- O dano da parceira só é somado quando ela age sozinha (totem, lacaio, armadilha) ou deixa um dano no alvo que continua enquanto você usa a sua.
-- Golpe ou magia que ocupa a sua mão não soma: você faria um ou o outro.
return function(X, T) -- T = { ATORES, itemNoSlot, medirMain, suportesDe }
  local P, ATORES = {}, T.ATORES
  local max, floor = math.max, math.floor
  local function r1(x) return floor(x * 10 + 0.5) / 10 end
  local lista = function() return build.skillsTab.socketGroupList end
  local function por(gr) local l = lista() l[#l + 1] = gr build.skillsTab:ProcessSocketGroup(gr) end
  local function tirar(gr) local l = lista() for k = #l, 1, -1 do if l[k] == gr then table.remove(l, k) end end end
  local function numero(o)
    local function de(x) return (x.CombinedDPS or 0) > 0 and x.CombinedDPS or x.TotalDPS or 0 end
    local v = de(o) if o.Minion then v = max(v, de(o.Minion)) end
    return v ~= v and 0 or v
  end
  -- O que a habilidade causa sozinha, do jeito que o Path of Building conta (sem estimativa do app). Uma gema pode criar mais de uma parte: vale a que bate.
  -- continua = só a parte que fica no alvo (dano ao longo do tempo), sem o golpe.
  function P.propria(gr)
    local l, i = lista() for k, g in ipairs(l) do if g == gr then i = k end end if not i then return 0, 0 end
    local antes, total, continua, dura, parte = build.mainSocketGroup, 0, 0, 0, nil
    build.mainSocketGroup = i
    for k = 1, max(1, #(gr.displaySkillList or {})) do
      gr.mainActiveSkill = k X.reconstruir()
      local o = build.calcsTab.mainOutput or {} local v = numero(o)
      if v > total then total, parte = v, k end
      if (o.TotalDotDPS or 0) > continua then continua, dura = o.TotalDotDPS, o.Duration or 0 end
    end
    gr.mainActiveSkill = nil build.mainSocketGroup = antes X.reconstruir()
    return total, continua, dura, parte
  end
  local SOZINHO = { totem = true, lacaio = true, armadilha = true }
  -- Quanto da parceira entra na soma, e por quê.
  -- Canalizar prende a pessoa: esse dano não continua enquanto ela usa a outra.
  function P.conta(ator, total, continua, canaliza) if SOZINHO[ator] then return total, "sozinha" end if continua > 0 and not canaliza and continua >= 0.5 * total then return continua, "continua" end return 0, nil end
  function P.vale(ator, gr, x) local t, c = P.propria(gr) return (P.conta(ator, t, c, x and x.ge.skillTypes and x.ge.skillTypes[SkillType.Channel])) end
  -- O texto diz que precisa de algo que não está sempre lá: vai como aviso, não é escondido.
  local COND = { { "^[^%.]*[Cc]orpse", "precisa de cadáver" }, { "Remnant", "precisa de Remnant" }, { "[Cc]harge", "depende de carga" }, { "drains? your Mana", "gasta mana sem parar" }, { "Skewer a Skeleton", "precisa de um esqueleto seu" }, { "is Frozen", "precisa congelar o alvo" }, { "Glory", "precisa de Glory" }, { "Combo", "precisa de Combo" }, { "Darkness", "precisa de Darkness" } }
  function P.condicoes(d) local t = {} for _, c in ipairs(COND) do if (d or ""):find(c[1]) then t[#t + 1] = c[2] end end
    if #t == 0 and (d or ""):find("[Cc]onsum") then t[1] = "gasta alguma coisa para funcionar" end return t end -- cadáver só conta se a primeira frase, o que a habilidade faz, já fala dele
  function P.nivel(g, L, o)
    local n for i, lv in ipairs(g.grantedEffect.levels or {}) do if i <= 20 and (lv.levelRequirement or 0) <= L then
      local ok = true for _, a in ipairs({ "Str", "Dex", "Int" }) do local q = g["req" .. a] or 0 if q > 0 and calcLib.getGemStatRequirement(i, q, false) > (o[a] or 0) + 0.01 then ok = false end end
      if ok then n = i end
    end end
    return n
  end
  function P.achar(c) -- c = { L, nSup, proibido(gema) }
    local o0 = X.calcular(nil) local d0, e0, esp0, f0 = X.dps(o0), X.ehp(o0), o0.SpiritUnreserved or 0, X.faltaAtributos(o0)
    if d0 <= 0 then return nil end
    local tem, minhas = {}, {}
    for i, gr in ipairs(lista()) do if gr.enabled ~= false then for _, x in ipairs(ATORES.ativas(gr)) do if x.g.gemData and x.g.enabled ~= false then tem[x.g.gemData.name] = true minhas[#minhas + 1] = { gr = gr, x = x, i = i } end end end end
    local r = { dano = d0, usa = {}, lista = {} }
    -- o que cada uma das que a pessoa já usa rende: tira e mede
    for _, m in ipairs(minhas) do if m.i ~= build.mainSocketGroup and not m.gr.source then
      m.gr.enabled = false X.reconstruir() local o = X.calcular(nil) m.gr.enabled = true X.reconstruir()
      r.usa[#r.usa + 1] = { gema = m.x.g.gemData.name, tags = m.x.g.gemData.tagString, dano = r1(100 * (d0 / max(1, X.dps(o)) - 1)), defesa = r1(100 * (e0 / max(1, X.ehp(o)) - 1)) }
    end end
    local cands = {}
    for _, g in pairs(data.gems) do local ge = g.grantedEffect
      if ge and not ge.support and (g.Tier or 0) > 0 and not tem[g.name] and not (g.name or ""):find("{") and not (g.tagString or ""):find("Meta") and not c.proibido(g) then cands[#cands + 1] = g end
    end
    table.sort(cands, function(a, b) return a.name < b.name end)
    local total = #cands
    do -- quem não pode render nada nesta build não gasta tempo: arma que ela não usa, ou golpe da própria pessoa que não deixa nada no alvo nem dá efeito
      local arma, l = {}, {} for _, s in ipairs({ "Weapon 1", "Weapon 2", "Weapon 1 Swap", "Weapon 2 Swap" }) do local it = T.itemNoSlot(s) if it then arma[it.type or ""] = true if it.base and it.base.type then arma[it.base.type] = true end end end
      for _, g in ipairs(cands) do local ty, ge = g.grantedEffect.skillTypes or {}, g.grantedEffect
        local usa = not ge.weaponTypes for w in pairs(ge.weaponTypes or {}) do if arma[w] then usa = true end end
        local faz = false for _, k in ipairs({ "DamageOverTime", "Duration", "Buff", "Aura", "AppliesCurse", "Mark", "Warcry", "Persistent", "HasReservation", "CreatesMinion", "SummonsTotem", "ThrowsTrap", "Trapped" }) do if SkillType[k] and ty[SkillType[k]] then faz = true end end
        if usa and (faz or SOZINHO[ATORES.ator(g)]) then l[#l + 1] = g end
      end
      cands = l
    end
    local function testar(g, base, extra) -- base = o que já rendia; extra = parceira já escolhida, medida junto
      local n = P.nivel(g, c.L, o0) if not n then return end
      local gr = { enabled = true, enableGlobal1 = true, enableGlobal2 = true, label = "", gemList = { X.instancia(g, n, 0) } }
      local ok, f = pcall(function()
        por(gr) X.reconstruir()
        local o = X.calcular(nil)
        if (o.SpiritUnreserved or 0) < math.min(0, esp0) or X.faltaAtributos(o) > f0 + 0.01 then return end
        local x = ATORES.ativas(gr)[1] local ator = x and x.ator or "jogador"
        local f = { g = g, gr = gr, n = n, ator = ator, x = x, d = X.dps(o), e = X.ehp(o) }
        local total, cont, dura, parte = 0, 0, 0, nil
        if SOZINHO[ator] or ATORES.causaDano(x and x.ge, SkillType) then total, cont, dura, parte = P.propria(gr) end
        f.propria, f.porque = P.conta(ator, total, cont, x and x.ge.skillTypes and x.ge.skillTypes[SkillType.Channel]) f.dura, f.parte = dura, parte
        f.extra = extra and P.vale(extra.ator, extra.gr, extra.x) or 0
        f.soma = f.d + f.propria + f.extra
        return f
      end)
      tirar(gr) X.reconstruir()
      if not ok then X.log("parceira falhou", g.name, tostring(f)) return end
      if f and f.soma > 1.03 * base then return f end
    end
    local function ficha(f, base) return { gema = f.g.name, id = f.g.id, tags = f.g.tagString, nivel = f.n, ator = f.ator, porque = f.porque, dura = f.dura > 0 and r1(f.dura) or nil, espalha = (f.g.grantedEffect.description or ""):find("dies.-spread") and true or nil, ganho = r1(100 * (f.soma / base - 1)), naPrincipal = r1(100 * (f.d / d0 - 1)), propria = floor(f.propria),
      condicoes = P.condicoes((f.g.grantedEffect.description or "")), texto = f.g.grantedEffect.description, sustenta = {} } end
    local function melhores(base, extra, filtro)
      local l = {} for _, g in ipairs(cands) do if not filtro or filtro(g) then local f = testar(g, base, extra) if f then l[#l + 1] = f end end end
      table.sort(l, function(a, b) if a.soma ~= b.soma then return a.soma > b.soma end return a.g.name < b.g.name end)
      return l
    end
    local l = melhores(d0)
    -- Liga e desliga: a parceira vive do que as suas habilidades aplicam? Desliga cada uma das suas e mede a parceira de novo.
    local function elos(f, t)
      if f.propria <= 0 then return end
      por(f.gr) X.reconstruir()
      for _, m in ipairs(minhas) do if not m.gr.source then
        m.gr.enabled = false X.reconstruir() local v = P.vale(f.ator, f.gr, f.x) m.gr.enabled = true X.reconstruir()
        if v < 0.97 * f.propria then t.sustenta[#t.sustenta + 1] = { gema = m.x.g.gemData.name, some = r1(100 * (1 - v / f.propria)) } end
      end end
      tirar(f.gr) X.reconstruir()
      table.sort(t.sustenta, function(a, b) if a.some ~= b.some then return a.some > b.some end return a.gema < b.gema end)
    end
    for k, f in ipairs(l) do if k <= 8 then local t = ficha(f, d0) elos(f, t) f.t = t end end
    -- Primeiro quem não depende de condição (cadáver, carga). Dentro disso, quem trabalha junto com a sua (o elo foi medido), depois quem só soma dano ao lado dela.
    local junto = {} for k, f in ipairs(l) do if f.t then f.t.junto = (#f.t.sustenta > 0 or f.t.naPrincipal >= 3) and true or false f.t.livre = #f.t.condicoes == 0 junto[#junto + 1] = f end end
    table.sort(junto, function(a, b) if a.t.livre ~= b.t.livre then return a.t.livre end if a.t.junto ~= b.t.junto then return a.t.junto end if a.soma ~= b.soma then return a.soma > b.soma end return a.g.name < b.g.name end)
    for k, f in ipairs(junto) do if k <= 8 then r.lista[#r.lista + 1] = f.t end end
    -- A melhor que age sozinha ganha suportes e uma segunda volta: quem mais alimenta as duas juntas?
    local top for _, f in ipairs(junto) do if not top and f.porque == "sozinha" and #f.t.sustenta > 0 then top = f end end
    if top and c.nSup > 0 then
      por(top.gr) X.reconstruir()
      local escolhidos, v0 = {}, P.vale(top.ator, top.gr, top.x)
      for _ = 1, c.nSup do
        local melhor, mv
        for _, s in ipairs(c.suportes) do if not escolhidos[s.name] and not c.meusSup[s.name] then
          local a = top.gr.displaySkillList and top.gr.displaySkillList[top.parte or 1]
          if a and calcLib.canGrantedEffectSupportActiveSkill(s.grantedEffect, a) then
            local q = X.instancia(s, 1, 0) top.gr.gemList[#top.gr.gemList + 1] = q build.skillsTab:ProcessSocketGroup(top.gr)
            build.mainSocketGroup, top.gr.mainActiveSkill = #lista(), top.parte X.reconstruir()
            local v = numero(build.calcsTab.mainOutput or {})
            if v > 1.02 * (mv or v0) and X.faltaAtributos(build.calcsTab.mainOutput) <= f0 + 0.01 then melhor, mv = s, v end
            table.remove(top.gr.gemList) build.skillsTab:ProcessSocketGroup(top.gr)
          end
        end end
        if not melhor then break end
        escolhidos[melhor.name] = true escolhidos[#escolhidos + 1] = melhor.name v0 = mv
        top.gr.gemList[#top.gr.gemList + 1] = X.instancia(melhor, 1, 0) build.skillsTab:ProcessSocketGroup(top.gr) X.reconstruir()
      end
      build.mainSocketGroup, top.gr.mainActiveSkill = c.principal, nil X.reconstruir()
      local o = X.calcular(nil) local base = X.dps(o) + P.vale(top.ator, top.gr, top.x)
      top.t.suportes, top.t.comSuportes, top.t.ganhoComSuportes = {}, floor(v0), r1(100 * (base / d0 - 1))
      for _, n in ipairs(escolhidos) do top.t.suportes[#top.t.suportes + 1] = n end
      -- segunda volta só com quem deixa algo no alvo ou enfraquece o alvo; o resto já foi medido na primeira
      tem[top.g.name] = true
      local alimenta = melhores(base, top, function(g) local ty = g.grantedEffect.skillTypes or {} return g ~= top.g and (ty[SkillType.DamageOverTime] or ty[SkillType.Duration] or (g.tagString or ""):find("Curse")) and true or false end)
      top.t.alimentam = {}
      for k, f in ipairs(alimenta) do if k <= 5 then top.t.alimentam[#top.t.alimentam + 1] = { gema = f.g.name, id = f.g.id, tags = f.g.tagString, nivel = f.n, ganho = r1(100 * (f.soma / base - 1)), condicoes = P.condicoes(f.g.grantedEffect.description) } end end
      tirar(top.gr)
    end
    build.mainSocketGroup = c.principal X.reconstruir()
    for _, u in ipairs(r.usa) do for _, m in ipairs(minhas) do if m.x.g.gemData.name == u.gema and (m.x.ge.description or ""):find("dies.-spread") then u.espalha = true end end end
    r.testadas, r.jogo = #cands, total
    return r
  end
  return P
end
