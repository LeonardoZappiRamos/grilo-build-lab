-- PQP: recompensas permanentes de missão guardadas como pontos no centro da árvore.
-- O arquivo novo do personagem traz essas recompensas como pontos. O Path of Building instalado não tem esses pontos: ele os descarta e liga TODAS as recompensas fixas
-- por conta própria. Resultado: quem ainda não fez a missão ganhava Spirit, vida e mana que não tem, e quem escolheu resistência, armadura ou frasco não recebia nada.
-- Aqui cada ponto vira a opção certa da configuração. Dados: dados/missoes-arvore.json (scripts/gerar-missoes-arvore.mjs).
-- Arquivo antigo, sem nenhum ponto do centro: a configuração do próprio arquivo já diz tudo e nada muda.
-- Uso: loadfile("grilo-missoes.lua")()(xml, dados, input) -> nil, ou { tem, faltam, escolhas, semLeitura }
return function(xml, D, input)
  local ativo, i, spec = tonumber(xml:match('<Tree [^>]-activeSpec="(%d+)"')) or 1, 0, nil
  for s in xml:gmatch("<Spec .-</Spec>") do i = i + 1 if i == ativo then spec = s end end
  spec = spec or xml
  local centro, meus, algum = {}, {}, false
  for _, id in ipairs(D.centro) do centro[tostring(id)] = true end
  for id in (spec:match('<Spec [^>]-nodes="([^"]*)"') or ""):gmatch("%d+") do if centro[id] then meus[id] = true algum = true end end
  if not algum then return nil end
  local r = { tem = {}, faltam = {}, escolhas = {}, semLeitura = {} }
  for id, f in pairs(D.fixas) do local t = meus[id] and true or false input[f.var] = t local l = t and r.tem or r.faltam l[#l + 1] = f.linha end
  for _, v in ipairs(D.escolhas) do input[v] = "None" end
  local usado = {}
  for v in spec:gmatch("<VariantOverride [^>]*>") do local ef, id = v:match('effectId="(%d+)"'), v:match('nodeId="(%d+)"')
    if id and meus[id] then usado[id] = true local op = D.efeitos[ef]
      if op then for _, o in ipairs(op) do input[o.var] = o.val r.escolhas[#r.escolhas + 1] = (o.val:gsub("%s*\n%s*", "; ")) end else r.semLeitura[#r.semLeitura + 1] = "ponto " .. id .. ", efeito " .. tostring(ef) end end
  end
  for id in pairs(meus) do if not D.fixas[id] and not usado[id] then r.semLeitura[#r.semLeitura + 1] = "ponto " .. id end end
  for _, l in pairs(r) do table.sort(l) end
  return r
end
