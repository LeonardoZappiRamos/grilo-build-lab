-- PQP: a troca tem de servir em todos os conjuntos de armas em uso. A conta comum olha só o conjunto da habilidade principal, então uma peça
-- podia tirar o atributo que a arma ou a habilidade do outro conjunto pede. Só é chamado quando a troca já foi aceita no conjunto principal.
return function(calcular)
  local C, ATR = {}, { "Str", "Dex", "Int" }
  -- os conjuntos que têm arma; o primeiro existe sempre
  function C.usados()
    local t = {}
    for n, s in ipairs({ "Weapon 1", "Weapon 1 Swap", "Weapon 1 Set 3" }) do
      local a, b = build.itemsTab.slots[s], build.itemsTab.slots[(s:gsub("Weapon 1", "Weapon 2"))]
      if n == 1 or a and (a.selItemId or 0) > 0 or b and (b.selItemId or 0) > 0 then t[#t + 1] = n end
    end
    return t
  end
  local function com(ov, n) local t = {} for k, v in pairs(ov or {}) do t[k] = v end t.weaponSet = n return t end
  -- A conta de um conjunto. O Path of Building mede sempre a partir da habilidade principal, e quebra se ela não existe naquele conjunto (ex.: esqueletos presos
  -- ao conjunto I). Para atributo e requisito tanto faz quem está na frente: nesse caso a conta sai a partir de outra habilidade que aquele conjunto usa.
  local frente = {}
  function C.conta(ov, n)
    local ok, o = pcall(calcular, com(ov, n))
    if ok and o then return o end
    local erro, G, antes = o, build.skillsTab and build.skillsTab.socketGroupList or {}, build.mainSocketGroup
    local function tenta(i) build.mainSocketGroup = i local ok2, o2 = pcall(calcular, com(ov, n)) build.mainSocketGroup = antes return ok2 and o2 or nil end
    if frente[n] and G[frente[n]] then local o2 = tenta(frente[n]) if o2 then return o2 end end
    for i, gr in ipairs(G) do if i ~= antes and gr.enabled ~= false and gr["set" .. n] ~= false and #(gr.displaySkillList or {}) > 0 then local o2 = tenta(i) if o2 then frente[n] = i return o2 end end end
    return nil, erro
  end
  -- { [conjunto] = { Str = quanto falta, ... } }; false = a conta desse conjunto falhou, e aí nada se afirma sobre ele
  function C.falta(ov, sets)
    local r = {}
    for _, n in ipairs(sets or C.usados()) do
      local o = C.conta(ov, n)
      if o then local f = {} for _, k in ipairs(ATR) do local v = (o["Req" .. k] or 0) - (o[k] or 0) if v > 0.01 then f[k] = v end end r[n] = f else r[n] = false end
    end
    return r
  end
  function C.inteiro(f) for _, x in pairs(f) do if not x or next(x) then return false end end return true end
  -- Tira a foto de hoje e devolve a conferência: nenhum atributo pode faltar mais do que já faltava, em nenhum conjunto. Conjunto que hoje
  -- tem conta e deixa de ter depois da troca reprova: é falha, não é zero.
  function C.guarda()
    local sets = C.usados()
    if #sets < 2 then return function() return true end end
    local hoje = C.falta(nil, sets)
    return function(ov)
      local f = C.falta(ov, sets)
      for _, n in ipairs(sets) do
        if hoje[n] then
          if not f[n] then return false, n end
          for k, v in pairs(f[n]) do if v > (hoje[n][k] or 0) + 0.01 then return false, n, k end end
        end
      end
      return true
    end
  end
  return C
end
