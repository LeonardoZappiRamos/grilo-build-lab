-- Rodado por testes/testar-atores.js, dentro de pob/. Usa as gemas reais do jogo e contas inventadas, sem simular combate.
local A = assert(loadfile("grilo-atores.lua"))()
local gems, nome, repetido = dofile("Data/Gems.lua"), {}, {}
for id, g in pairs(gems) do g.id = id if nome[g.name] then repetido[g.name] = true end nome[g.name] = g end
local falhas, ok = 0, 0
local function teste(n, c, extra) if c then ok = ok + 1 print("ok\t" .. n) else falhas = falhas + 1 print("FALHOU\t" .. n .. "\t" .. tostring(extra or "")) end end
local function gema(n, extra) local g = assert(nome[n], n) local r = { gemData = setmetatable({ grantedEffect = { id = g.grantedEffectId, name = n, support = g.gemType == "Support", skillTypes = {} } }, { __index = g }), enabled = true } for k, v in pairs(extra or {}) do r[k] = v end return r end
local function grupo(l, extra) local gr = { enabled = true, gemList = {} } for _, n in ipairs(l) do gr.gemList[#gr.gemList + 1] = type(n) == "string" and gema(n) or n end for k, v in pairs(extra or {}) do gr[k] = v end return gr end
local function ids(l) local t = {} for _, x in ipairs(l) do t[#t + 1] = x.id end table.sort(t) return table.concat(t, ",") end

-- CASO 2: trocar a ordem não apaga ninguém
local a = A.ativas(grupo({ "Summon Squire", "Shroud", "Viper Strike", "Viper's Bite", "Feeding Frenzy II" }))
local b = A.ativas(grupo({ "Summon Squire", "Viper's Bite", "Viper Strike", "Feeding Frenzy II", "Shroud" }))
teste("escudeiro: as quatro habilidades aparecem", #a == 4, #a)
teste("a ordem não muda a lista", ids(a) == ids(b), ids(a) .. " / " .. ids(b))
teste("a ordem fica guardada à parte", a[2].posicao == 2 and a[2].id ~= b[2].id)
teste("quem usa as gemas é o companheiro", a[2].ator == "companheiro" and a[3].ator == "companheiro" and a[4].recipiente == a[1].g)
teste("acha pelo nome em qualquer posição", A.do_grupo({ gemList = grupo({ "Summon Squire", "Shroud", "Viper Strike" }).gemList }, "Viper Strike").g.gemData.name == "Viper Strike")
local rep = A.ativas(grupo({ "Shroud", "Shroud" })) teste("gema repetida continua sendo duas", #rep == 2 and rep[2].copia == 2)
-- a mesma regra em todas as gemas que guardam outras, de qualquer classe
local esperado = { ["Summon Squire"] = "companheiro", ["Spirit Vessel"] = "companheiro", ["Keeper of the Flame"] = "companheiro", ["Demon Magus"] = "companheiro", ["Dead Ringer"] = "companheiro",
  ["Spell Totem"] = "totem", ["Ancestral Warrior Totem"] = "totem", ["Mortar Cannon"] = "totem", ["Weaver's Trap"] = "armadilha", ["Cast on Minion Death"] = "jogador", ["Pounce"] = "jogador", ["Blasphemy"] = "jogador" }
for m, ator in pairs(esperado) do local l = A.ativas(grupo({ m, "Shroud", "Viper Strike" })) teste("dentro de " .. m .. " quem age é: " .. ator, #l == 3 and l[2].ator == ator and l[3].ator == ator, l[2] and l[2].ator) end
local metas = 0 for _, g in pairs(gems) do if g.tags and g.tags.meta then metas = metas + 1 local l = A.ativas(grupo({ gema(g.name), "Shroud", "Viper Strike" })) if #l ~= 3 then teste("gema que guarda outras: " .. g.name, false, #l) end end end
teste("as " .. metas .. " gemas que guardam outras preservam a lista", metas >= 36)

-- CASO 1: a contribuição vale, seja qual for o tipo
local function ficha(t) t.nSuportes, t.origem, t.dps, t.ator = t.nSuportes or 0, t.origem or "encaixada", t.dps or 0, t.ator or "jogador" t.estado = A.estado(t) return t end
local tipos = {} for _, g in pairs(gems) do if g.gemType ~= "Support" then tipos[g.gemType] = g end end
for ty, g in pairs(tipos) do
  local l = { ficha({ gema = "magia", dps = 100, nSuportes = 2, doSite = true, causa = true }), ficha({ gema = g.name, dps = 10000, nSuportes = 5, causa = true, ator = A.ator({ gemData = g }) }) }
  teste("tipo " .. ty .. " com 10.000 ganha da magia de 100", A.escolher(l) == l[2])
end
local site = ficha({ gema = "site", dps = 100, nSuportes = 2, doSite = true, causa = true })
local function contra(d, extra) local x = ficha({ gema = "outra", dps = d, nSuportes = 3, causa = true }) for k, v in pairs(extra or {}) do x[k] = v end x.estado = A.estado(x) return A.escolher({ site, x }) == x end
teste("margem: 29% não troca", not contra(129)) teste("margem: 30% não troca", not contra(130)) teste("margem: 31% troca", contra(131))
teste("habilidade concedida pela árvore, sem suporte, pode ser a principal", contra(1000, { nSuportes = 0, origem = "arvore" }))
teste("habilidade concedida por item, sem suporte, pode ser a principal", contra(1000, { nSuportes = 0, origem = "item" }))
teste("ataque básico da arma não é a principal", not contra(1000, { nSuportes = 0, origem = "basico" }))
teste("preparador sem suporte não toma o lugar de quem mata", not contra(1000, { nSuportes = 0 }))
teste("habilidade inativa não é escolhida", not contra(1000, { inativa = true }))
teste("habilidade sem modelo não é escolhida", not contra(1000, { modelo = false }))
teste("conta que falhou não é escolhida", not contra(1000, { falhou = true }))
do local x = ficha({ gema = "outra", dps = 9000, nSuportes = 5, causa = true }) teste("a escolha do jogador vale mais que o número", A.escolher({ site, x }, site) == site) end
do local z, y = ficha({ gema = "site", doSite = true, causa = true }), ficha({ gema = "única", dps = 50, causa = true }) teste("sem dano na marcada, vale a única com dano", A.escolher({ z, y }) == y) end
teste("estados separados", A.estado({ inativa = true, dps = 9 }) == "inativo" and A.estado({ falhou = true }) == "falhou" and A.estado({ modelo = false, dps = 9 }) == "desconhecido" and A.estado({ causa = true, dps = 0 }) == "desconhecido" and A.estado({ dps = 0 }) == "zero" and A.estado({ dps = 1 }) == "calculado")
do
  local sq = ficha({ gema = "golpe do companheiro", ator = "companheiro", modelo = false, causa = true, nSuportes = 2, gatilho = "x" })
  local c = A.cobertura({ site, sq }) teste("companheiro sem modelo bloqueia a comparação", c.bloqueia and not c.completa and c.faltam[1].material)
  c = A.cobertura({ site, ficha({ gema = "buff" }) }) teste("reforço sem dano não bloqueia nem alarma", c.completa and not c.bloqueia)
  c = A.cobertura({ site, ficha({ gema = "ataque sem conta", causa = true }) }) teste("ataque sem conta avisa, mas não bloqueia", not c.completa and not c.bloqueia)
  c = A.cobertura({ site, ficha({ gema = "b", dps = 500, causa = true }) }) teste("os números não são somados", c.somavel == false and c.porAtor.jogador.maior == 500)
end

-- CASO 3: todos os requisitos no mesmo conjunto
local function est(n, f, d, i, regras, mult) return { conjunto = n, o = { Str = f, Dex = d, Int = i, GlobalGemAttributeRequirements = mult }, regras = regras } end
local g = { gemData = { tags = {} }, reqStr = 120, reqInt = 120 }
local dois = { est(1, 150, 50, 50), est(2, 50, 50, 150) }
local r = A.requisito(g, {}, dois)
teste("150/50 e 50/150 não passam em 120/120", not r.ok and r.separados)
r = A.requisito(g, {}, { est(1, 150, 50, 50), est(2, 130, 50, 125) }) teste("um conjunto cumpre tudo: passa e diz qual", r.ok and r.parcial and #r.cumpre == 1 and r.cumpre[1] == 2)
r = A.requisito(g, { set2 = false }, { est(1, 150, 50, 50), est(2, 130, 50, 125) }) teste("o único conjunto suficiente está proibido para a gema", not r.ok and #r.usa == 1)
r = A.requisito(g, { slot = "Weapon 1 Swap" }, { est(1, 200, 0, 200), est(2, 50, 0, 50) }) teste("habilidade da arma do segundo conjunto não usa os atributos do primeiro", not r.ok)
r = A.requisito(g, {}, { est(1, 120, 0, 120) }) teste("valor exato passa", r.ok and not r.parcial)
r = A.requisito(g, { set1 = false }, { est(1, 1, 1, 1) }) teste("sem conjunto calculado, não afirma que está desligada", r.ok and r.testados == 0)
r = A.requisito(g, {}, { est(1, 60, 0, 60, nil, 0.5) }) teste("requisito reduzido pela build vale", r.ok)
r = A.requisito(g, {}, { est(1, 0, 0, 0, { ignora = true }) }) teste("quem ignora requisitos passa", r.ok)
r = A.requisito(g, {}, { est(1, 0, 130, 0, { maior = true }) }) teste("maior atributo serve para gemas", r.ok)
local m = { gemData = { tags = { melee = true } }, reqDex = 100 }
teste("Força serve em corpo a corpo", A.requisito(m, {}, { est(1, 120, 0, 0, { forca = true }) }).ok and not A.requisito({ gemData = { tags = {} }, reqDex = 100 }, {}, { est(1, 120, 0, 0, { forca = true }) }).ok)
local e1, e2 = est(1, 50, 0, 0), est(2, 200, 0, 0) e1.o["StrRequirementsOnWeapon 1"], e2.o["StrRequirementsOnWeapon 1 Swap"], e1.o.StrRequirementsOnHelmet, e2.o.StrRequirementsOnHelmet = 100, 100, 80, 80
local p = A.pecas({ e1, e2 }, { "Weapon 1", "Weapon 1 Swap", "Helmet" }) teste("cada peça é conferida no conjunto dela", #p == 2 and p[1].conjunto == 1 and p[2].conjunto == 1, #p)

-- M.desligadas de verdade, com o personagem inventado do auditor
do
  build = { itemsTab = { slots = { ["Weapon 1 Swap"] = { selItemId = 1 } }, items = {} }, skillsTab = { ProcessSocketGroup = function() end }, calcsTab = { mainOutput = {} } }
  local atr = { { Str = 150, Dex = 50, Int = 50 }, { Str = 50, Dex = 50, Int = 150 } }
  local X = { dps = function() return 1 end, ehp = function() return 1 end, nota = function() return 1 end, reconstruir = function() end, log = function() end, calcular = function(c) return atr[c and c.weaponSet or 1] end }
  local M = assert(loadfile("grilo-mudar.lua"))(X)
  local function rodar(extra, dona) local z = gema("Flame Wall", { reqStr = 120, reqInt = 120 }) local gr = grupo({ z }, extra) build.skillsTab.socketGroupList = { gr } return M.desligadas(dona and { g = z } or {}), z end
  local l, z = rodar() teste("M.desligadas: caso do auditor é desligado", #l == 1 and z.enabled == false and l[1].separados, #l)
  l, z = rodar(nil, true) teste("M.desligadas: a principal não é desligada", #l == 0 and z.enabled)
  l, z = rodar({ source = "Tree:1" }) teste("M.desligadas: habilidade concedida não pede atributo", #l == 0 and z.enabled)
  atr[2].Str = 130 l, z = rodar() teste("M.desligadas: caso válido continua ligado", #l == 0 and z.enabled)
  l, z = rodar({ set2 = false }) teste("M.desligadas: conjunto suficiente proibido desliga", #l == 1 and z.enabled == false)
  atr[2].Str = 50 local meta = gema("Cast on Critical", { reqStr = 120, reqInt = 120 }) local dentro = gema("Comet") build.skillsTab.socketGroupList = { grupo({ meta, dentro }) }
  l = M.desligadas({}) teste("gatilho desligado leva junto o que está dentro dele", #l == 1 and dentro.enabled == false)
end
-- magia que na verdade é usada por um totem
do local function com(sup) return { gemData = { gemType = "Spell", tags = {}, grantedEffectList = { { support = false, statSets = { { stats = { "x" } } } }, { support = sup, statSets = { { stats = { "skill_used_by_totem" } } } } } } } end
  teste("efígie: quem age é o totem", A.ator(com(false)) == "totem") teste("suporte de totem não muda a magia solta", A.ator(com(true)) == "jogador") end
print(ok .. " ok, " .. falhas .. " falhas") os.exit(falhas == 0 and 0 or 1)
