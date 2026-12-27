-- PQP: Affinities. "Grants Greater Vitae Affinity" não dá nada sozinha: ela solta um bônus por cada peça EQUIPADA que tenha um atributo com a etiqueta dela (Life, Fire...),
-- na ordem da lista: 1 peça = o primeiro bônus, 2 peças = os dois primeiros. O Path of Building instalado não conhece essas linhas e as conta como zero.
-- Aqui a contagem é refeita em toda conta, com as peças daquela conta: trocar um anel com vida por um sem vida pode derrubar um degrau, e a comparação enxerga isso.
-- Dados: dados/afinidades.json (scripts/gerar-afinidades.mjs, fonte PoE2DB). Conferido com um personagem público: a vida fecha igual à do site.
-- Limites: joia, frasco e charm não contam como peça equipada; runa e encantamento só contam se o arquivo trouxer a etiqueta; bônus para lacaio pode chegar tarde na conta dele.
return function(calcs, D)
  local A, porItem, lidos = { lista = D.lista }, setmetatable({}, { __mode = "k" }), {}
  -- só para peça sem etiqueta nenhuma (as criadas pelo app ou coladas): o próprio texto da linha
  local PELO_TEXTO = { life = { "Life" }, mana = { "Mana" }, energy_shield = { "Energy Shield" }, armour = { "Armour" }, evasion = { "Evasion" }, resistance = { "Resistance" }, fire = { "Fire" }, cold = { "Cold" }, lightning = { "Lightning" }, chaos = { "Chaos" }, physical = { "Physical" }, minion = { "Minion", "Companion" }, critical = { "Critical" }, speed = { "Speed" }, aura = { "Aura" }, attack = { "Attack" }, caster = { "Spell", "Cast Speed" }, ailment = { "Ailment", "Poison", "Bleeding", "Ignite", "Shock", "Chill", "Freeze" }, curse = { "Curse" } }
  local TIPO = { ["Body Armour"] = 1, Helmet = 1, Gloves = 1, Boots = 1, Shield = 1, Focus = 1, Quiver = 1, Belt = 1, Ring = 1, Amulet = 1, Buckler = 1, Sceptre = 1 }
  local function ficha(it)
    local f = porItem[it] if f and f.n == #(it.explicitModLines or {}) then return f end
    f = { n = #(it.explicitModLines or {}), dao = {}, tags = {} }
    local alguma, cruas = false, {}
    for _, k in ipairs({ "enchantModLines", "runeModLines", "implicitModLines", "explicitModLines" }) do for _, m in ipairs(it[k] or {}) do
      local nome = (m.line or ""):match("Grants (%a+ %a+ Affinity)") if nome and D.lista[nome] then f.dao[#f.dao + 1] = nome end
      for _, t in ipairs(m.modTags or {}) do f.tags[t] = true alguma = true end
      if not m.enchant and not m.rune and k ~= "enchantModLines" and k ~= "runeModLines" then cruas[#cruas + 1] = m.line or "" end
    end end
    if not alguma then for t, l in pairs(PELO_TEXTO) do for _, p in ipairs(l) do for _, c in ipairs(cruas) do if c:find(p) then f.tags[t] = true end end end end end
    f.peca = it.base and (it.base.weapon ~= nil or TIPO[it.type] ~= nil) or false
    porItem[it] = f return f
  end
  local function mods(l) local c = lidos[l] if c == nil then local m, resto = modLib.parseMod(l) c = m and not resto and m or false lidos[l] = c end return c end
  -- { nome, etiqueta, pecas, linhas = { { texto, conta } } } de cada Affinity em uso
  function A.usa(itens)
    local n, r, visto = {}, {}, {}
    for _, it in pairs(itens) do if not visto[it] then visto[it] = true local f = ficha(it) if f.peca then for t in pairs(f.tags) do n[t] = (n[t] or 0) + 1 end end end end
    for it in pairs(visto) do for _, nome in ipairs(ficha(it).dao) do local a, q = D.lista[nome], 0 q = n[a.etiqueta] or 0
      local x = { nome = nome, etiqueta = a.etiqueta, pecas = q, linhas = {}, total = #a.efeitos }
      for i = 1, math.min(q, #a.efeitos) do x.linhas[i] = { texto = a.efeitos[i], conta = mods(a.efeitos[i]) and true or false } end
      r[#r + 1] = x end end
    table.sort(r, function(p, q) return p.nome < q.nome end)
    return r
  end
  -- A única peça do jogo que dá Affinity. O Path of Building instalado não a tem na lista de únicos. Cada exemplar vem com uma de cada degrau (Lesser, Moderate, Greater):
  -- cada degrau é escolhido medindo todas as opções dele nesta build, já com os outros degraus. medir(item) devolve a nota.
  A.JOIA, A.DEGRAUS = "Pale Sovereign's Demand", { "Greater", "Moderate", "Lesser" }
  function A.joia(medir)
    local function fazer(e)
      local l = { "Rarity: UNIQUE", A.JOIA, "Diamond", "Limited to: 1", "Implicits: 0" }
      for i = #A.DEGRAUS, 1, -1 do if e[A.DEGRAUS[i]] then l[#l + 1] = "Grants " .. e[A.DEGRAUS[i]] end end
      local it = new("Item"):Item(table.concat(l, "\n")) if not it.base then return nil end it:BuildModList() return it
    end
    local nomes = {} for n in pairs(D.lista) do nomes[#nomes + 1] = n end table.sort(nomes)
    local e, v0 = {}, nil
    for _, volta in ipairs({ 1, 2 }) do for _, g in ipairs(A.DEGRAUS) do if volta == 1 or g ~= "Lesser" then
      local melhor, mv
      for _, n in ipairs(nomes) do if n:find("^" .. g .. " ") and (volta == 1 or n ~= e[g]) then
        local x = {} for k, v in pairs(e) do x[k] = v end x[g] = n
        local ok, v = pcall(medir, fazer(x)) if ok and v and (not mv or v > mv + 1e-6) then melhor, mv = n, v end
      end end
      if melhor and (volta == 1 or mv > v0 + 1e-6) then e[g], v0 = melhor, mv end
    end end end
    return fazer(e), e, fazer
  end
  if calcs.griloAfinidades then calcs.griloAfinidades = A return A end
  calcs.griloAfinidades = A
  local antes, fundo, feito = calcs.initEnv, 0, {}
  function calcs.initEnv(...)
    if fundo == 0 then feito = {} end
    fundo = fundo + 1
    local r = { pcall(antes, ...) }
    fundo = fundo - 1
    if not r[1] then error(r[2], 0) end
    local env = r[2]
    if env and not feito[env] then feito[env] = true
      for _, a in ipairs(calcs.griloAfinidades.usa(env.player and env.player.itemList or {})) do for _, l in ipairs(a.linhas) do if l.conta then for _, m in ipairs(mods(l.texto)) do env.modDB:AddMod(modLib.setSource(m, "Item:Affinity:" .. a.nome)) end end end end
    end
    return unpack(r, 2, 10)
  end
  return A
end
