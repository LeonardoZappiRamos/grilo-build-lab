-- Sem Path of Building: build e conta falsas, só para a regra "serve em todos os conjuntos".
local ok, falhas = 0, 0
local function teste(n, c) if c then ok = ok + 1 else falhas = falhas + 1 print("FALHA " .. n) end end
local novo = assert(loadfile("grilo-conjuntos.lua"))()
local function montar(comII) build = { itemsTab = { slots = { ["Weapon 1"] = { selItemId = 1 }, ["Weapon 1 Swap"] = { selItemId = comII and 2 or 0 } } } } end
local contas = 0
local function calc(t) return function(ov) contas = contas + 1 local f = t[(ov or {}).repItem or "hoje"] local x = f[(ov or {}).weaponSet or 1] if not x then error("sem conta") end return x end end
local function s(rs, rd, st, dx) return { ReqStr = rs, ReqDex = rd, Str = st, Dex = dx } end
local T = { hoje = { s(100, 50, 120, 60), s(80, 90, 120, 90) },
  boa = { s(100, 50, 120, 60), s(80, 90, 110, 95) }, -- serve nos dois
  soI = { s(100, 50, 130, 60), s(80, 90, 130, 70) }, -- no I sobra; no II falta Destreza (o defeito)
  quebra = { s(100, 50, 120, 60) } } -- a conta do II falha
montar(true) local g = novo(calc(T)).guarda()
teste("troca que serve nos dois passa", g({ repItem = "boa" }) == true)
do local r, n, k = g({ repItem = "soI" }) teste("troca que desliga o conjunto II é barrada", r == false and n == 2 and k == "Dex") end
teste("conta que falha no II não vira zero", g({ repItem = "quebra" }) == false)
teste("a de hoje sempre passa", g(nil) == true)
do -- quem já tinha falta hoje: igual ou menor passa, maior não, e Força não paga Destreza
  local U = { hoje = { s(100, 50, 120, 60), s(80, 90, 120, 80) }, menos = { s(100, 50, 120, 60), s(80, 90, 120, 85) }, mais = { s(100, 50, 120, 60), s(80, 90, 120, 75) }, outra = { s(100, 50, 120, 60), s(80, 90, 70, 90) } }
  local h = novo(calc(U)).guarda()
  teste("falta que diminui passa", h({ repItem = "menos" })) teste("falta que aumenta não", not h({ repItem = "mais" })) teste("trocar a falta de Destreza por falta de Força não", not h({ repItem = "outra" }))
end
do montar(false) contas = 0 local h = novo(calc(T)).guarda() teste("com um conjunto só não gasta conta", h({ repItem = "soI" }) == true and contas == 0) end
do montar(true) local C = novo(calc(T)) teste("inteiro: hoje sim, soI não, falha não", C.inteiro(C.falta(nil)) and not C.inteiro(C.falta({ repItem = "soI" })) and not C.inteiro(C.falta({ repItem = "quebra" }))) end
do -- a habilidade da frente não existe no conjunto II (esqueletos presos ao I): a conta sai a partir de outra que ele usa, e a escolha de quem está na frente volta ao que era
  montar(true) build.mainSocketGroup = 1 build.skillsTab = { socketGroupList = { { displaySkillList = { 1 }, set2 = false }, { displaySkillList = { 1 }, enabled = false }, { displaySkillList = { 1 } } } }
  local function conta(ov) if (ov or {}).weaponSet == 2 and build.mainSocketGroup ~= 3 then error("sem lacaio") end return s(1, 1, 5, (ov or {}).weaponSet == 2 and 9 or 5) end
  local C = novo(conta) local o = C.conta(nil, 2) teste("conjunto sem a habilidade da frente tem conta", o and o.Dex == 9 and build.mainSocketGroup == 1)
  build.skillsTab.socketGroupList[3].enabled = false local p, erro = novo(conta).conta(nil, 2) teste("sem nenhuma habilidade no conjunto, declara falha", p == nil and tostring(erro):find("sem lacaio") and build.mainSocketGroup == 1)
end
-- quem recomenda troca tem de chamar a conferência
for _, f in ipairs({ "joias", "alcance", "planos", "apice", "mudar", "migrar" }) do local a = io.open("grilo-" .. f .. ".lua", "rb") local t = a:read("*a") a:close() teste("grilo-" .. f .. " confere todos os conjuntos", t:find('grilo-conjuntos.lua', 1, true) and (t:find("segura(", 1, true) or t:find("CONJ.inteiro", 1, true)) and true) end
print("conjuntos: " .. ok .. " ok, " .. falhas .. " falhas") os.exit(falhas > 0 and 1 or 0)
