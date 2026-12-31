-- PQP: inventário do que o motor conhece, por identificador. Só lê os dados; não abre o Path of Building nem calcula nada (uns 5 s, 300 MB).
-- Uso, em pob/: luajit grilo-cobertura.lua SAIDA.jsonl      Um registro por regra; scripts/gerar-cobertura.mjs junta com o resto e conta.
local saida = assert(io.open(arg[1], "wb"))
local function j(v)
  local t = type(v)
  if t == "string" then return '"' .. v:gsub('[%c"\\]', function(c) return ("\\u%04x"):format(c:byte()) end) .. '"' end
  if t == "number" or t == "boolean" then return tostring(v) end
  if t ~= "table" then return "null" end
  if #v > 0 or next(v) == nil then local r = {} for i = 1, #v do r[i] = j(v[i]) end return "[" .. table.concat(r, ",") .. "]" end
  local ks, r = {}, {} for k in pairs(v) do ks[#ks + 1] = tostring(k) end table.sort(ks) for _, k in ipairs(ks) do r[#r + 1] = j(k) .. ":" .. j(v[k]) end return "{" .. table.concat(r, ",") .. "}"
end
local function grava(r) saida:write(j(r), "\n") end
local function ordenado(t) local ks = {} for k in pairs(t) do ks[#ks + 1] = k end table.sort(ks, function(a, b) return tostring(a) < tostring(b) end) local i = 0 return function() i = i + 1 return ks[i], t[ks[i]] end end

-- 1) leitura: a linha já traduzida pelo Path of Building. Com faixa de valores, vale o molde da mesma frase.
local cache = dofile("Data/ModCache.lua")
local function molde(l) return (l:gsub("%(%-?[%d%.]+%-%-?[%d%.]+%)", "#"):gsub("%d+%.?%d*", "#"):gsub("[%+%-]#", "#"):gsub("%s+", " "):gsub("^ ", ""):gsub(" $", "")) end
local moldes = {}
for l, v in pairs(cache) do local m = molde(l) local x = moldes[m] if not x or (v[1] and not v[2] and not (x[1] and not x[2])) then moldes[m] = v end end
-- 2) cálculo: quem consome o modificador. Nomes montados aos pedaços ("Lightning" .. "Min") contam como indiretos.
local corpo = {} for _, f in ipairs({ "CalcActiveSkill", "CalcBreakdown", "CalcDefence", "CalcMirages", "CalcOffence", "CalcPerform", "CalcSections", "CalcSetup", "CalcTools", "CalcTriggers", "Calcs" }) do local a = io.open("Modules/" .. f .. ".lua", "rb") if a then if f ~= "CalcSections" and f ~= "CalcBreakdown" then corpo[#corpo + 1] = a:read("*a") end a:close() end end
for _, f in ipairs({ "Item", "ItemsTab", "PassiveSpec", "SkillsTab", "ModStore", "ModDB", "ModList" }) do local a = io.open("Classes/" .. f .. ".lua", "rb") if a then corpo[#corpo + 1] = a:read("*a") a:close() end end
corpo = table.concat(corpo, "\n")
local nomes = {} for s in corpo:gmatch('"([%w:]+)"') do nomes[s] = true end
local PEDACOS = { "Physical", "Lightning", "Cold", "Fire", "Chaos", "Elemental", "Life", "Mana", "EnergyShield", "Armour", "Evasion", "Ward", "Bleed", "Poison", "Ignite", "Shock", "Chill", "Freeze", "Electrocute", "Pin", "Power", "Frenzy", "Endurance", "Str", "Dex", "Int", "Attack", "Spell", "Self", "Enemy", "Totem", "Rage", "Darkness" }
local memo = {}
local function consumo(n)
  if memo[n] == nil then
    if nomes[n] or n:find("^Condition:") or n:find("^Multiplier:") then memo[n] = "direto" -- condição e multiplicador são lidos pelo nome guardado na linha
    else -- tira os pedaços conhecidos: o que sobra tem de existir no cálculo
      local resto, tirou = n, false for _, p in ipairs(PEDACOS) do resto = resto:gsub(p, function() tirou = true return " " end) end
      local todos, algum = tirou, false for s in resto:gmatch("%S+") do algum = true if not nomes[s] then todos = false end end
      memo[n] = todos and algum and "indireto" or false
    end
  end
  return memo[n]
end
-- nomes, condições e quem recebe, inclusive dentro de MinionModifier e afins
local function dentro(m, r)
  if type(m) ~= "table" then return end
  if type(m.name) == "string" then
    if type(m.value) == "table" and type(m.value.mod) == "table" then r.recebe[m.name] = true for _, t in ipairs(m) do if type(t) == "table" then r.tags[t.type or "?"] = true end end return dentro(m.value.mod, r) end
    r.mods[m.name] = true
  end
  for _, t in ipairs(m) do if type(t) == "table" and t.type then r.tags[t.type] = true
    if (t.type == "Condition" or t.type == "ActorCondition" or t.type == "Multiplier" or t.type == "MultiplierThreshold") then for _, v in ipairs(t.varList or { t.var }) do if v then r.cond[(t.type:find("Multiplier") and "mult:" or "cond:") .. (t.actor and t.actor .. ":" or "") .. v] = true end end end
  end end
end
local function lista(t) local r = {} for k in ordenado(t) do r[#r + 1] = k end return r end
local function ler(linha)
  linha = linha:gsub("{[^}]*}", "")
  local v = cache[linha] local como = v and "linha" or nil
  if not (v and v[1] and not v[2]) then local m = moldes[molde(linha)] if m and m[1] and not m[2] then v, como = m, "molde" elseif not v then v, como = m, m and "molde" or nil end end
  local r = { t = linha }
  if not v then r.leitura = "sem registro" return r end
  if v[1] and next(v[1]) == nil then r.leitura = v[2] and "não" or "reconhecida sem efeito" return r end
  r.leitura = v[1] and (v[2] and "parcial" or "sim") or "não"
  if v[1] then
    local x = { recebe = {}, mods = {}, tags = {}, cond = {} } for _, m in ipairs(v[1]) do dentro(m, x) end
    r.mods, r.cond, r.recebe = lista(x.mods), lista(x.cond), lista(x.recebe)
    local sem, ind = {}, false for _, n in ipairs(r.mods) do local c = consumo(n) if not c then sem[#sem + 1] = n elseif c == "indireto" then ind = true end end
    r.calculo = #r.mods == 0 and "não" or #sem == #r.mods and "não" or #sem > 0 and "parcial" or ind and "indireto" or "direto"
    if #sem > 0 then r.semConsumidor = sem end
  end
  return r
end
local function linhas(l) local r = {} for i, x in ipairs(l) do r[i] = ler(x) end return r end

-- árvore: cada ponto e cada opção de ponto pelo próprio número
local tree = dofile("TreeData/1_0/tree.lua")
for id, n in ordenado(tree.nodes) do
  local st = n.stats or n.sd or {}
  if #st > 0 or n.options then
    local tipo = n.ascendancyName and "ascensao" or "arvore"
    grava({ id = "no:" .. id, cat = tipo, nome = n.name, asc = n.ascendancyName, chave = n.isKeystone or nil, notavel = n.isNotable or nil, linhas = linhas(st), opcoes = n.options and true or nil })
    for k, o in ordenado(n.options or {}) do grava({ id = "no:" .. id .. "/" .. tostring(o.effectId or o.skill or o.id or k), cat = "variante", nome = o.name or n.name, asc = o.ascendancyName or n.ascendancyName, linhas = linhas(o.stats or o.sd or {}) }) end
  end
end
-- afixos: a chave do próprio arquivo do jogo
for _, a in ipairs({ { "ModItem", "afixo" }, { "ModCorrupted", "corrupcao" }, { "ModJewel", "joia" }, { "ModFlask", "frasco" }, { "ModCharm", "talisma" }, { "ModVeiled", "velado" }, { "ModItemExclusive", "exclusivo" }, { "ModAssassinCoin", "moeda" }, { "ModIncursionLimb", "membro" } }) do
  for id, m in ordenado(dofile("Data/" .. a[1] .. ".lua")) do local l = {} for i = 1, #m do l[i] = m[i] end grava({ id = a[2] .. ":" .. id, cat = a[2], nome = m.affix ~= "" and m.affix or nil, grupo = m.group, linhas = linhas(l) }) end
end
for id, r in ordenado(dofile("Data/ModRunes.lua")) do for onde, m in ordenado(r) do local l = {} for i = 1, #m do l[i] = m[i] end grava({ id = "runa:" .. id .. "/" .. onde, cat = "runa", nome = id, linhas = linhas(l) }) end end
-- únicos: o Path of Building não guarda o número do item; o identificador é o arquivo e a posição nele, e o nome só ajuda a ler
for _, tipo in ipairs({ "amulet", "axe", "belt", "body", "boots", "bow", "claw", "coin", "crossbow", "dagger", "fishing", "flail", "flask", "focus", "gloves", "helmet", "incursionlimb", "jewel", "mace", "quiver", "ring", "sceptre", "shield", "soulcore", "spear", "staff", "sword", "talisman", "tincture", "traptool", "wand" }) do
  local f = loadfile("Data/Uniques/" .. tipo .. ".lua")
  if f then for i, raw in ipairs(f() or {}) do
    local l, n, pula = {}, 0, true
    for x in (raw .. "\n"):gmatch("([^\n]*)\n") do n = n + 1
      if n > 2 and x ~= "" then if x:match("^Implicits: ") then pula = false elseif not pula or not x:match("^[%u][%w ]*: ") and not x:match("^Requires ") and not x:match("^Limited to") and not x:match("^Radius") then l[#l + 1] = x end end
    end
    grava({ id = "unico:" .. tipo .. "/" .. i, cat = "unico", nome = raw:match("^\n?([^\n]+)"), linhas = linhas(l) })
  end end
end
-- 3) habilidades: cada efeito concedido, com as estatísticas que o Path of Building traduz e as que ele ignora
SkillType = setmetatable({}, { __index = function(_, k) return k end }) ModFlag, KeywordFlag = setmetatable({}, { __index = function() return 0 end }), setmetatable({}, { __index = function() return 0 end })
local function mk(n) return function(a) return { tipo = n, name = a } end end
bit = bit or require("bit")
OR64 = OR64 or function() return 0 end AND64 = AND64 or OR64 XOR64 = XOR64 or OR64 NOT64 = NOT64 or OR64
local mapa = assert(loadfile("Data/SkillStatMap.lua"))()(mk("mod"), mk("flag"), mk("skill"))
local skills, origem, erros = {}, {}, {}
for _, f in ipairs({ "act_str", "act_dex", "act_int", "other", "sup_str", "sup_dex", "sup_int", "minion", "spectre" }) do
  local s = {} local ok, e = pcall(function() local v = assert(loadfile("Data/Skills/" .. f .. ".lua"))(s, mk("mod"), mk("flag"), mk("skill")) if type(v) == "function" then v(s, mk("mod"), mk("flag"), mk("skill")) end end)
  if ok and next(s) == nil then ok, e = false, "arquivo sem habilidades" end
  if not ok then erros[#erros + 1] = f .. ": " .. tostring(e) end
  for k, v in pairs(s) do skills[k] = v origem[k] = f end
end
local gemas, porEfeito = dofile("Data/Gems.lua"), {}
for id, g in pairs(gemas) do for _, k in ipairs({ "grantedEffectId", "additionalGrantedEffectId1", "additionalGrantedEffectId2", "additionalGrantedEffectId3" }) do if g[k] then porEfeito[g[k]] = porEfeito[g[k]] or {} table.insert(porEfeito[g[k]], id) end end end
for id, g in ordenado(gemas) do
  local ef = {} for _, k in ipairs({ "grantedEffectId", "additionalGrantedEffectId1", "additionalGrantedEffectId2", "additionalGrantedEffectId3" }) do if g[k] then ef[#ef + 1] = g[k] end end
  local falta = {} for _, e in ipairs(ef) do if not skills[e] then falta[#falta + 1] = e end end
  grava({ id = "gema:" .. id, cat = (g.tags and g.tags.support or g.gemType == "Support") and "suporte" or g.tags and g.tags.meta and "meta" or "gema", nome = g.name, tipo = g.gemType, tags = g.tagString, efeitos = ef, semEfeito = #falta > 0 and falta or nil, variante = g.variantId })
end
for id, s in ordenado(skills) do
  local sim, nao, vistos = 0, {}, {}
  for _, ss in ipairs(s.statSets or {}) do
    local function ve(x) if x and not vistos[x] then vistos[x] = true if (ss.statMap and ss.statMap[x]) or (s.statMap and s.statMap[x]) or mapa[x] then sim = sim + 1 else nao[#nao + 1] = x end end end
    for _, x in ipairs(ss.constantStats or {}) do ve(x[1]) end for _, x in ipairs(ss.stats or {}) do ve(x) end
  end
  table.sort(nao) local q = porEfeito[id] if q then table.sort(q) end
  grava({ id = "efeito:" .. id, cat = origem[id] == "spectre" and "efeitoEspectro" or origem[id] == "minion" and "efeitoLacaio" or s.support and "efeitoSuporte" or q and "efeitoGema" or "efeitoConcedido", nome = s.name, arquivo = origem[id], gemas = q, lidas = sim, ignoradas = nao, lacaios = s.minionList and #s.minionList > 0 and s.minionList or nil, conjuntos = #(s.statSets or {}) })
end
-- 4) condições: quem pode ligar cada uma. Sem nenhuma fonte, o bônus fica sempre desligado e parece inútil.
local cfg = io.open("Modules/ConfigOptions.lua", "rb"):read("*a") local par = io.open("Modules/ModParser.lua", "rb"):read("*a") local mapaT = io.open("Data/SkillStatMap.lua", "rb"):read("*a")
local usos = {}
for l, v in pairs(cache) do if v[1] and next(v[1]) then local x = { recebe = {}, mods = {}, tags = {}, cond = {} } for _, m in ipairs(v[1]) do dentro(m, x) end for c in pairs(x.cond) do usos[c] = (usos[c] or 0) + 1 end end end
for c, n in ordenado(usos) do
  local tipo, v = c:match("^(%a+):(.*)$") v = v:gsub("^%a+:", "") local pre = tipo == "mult" and "Multiplier:" or "Condition:"
  local f = {}
  if cfg:find('"' .. pre .. v .. '"', 1, true) or cfg:find('var = "' .. pre:gsub(":", ""):lower() .. v .. '"', 1, true) then f[#f + 1] = "opção do jogador" end
  if corpo:find('"' .. pre .. v .. '"', 1, true) or corpo:find('conditions%["' .. v:gsub("%p", "%%%0") .. '"%]%s*=') or corpo:find('multipliers%["' .. v:gsub("%p", "%%%0") .. '"%]%s*=') then f[#f + 1] = "cálculo" end
  if par:find('"' .. pre .. v .. '"', 1, true) or mapaT:find('"' .. pre .. v .. '"', 1, true) then f[#f + 1] = "linha ou gema" end
  if #f == 0 then for _, p in ipairs({ "AffectedBy", "Using", "Have" }) do if v:sub(1, #p) == p and (corpo:find('"' .. pre .. p .. '"', 1, true) or corpo:find('["' .. p .. '"', 1, true) or corpo:find('"' .. p .. '"', 1, true)) then f[1] = "cálculo, nome montado" end end end
  grava({ id = "condicao:" .. c, cat = "condicao", nome = v, usos = n, fontes = f })
end
local unicasAsc, comNo = {}, {} -- todos os pontos com ascensão, inclusive os sem texto (o do meio de cada árvore)
for _, n in pairs(tree.nodes) do if n.ascendancyName then comNo[n.ascendancyName] = (comNo[n.ascendancyName] or 0) + 1 end end
for _, c in ipairs(tree.classes) do for _, a in pairs(c.ascendancies or {}) do unicasAsc[#unicasAsc + 1] = { classe = c.name, nome = a.name, id = a.internalId, nos = comNo[a.name] or 0 } end end
table.sort(unicasAsc, function(a, b) return a.id < b.id end)
grava({ id = "ascendancies", cat = "_ascensoes", lista = unicasAsc }) grava({ id = "erros", cat = "_erros", lista = erros })
saida:close()
print("erros de leitura", #erros) for _, e in ipairs(erros) do print(e) end
