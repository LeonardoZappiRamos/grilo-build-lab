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
  -- { [conjunto] = { Str = quanto falta, ... } }; false = a conta desse conjunto falhou, e aí nada se afirma sobre ele
  function C.falta(ov, sets)
    local r = {}
    for _, n in ipairs(sets or C.usados()) do
      local ok, o = pcall(calcular, com(ov, n))
      if ok and o then local f = {} for _, k in ipairs(ATR) do local v = (o["Req" .. k] or 0) - (o[k] or 0) if v > 0.01 then f[k] = v end end r[n] = f else r[n] = false end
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
