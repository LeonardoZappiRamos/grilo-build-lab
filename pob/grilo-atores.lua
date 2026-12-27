-- PQP: quem executa cada habilidade, o que se sabe do dano dela e em que conjunto de armas ela pode ser usada.
-- Só regras, sem simular nada: recebe tabelas e devolve tabelas. Por isso os testes rodam sem carregar o Path of Building.
-- Nada aqui olha o nome de uma habilidade, classe ou ascensão: valem as etiquetas e os dados da gema.
local A = {}
local ATR = { { "Str", "reqStr" }, { "Dex", "reqDex" }, { "Int", "reqInt" } }
A.ATR = ATR
local max, floor = math.max, math.floor

function A.efeito(g) return g and (g.gemData and g.gemData.grantedEffect or g.grantedEffect) or nil end
local function ligada(g) local ge = A.efeito(g) return ge and not ge.support and g.enabled ~= false and ge or nil end
local function tags(g) return g and g.gemData and g.gemData.tags or {} end
local function tipo(g) return g and g.gemData and g.gemData.gemType end

-- Estatísticas do efeito que a gema aplica no que está dentro dela (ex.: "skill_unusable" quando só o companheiro usa).
local function marcas(g, proprias)
  local t = {}
  for _, e in ipairs(g and g.gemData and g.gemData.grantedEffectList or {}) do if (not e.support) == (proprias or false) then for _, s in ipairs(e.statSets or {}) do
    for _, n in ipairs(s.stats or {}) do t[n] = true end
    for _, n in ipairs(s.constantStats or {}) do t[n[1]] = true end
  end end end
  return t
end
-- Quem executa a habilidade. Com recipiente (gema Meta), quem manda é ele.
function A.ator(g, recipiente)
  if recipiente then
    local t, ty, m = tags(recipiente), tipo(recipiente), marcas(recipiente)
    if ty == "Minion" or t.companion or m.skill_unusable then return "companheiro" end
    if ty == "Totem" or t.totem or m.skill_used_by_totem then return "totem" end
    if t.trap then return "armadilha" end
    if m.skill_disabled_unless_cloned then return "miragem" end
    return "jogador"
  end
  local t, ty = tags(g), tipo(g)
  if ty == "Minion" or ty == "Command" then return t.companion and "companheiro" or "lacaio" end
  if ty == "Totem" or marcas(g, true).skill_used_by_totem then return "totem" end -- efígies e afins: a gema é magia, mas quem age é um totem
  if ty == "Trap" then return "armadilha" end
  return "jogador"
end
-- A habilidade foi feita para causar dano? Serve para separar "zero porque não ataca" de "zero porque a conta não sabe".
function A.causaDano(ge, ST)
  local s = ge and ge.skillTypes or {}
  return (s[ST.Attack] or s[ST.Damage] or s[ST.DamageOverTime] or s[ST.CreatesMinion]) and true or false
end
-- Todas as habilidades ativas do grupo, na ordem em que estão, sem apagar nenhuma. A primeira gema Meta é o recipiente das que vêm depois.
function A.ativas(gr)
  local l, meta, vistos = {}, nil, {}
  for i, g in ipairs(gr and gr.gemList or {}) do
    local ge = ligada(g)
    if ge then
      local id = ge.id or g.skillId or ge.name or "?"
      vistos[id] = (vistos[id] or 0) + 1
      local x = { g = g, ge = ge, indice = i, posicao = #l + 1, id = id, copia = vistos[id], ator = A.ator(g, meta and meta.g) }
      if meta then meta.temDentro = true x.recipiente = meta.g x.dentroDe = meta elseif tags(g).meta then meta = x x.meta = true end
      l[#l + 1] = x
    end
  end
  return l
end
-- A habilidade que representa o grupo: a pedida pelo id ou pelo nome; sem pedido, a primeira que não é só recipiente. A ordem das outras não importa para achá-las.
function A.do_grupo(gr, nome, id)
  local l = A.ativas(gr)
  if id then for _, x in ipairs(l) do if x.id == id then return x, l end end end
  if nome then for _, x in ipairs(l) do if x.g.gemData and x.g.gemData.name == nome then return x, l end end end
  for _, x in ipairs(l) do if not x.temDentro then return x, l end end
  return l[1], l
end
-- De onde vem o grupo. O ataque que vem com a arma na mão não é escolha de ninguém; o que a árvore ou um item concede é.
function A.origem(gr)
  local s = gr and gr.source
  if not s then return "encaixada" end
  if s == "Default Attack" then return "basico" end
  if s == "Thorns" then return "espinhos" end
  return tostring(s):match("^Tree") and "arvore" or tostring(s):match("^Item") and "item" or "concedida"
end

---------------------------------------------------------------- o que se sabe do dano
-- calculado: há número. zero: não é feita para causar dano. desconhecido: devia causar e a conta não sabe. falhou: a conta deu erro. inativo: o jogo não deixa usar.
-- modelo = false: quem executa não existe na conta (o companheiro que usa as gemas encaixadas nele). Um número ali seria o do jogador, não o dele.
function A.estado(x)
  if x.inativa then return "inativo" end
  if x.falhou then return "falhou" end
  if x.modelo == false then return "desconhecido" end
  if (x.dps or 0) > 0 then return "calculado" end
  if x.causa then return "desconhecido" end
  return "zero"
end
-- Falta uma parte do dano que pode decidir a comparação? Só o que é executado por outro ator sem modelo, ou uma conta que falhou numa habilidade com investimento.
function A.material(x)
  if x.estado == "desconhecido" then return x.modelo == false end
  return x.estado == "falhou" and x.causa and (x.nSuportes or 0) >= 2 or false
end
function A.cobertura(l)
  local r = { completa = true, bloqueia = false, faltam = {}, porAtor = {}, somavel = false }
  for _, x in ipairs(l) do
    local p = r.porAtor[x.ator] or { habilidades = 0, calculadas = 0, desconhecidas = 0, maior = 0 }
    r.porAtor[x.ator] = p
    p.habilidades = p.habilidades + 1
    if x.estado == "calculado" then p.calculadas = p.calculadas + 1 if x.dps > p.maior then p.maior, p.gema = x.dps, x.gema end end
    if x.estado == "desconhecido" or x.estado == "falhou" then
      p.desconhecidas = p.desconhecidas + 1
      local m = A.material(x)
      r.completa = false r.bloqueia = r.bloqueia or m
      r.faltam[#r.faltam + 1] = { gema = x.gema, id = x.id, ator = x.ator, dono = x.gatilho, grupo = x.grupo, estado = x.estado, material = m }
    end
  end
  return r
end

---------------------------------------------------------------- qual habilidade mata
-- Vale a contribuição medida, seja de quem for: ataque, magia, lacaio, totem, armadilha, grito ou habilidade concedida.
-- Ficam fora: ataque básico da arma, inativa, desconhecida, falha e zero. Os números não se somam, porque o jogador não usa todas ao mesmo tempo.
-- Sem suporte nenhum e encaixada pela pessoa, a gema costuma só preparar: ela só é escolhida se nenhuma outra tiver dano.
A.MARGEM = 1.3
local function serve(x) return x.origem ~= "basico" and x.origem ~= "espinhos" and x.estado == "calculado" end
local function investida(x) return (x.nSuportes or 0) >= 2 or x.origem == "arvore" or x.origem == "item" or x.doSite end
local function maior(l, f) local m for _, x in ipairs(l) do if f(x) and (not m or x.dps > m.dps) then m = x end end return m end
function A.escolher(l, manual)
  if manual then for _, x in ipairs(l) do if x == manual or x.chave == manual then return x, "escolha do jogador" end end end
  local site for _, x in ipairs(l) do if x.doSite then site = x end end
  local m = maior(l, function(x) return serve(x) and investida(x) end) or maior(l, serve)
  if not m then return site or l[1], "nenhuma habilidade tem dano calculado" end
  if not site or not serve(site) then return m, "maior dano calculado" end
  if m ~= site and m.dps > A.MARGEM * site.dps then return m, "dano mais de 30% maior que o da marcada no perfil" end
  return site, "marcada no perfil"
end

---------------------------------------------------------------- requisitos de atributo
-- regras = { ignora, maior, forca }: linhas que mudam a regra do jogo (ignorar requisitos, valer o maior atributo, Força servir em corpo a corpo).
function A.pede(g, o, regras)
  local r, m = {}, o and o.GlobalGemAttributeRequirements or 1
  if regras and regras.ignora then return r end
  for _, a in ipairs(ATR) do local v = floor((g[a[2]] or 0) * m) if v > 0 then r[a[1]] = v end end
  return r
end
-- O que falta neste conjunto. Todos os atributos são conferidos no mesmo estado: não vale a Força de um conjunto com a Inteligência de outro.
function A.falta(pede, o, regras, corpo)
  local f, soma = nil, 0
  for _, a in ipairs(ATR) do local k = a[1]
    if pede[k] then
      local tem = o[k] or 0
      if regras and regras.maior then tem = max(o.Str or 0, o.Dex or 0, o.Int or 0) end
      if regras and regras.forca and corpo and k ~= "Str" then tem = max(tem, o.Str or 0) end
      if pede[k] > tem then f = f or {} f[k] = { pede = pede[k], tem = tem } soma = soma + pede[k] - tem end
    end
  end
  return f, soma
end
local CONJUNTO = { ["Weapon 1"] = 1, ["Weapon 2"] = 1, ["Weapon 1 Swap"] = 2, ["Weapon 2 Swap"] = 2, ["Weapon 1 Set 3"] = 3, ["Weapon 2 Set 3"] = 3 }
function A.admite(gr, n)
  if gr["set" .. n] == false then return false end
  local s = gr.slot and CONJUNTO[gr.slot] return not s or s == n
end
-- estados = { { conjunto = n, o = saída da conta nesse conjunto, regras = {...} }, ... }. Diz em quais conjuntos permitidos a gema cumpre tudo.
-- testados = 0: nenhum conjunto permitido foi calculado. Aí não se afirma nada.
function A.requisito(g, gr, estados)
  local r, melhor = { usa = {}, cumpre = {}, testados = 0 }, nil
  local corpo = tags(g).melee
  for _, e in ipairs(estados) do if A.admite(gr, e.conjunto) then
    r.usa[#r.usa + 1] = e.conjunto r.testados = r.testados + 1
    local f, soma = A.falta(A.pede(g, e.o, e.regras), e.o, e.regras, corpo)
    if not f then r.cumpre[#r.cumpre + 1] = e.conjunto
    elseif not melhor or soma < melhor.soma then melhor = { conjunto = e.conjunto, falta = f, soma = soma } end
  end end
  r.ok = r.testados == 0 or #r.cumpre > 0
  if not r.ok then r.melhor = melhor
    -- cada atributo existe em algum conjunto, mas nunca todos juntos: a conta antiga deixava passar
    r.separados = true
    for k, v in pairs(melhor.falta) do local tem for _, e in ipairs(estados) do if A.admite(gr, e.conjunto) and (e.o[k] or 0) >= v.pede then tem = true end end if not tem then r.separados = false end end
  end
  r.parcial = r.ok and r.testados > 0 and #r.cumpre < #r.usa or nil
  return r
end
-- Peças: o que falta para cada uma, conjunto por conjunto. Peça de um conjunto só é conferida nele.
function A.pecas(estados, slots)
  local l = {}
  for _, e in ipairs(estados) do for _, s in ipairs(slots) do if (CONJUNTO[s] or e.conjunto) == e.conjunto then
    local pede = {} for _, a in ipairs(ATR) do local v = e.o[a[1] .. "RequirementsOn" .. s] if v and v > 0 and not (e.regras and e.regras.ignora) then pede[a[1]] = v end end
    local f = A.falta(pede, e.o, nil, false)
    if f then l[#l + 1] = { slot = s, conjunto = e.conjunto, falta = f } end
  end end end
  return l
end
return A
