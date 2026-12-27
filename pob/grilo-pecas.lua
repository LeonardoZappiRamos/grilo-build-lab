-- PQP: peça que o Path of Building instalado joga fora na leitura.
-- Quando o jogo lança uma base nova, o simulador não a conhece e descarta a peça INTEIRA, sem avisar: vida, atributos, resistências, tudo.
-- Se o nome da base nova termina com o de uma base conhecida ("Enriched Bloodstone Amulet" e "Bloodstone Amulet"), a peça é lida com a base conhecida. As linhas continuam
-- sendo as da própria peça (o arquivo traz os implícitos escritos); só o que vem da base sem estar escrito (nível, requisito, defesa) é aproximado, e isso é avisado.
-- Se nenhuma base serve, a peça continua fora e entra na lista de perdidas: a pessoa precisa saber que a conta está sem ela.
-- Uso: loadfile("grilo-pecas.lua")()(xml, existe, bases) -> xml corrigido ou nil, { trocadas = {...}, perdidas = {...} }
local function linhas(s) local t = {} for l in s:gmatch("[^\r\n]+") do l = l:gsub("^%s+", ""):gsub("%s+$", "") if l ~= "" then t[#t + 1] = l end end return t end
local function limpa(s) return (s:gsub("&apos;", "'"):gsub("&quot;", '"'):gsub("&amp;", "&")) end
return function(xml, existe, porCodigo)
  local bases = {} for k, v in pairs(porCodigo) do bases[type(v) == "table" and v.name or k] = true end
  local r, onde, mudou = { trocadas = {}, perdidas = {} }, {}, false
  for s in xml:gmatch("<Slot [^>]*>") do local id, n = s:match('itemId="(%d+)"'), s:match('name="([^"]*)"') if id and n and id ~= "0" then onde[id] = onde[id] or n end end
  for s in xml:gmatch("<Socket [^>]*>") do local id = s:match('itemId="(%d+)"') if id and id ~= "0" then onde[id] = onde[id] or "joia" end end
  local novo = xml:gsub("<Item .-</Item>", function(b)
    local id = b:match('<Item [^>]-id="(%d+)"')
    if not id or existe(tonumber(id)) then return end
    local l = linhas((b:gsub("^<Item [^>]*>", ""))) local i = 1
    while l[i] and not l[i]:find("^Rarity:") do i = i + 1 end
    local rar = (l[i] or ""):match("^Rarity:%s*(%a+)")
    local dois = rar == "RARE" or rar == "UNIQUE" or rar == "RELIC"
    local cru = l[i + (dois and 2 or 1)] or "" local nome = limpa(cru)
    local item = { id = tonumber(id), nome = limpa(l[i + 1] or "?"), base = nome, slot = onde[id] }
    local melhor
    if not bases[nome] then for k in pairs(bases) do if #nome > #k and nome:sub(-#k - 1) == " " .. k and (not melhor or #k > #melhor) then melhor = k end end end
    if not melhor then r.perdidas[#r.perdidas + 1] = item return end
    local a, z = b:find(cru, 1, true)
    if dois then local _, f = b:find(l[i + 1], 1, true) a, z = b:find(cru, (f or 0) + 1, true) end
    if not a then r.perdidas[#r.perdidas + 1] = item return end
    item.lida = melhor r.trocadas[#r.trocadas + 1] = item mudou = true
    return b:sub(1, a - 1) .. melhor:gsub("&", "&amp;"):gsub("'", "&apos;") .. b:sub(z + 1)
  end)
  return mudou and novo or nil, r
end
