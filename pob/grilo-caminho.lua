-- Do nível 1 ao investimento máximo: progressão sem comércio, troca segura entre duas builds quaisquer e o que cada orçamento compra.
-- Toda foto é a build inteira recalculada. "Legal" quer dizer: nada desligado por falta de atributo ou Espírito, e resistências que não pioram abaixo de 74 (um ponto a menos que o teto muda pouco e uma runa resolve).
local X, M, I = ...
local floor, max, min, ln = math.floor, math.max, math.min, math.log
local ATR = { "Str", "Dex", "Int" }
local function foto(o) o = o or I.calcular(nil)
  local r = { dps = I.dps(o), rajada = I.bruto(o), ehp = X.ehp(o), nota = I.nota(o), falta = X.faltaAtributos(o), espiritoLivre = o.SpiritUnreserved or 0, res = { o.FireResist or 0, o.ColdResist or 0, o.LightningResist or 0, o.ChaosResist or 0 }, vida = o.Life, escudo = o.EnergyShield, sustenta = o.GriloSustenta, atr = {}, pede = {} }
  for _, k in ipairs(ATR) do r.atr[k], r.pede[k] = o[k] or 0, o["Req" .. k] or 0 end return r end
local function motivos(p, base) local l = {}
  if p.falta > 0.01 then for _, k in ipairs(ATR) do local f = p.pede[k] - p.atr[k] if f > 0.01 then l[#l + 1] = ("faltam %d de %s"):format(math.ceil(f), ({ Str = "Força", Dex = "Destreza", Int = "Inteligência" })[k]) end end end
  if p.espiritoLivre < 0 and p.espiritoLivre < (base and base.espiritoLivre or 0) then l[#l + 1] = ("faltam %d de Espírito"):format(-p.espiritoLivre) end
  if base then for k = 1, 3 do if p.res[k] < 74 and p.res[k] < base.res[k] - 0.5 then l[#l + 1] = ("resistência a %s cai para %d%%"):format(({ "fogo", "frio", "raio" })[k], p.res[k]) end end end
  if p.dps <= 0 then l[#l + 1] = "a habilidade principal para de funcionar" end
  return l end
M.motivos = motivos
local ESP = { "Weapon 1", "Weapon 2", "Helmet", "Body Armour", "Gloves", "Boots", "Belt", "Amulet", "Ring 1", "Ring 2", "Ring 3" }
local function vestidos() local t = {} for _, s in ipairs(ESP) do local sl = build.itemsTab.slots[s] local it = sl and build.itemsTab.items[sl.selItemId] if it then t[s] = { slot = s, raw = it.raw, nome = it.title and it.rarity == "UNIQUE" and it.title or it.baseName, base = it.baseName, unico = it.rarity == "UNIQUE" or nil, id = sl.selItemId } end end return t end
local function por(slot, p) if p then X.equipar({ { slot = slot, raw = p.raw } }) elseif build.itemsTab.slots[slot] then build.itemsTab.slots[slot]:SetSelItemId(0) end end
local function acerta() X.acertar() end -- ponto de atributo troca de cor de graça: cada foto usa a melhor distribuição

-- Troca de A para B. Devolve o que já pode ser vestido em A, o menor conjunto que precisa estar na mão antes de abandonar A, e as compras seguintes.
function M.migrar(classe, asc, arqA, arqB, saida)
  local A, B = X.ler(arqA), X.ler(arqB) local r = { classe = classe, ascensao = asc, de = A.spec and A.spec.nome, para = B.spec and B.spec.nome, deInvest = A.invest, paraInvest = B.invest, usarJa = {}, guardar = {}, depois = {}, pendente = {} }
  M.remontar(classe, asc, B) acerta() local fB, itB = foto(), vestidos()
  M.remontar(classe, asc, A) acerta() local fA, itA = foto(), vestidos() r.antes, r.fim = fA, fB
  if #motivos(fA) > 0 then r.pendente[#r.pendente + 1] = "a build de partida já começa desligada: " .. table.concat(motivos(fA), ", ") end
  if #motivos(fB) > 0 then r.pendente[#r.pendente + 1] = "a build de chegada não fecha: " .. table.concat(motivos(fB), ", ") end
  local novos = {} for _, s in ipairs(ESP) do if (itB[s] and itB[s].raw) ~= (itA[s] and itA[s].raw) then novos[#novos + 1] = s end end
  -- 1) peças da build nova que já servem na de hoje, uma por vez, sem desligar nada
  local at, hoje, usou = fA, {}, {} for s, p in pairs(itA) do hoje[s] = p end
  local andou = true while andou do andou = false local melhor, mv, mf
    for _, s in ipairs(novos) do if not usou[s] and itB[s] and not s:find("Weapon") then por(s, itB[s]) I.reconstruir() acerta() local p = foto()
      if #motivos(p, at) == 0 and p.dps >= 0.97 * at.dps and p.ehp >= 0.97 * at.ehp and p.nota > at.nota + 0.005 and (not mv or p.nota > mv) then melhor, mv, mf = s, p.nota, p end
      por(s, hoje[s]) end end
    if melhor then por(melhor, itB[melhor]) I.reconstruir() acerta() hoje[melhor] = itB[melhor] usou[melhor] = true andou = true
      r.usarJa[#r.usarJa + 1] = { slot = melhor, nome = itB[melhor].nome, unico = itB[melhor].unico, base = itB[melhor].base, dano = 100 * (mf.dps / at.dps - 1), defesa = 100 * (mf.ehp / at.ehp - 1), foto = mf } at = mf end end
  r.hojeMelhorado = at
  -- 2) a build nova completa; tira cada peça que ainda falta comprar e devolve a de hoje enquanto a build continuar inteira e melhor que a atual
  M.remontar(classe, asc, B) acerta()
  local precisa, sobra = {}, {} for _, s in ipairs(novos) do if not usou[s] and itB[s] then precisa[s] = true end end
  local function serve(p) return #motivos(p, at) == 0 and p.dps >= at.dps and p.ehp >= min(0.9 * at.ehp, 104000) end
  local cheia = foto() r.novaCompleta = cheia
  if not serve(cheia) then r.pendente[#r.pendente + 1] = "nem completa a build nova supera a atual com segurança: " .. (table.concat(motivos(cheia, at), ", ") ~= "" and table.concat(motivos(cheia, at), ", ") or ("dano muda %+.0f%% e defesa muda %+.0f%%. Só troque se aceitar essa perda"):format(100 * (cheia.dps / at.dps - 1), 100 * (cheia.ehp / at.ehp - 1))) end
  if serve(cheia) then
    local mexeu = true while mexeu do mexeu = false local melhor, mp for _, s in ipairs(novos) do if precisa[s] then
        por(s, hoje[s]) I.reconstruir() acerta() local p = foto() if serve(p) and (not mp or p.nota > mp.nota) then melhor, mp = s, p end por(s, itB[s]) end end
      if melhor then por(melhor, hoje[melhor]) I.reconstruir() acerta() precisa[melhor] = nil sobra[#sobra + 1] = melhor mexeu = true end end
    I.reconstruir() acerta() r.noDiaDaTroca = foto()
    if #motivos(r.noDiaDaTroca, at) > 0 then r.pendente[#r.pendente + 1] = "no dia da troca: " .. table.concat(motivos(r.noDiaDaTroca, at), ", ") end
    for _, s in ipairs(novos) do if precisa[s] then -- por que esta peça é indispensável: tira só ela e vê o que quebra
      por(s, hoje[s]) I.reconstruir() acerta() local p = foto() local m = motivos(p, at) if #m == 0 then m = { p.dps < at.dps and ("o dano ficaria %d%% abaixo do atual"):format(floor(100 - 100 * p.dps / at.dps)) or ("a defesa ficaria %d%% abaixo da atual"):format(floor(100 - 100 * p.ehp / at.ehp)) } end
      por(s, itB[s]) r.guardar[#r.guardar + 1] = { slot = s, nome = itB[s].nome, unico = itB[s].unico, base = itB[s].base, porque = m } end end
    I.reconstruir() acerta()
    -- 3) o que sobrou, na ordem que mais rende; nenhuma compra pode desligar a build
    local f = foto() while #sobra > 0 do local mk, mf for k, s in ipairs(sobra) do por(s, itB[s]) I.reconstruir() acerta() local p = foto() if #motivos(p, f) == 0 and (not mf or p.nota > mf.nota) then mk, mf = k, p end por(s, hoje[s]) end
      if not mk then for _, s in ipairs(sobra) do r.pendente[#r.pendente + 1] = itB[s].nome .. " só pode entrar junto com outra peça" end break end
      local s = table.remove(sobra, mk) por(s, itB[s]) I.reconstruir() acerta() r.depois[#r.depois + 1] = { slot = s, nome = itB[s].nome, unico = itB[s].unico, base = itB[s].base, dano = 100 * (mf.dps / f.dps - 1), defesa = 100 * (mf.ehp / f.ehp - 1), foto = mf } f = mf end
  end
  -- 4) árvore: o que sai e o que entra
  local a, b, sai, entra = {}, {}, 0, 0 for _, id in ipairs(A.principal or {}) do a[id] = true end for _, id in ipairs(B.principal or {}) do b[id] = true if not a[id] then entra = entra + 1 end end for id in pairs(a) do if not b[id] then sai = sai + 1 end end
  local aa, sa = {}, 0 for _, id in ipairs(B.ascensaoNos or {}) do aa[id] = true end for _, id in ipairs(A.ascensaoNos or {}) do if not aa[id] then sa = sa + 1 end end
  r.arvore = { reembolsar = sai, pegar = entra, ascensaoReembolsar = sa } r.compras = #r.guardar r.trocaSegura = #r.pendente == 0
  X.gravar(saida, r)
end

---------------------------------------------------------------- do zero: sem dinheiro, só o que se acha pelo caminho
local NIVEIS = { 4, 9, 16, 28, 40, 50, 58, 65 }
local function frascoDoNivel(L) local m for _, b in pairs(data.itemBases) do if b.type == "Flask" and b.flask and b.flask.mana and not b.hidden and (b.req and b.req.level or 1) <= L and (not m or b.flask.mana > m.mana) then m = { mana = b.flask.mana, dura = b.flask.duration, usos = floor((b.flask.chargesMax or 75) / (b.flask.chargesUsed or 10)) } end end return m end
function M.progresso(classe, asc, arqSpec, qual, saida)
  local spec = X.ler(arqSpec)[tonumber(qual)] local g = data.gems[spec.id] local fim, nos, ascN, out = X.nivelFim(), {}, {}, {}
  local F0 = { mana = I.FRASCO.mana, dura = I.FRASCO.dura, usos = I.FRASCO.usos } local ordem, oa = {}, {}
  if I.INCERTAS[g.name] then I.porAcertos(g.name, 1) end
  for _, L in ipairs(NIVEIS) do
    local abre = X.nivelDoTier(g) if abre <= L then
      X.nivelFim(L) local fr = frascoDoNivel(L) if fr then I.FRASCO.mana, I.FRASCO.dura, I.FRASCO.usos = fr.mana, fr.dura, fr.usos end
      I.P(nil, true) I.kit(nil, true) X.vida1(false)
      X.preparar(classe, asc, L)
      local l = {} for _, t in ipairs({ nos, ascN }) do for _, id in ipairs(t) do l[#l + 1] = id end end
      if #l > 0 then local tree = build.spec.tree local ai = tree.ascendNameMap[asc] build.spec:ImportFromNodeList(nil, tree.classNameMap[classe], ai and ai.ascendClassId or 0, 0, l, {}, {}, {}, "1_0") X.equipar(X.DISPARO.corpo(classe, asc, L)) end
      I.armar(spec.arma, L, g) X.montarNivel(g, X.nivelGema(g, L), {}) X.melhorParte()
      local n = X.soquetes(L) X.suportesGulosos(n, L) X.melhorParte()
      local antes = #ordem if X.ascNoNivel(L) > 0 then X.arvoreGulosa(X.ascNoNivel(L), asc, oa) end X.arvoreGulosa(X.pontosNoNivel(L), nil, ordem)
      X.suportesGulosos(n, L) X.melhorParte() acerta()
      nos, ascN = X.nosAlocados(false), X.nosAlocados(true)
      local f = foto() local sup = {} for k, x in ipairs(X.grupo().gemList) do if k > 1 then sup[#sup + 1] = x.gemData.name end end
      local novosP = {} for k = antes + 1, #ordem do novosP[#novosP + 1] = { nome = ordem[k].nome, tipo = ordem[k].tipo, caminho = ordem[k].caminho } end
      f.nivel, f.nivelGema, f.suportes, f.pontos, f.passivas, f.desligada, f.itens = L, X.nivelGema(g, L), sup, #nos, novosP, #motivos(f) > 0 and motivos(f) or nil, {}
      for s, p in pairs(vestidos()) do f.itens[#f.itens + 1] = { slot = s, base = p.base } end
      f.principal, f.ascensaoNos = nos, ascN out[#out + 1] = f
      X.log("nível", L, spec.gema, floor(f.dps), floor(f.ehp), f.sustenta)
    end end
  X.nivelFim(fim) for k, v in pairs(F0) do I.FRASCO[k] = v end
  X.gravar(saida, { spec = spec, abre = X.nivelDoTier(g), etapas = out })
end

-- Com que habilidade começar: todas as que abrem até o nível 9, com arma comum daquele nível, dois suportes e nenhum ponto na árvore
function M.comecos(classe, asc, arqA, saida, parte)
  local i, n = parte:match("(%d+)/(%d+)") i, n = tonumber(i), tonumber(n) local fim, L, out = X.nivelFim(), 9, {}
  X.nivelFim(L) local fr = frascoDoNivel(L) if fr then I.FRASCO.mana, I.FRASCO.dura, I.FRASCO.usos = fr.mana, fr.dura, fr.usos end
  for k, e in ipairs(X.habilidades(arqA, asc, true)) do local g = data.gems[e.id] if k % n == i and X.nivelDoTier(g) <= L then
    local ok, erro = pcall(function()
      I.P(nil, true) I.kit(nil, true) X.vida1(false) X.preparar(classe, asc, L) I.armar(e.arma, L, g) if I.INCERTAS[g.name] then I.porAcertos(g.name, 1) end
      X.montarNivel(g, X.nivelGema(g, L), {}) X.melhorParte() X.suportesGulosos(2, L) X.melhorParte() acerta()
      local f = foto() if #motivos(f) == 0 then out[#out + 1] = { gema = e.gema, id = e.id, arma = e.arma, tipo = e.tipo, tags = e.tags, suportes = {}, dps = f.dps, ehp = f.ehp, nota = f.nota, sustenta = f.sustenta, abre = X.nivelDoTier(g) } end
    end) if not ok then X.log("erro começo", e.gema, erro) end
  end end
  X.nivelFim(fim) X.gravar(saida, { comecos = out })
end

---------------------------------------------------------------- orçamentos: o que cada bolso compra, com preço público dos únicos. Raro não tem preço público e entra sem valor
function M.orcamento(classe, asc, arq, arqPrecos, saida, arqAlvo)
  local m, pr = X.ler(arq), X.ler(arqPrecos) local limites = { 1, 5, 10, 25, 50, 100, 1e9 }
  M.remontar(classe, asc, m) acerta() local f0, it0 = foto(), vestidos()
  local r = { base = f0, orcamentos = {}, unidade = "Divine", mercadoEm = pr.em, semPreco = {} } local uni = {}
  for _, s in ipairs(ESP) do local at = it0[s] if at then local slotDb = s == "Ring 2" and "Ring 1" or s
    for _, u in ipairs(X.unicosDoEspaco(slotDb, build.itemsTab.items[at.id])) do local p = pr.itens[u.nome .. "|" .. (u.item.baseName or "")] or pr.itens[u.nome] if p then uni[#uni + 1] = { slot = s, nome = u.nome, item = u.item, preco = p, linhas = X.linhasDoItem(u.item) } elseif s ~= "Ring 2" then r.semPreco[#r.semPreco + 1] = u.nome end end end end
  -- cada único sozinho na build de hoje: é daqui que saem as três opções por espaço
  r.testes = {} for _, u in ipairs(uni) do X.equipar({ { slot = u.slot, raw = u.item.raw } }) I.reconstruir() local ok, p = pcall(foto) if ok then local g = p.nota - f0.nota if g > 0.005 then acerta() p = foto() end
      r.testes[#r.testes + 1] = { slot = u.slot, nome = u.nome, base = u.item.baseName, preco = u.preco, linhas = u.linhas, nota = p.nota - f0.nota, dano = 100 * (p.dps / f0.dps - 1), defesa = 100 * (p.ehp / f0.ehp - 1), atributos = { Str = p.atr.Str - f0.atr.Str, Dex = p.atr.Dex - f0.atr.Dex, Int = p.atr.Int - f0.atr.Int }, res = { p.res[1] - f0.res[1], p.res[2] - f0.res[2], p.res[3] - f0.res[3], p.res[4] - f0.res[4] }, espirito = p.espiritoLivre - f0.espiritoLivre, sai = it0[u.slot].nome, desliga = motivos(p, f0) } end
    por(u.slot, it0[u.slot]) end I.reconstruir() acerta()
  -- daqui em diante só as que têm chance em cada espaço: as melhores no geral, as que mais dão atributo e as que mais dão resistência
  do local por = {} for k, x in ipairs(r.testes) do x.k = k por[x.slot] = por[x.slot] or {} table.insert(por[x.slot], x) end local fica = {}
    local function topo(l, n, v) table.sort(l, function(a, b) local p, q = v(a), v(b) if p ~= q then return p > q end return a.nome < b.nome end) for k = 1, min(n, #l) do fica[l[k].slot .. l[k].nome] = true end end
    for _, l in pairs(por) do topo(l, 12, function(x) return x.nota end) topo(l, 4, function(x) return x.atributos.Str + x.atributos.Dex + x.atributos.Int end) topo(l, 4, function(x) return x.res[1] + x.res[2] + x.res[3] end) end
    local novo = {} for _, u in ipairs(uni) do if fica[u.slot .. u.nome] then novo[#novo + 1] = u end end uni = novo r.consideradas = #novo for _, x in ipairs(r.testes) do x.k = nil end end
  local gasto, comprados, f, ocupa
  local function voltaTudo(oc) for s in pairs(it0) do if oc and oc[s] then X.equipar({ { slot = s, raw = oc[s].item.raw } }) else por(s, it0[s]) end end I.reconstruir() acerta() end
  -- compra enquanto melhorar. porPreco: primeiro o que mais rende por Divine; senão, primeiro o que mais rende, custe o que custar dentro do limite
  local reparos, barrou = 0, {}
  local function linhaCompra(lim, u, antes, p, f, par)
    return { orcamento = lim < 1e9 and lim or "ilimitado", slot = u.slot, nome = u.nome, base = u.item.baseName, preco = u.preco, sai = antes and antes.nome or it0[u.slot].nome, linhas = u.linhas, dano = 100 * (p.dps / f.dps - 1), defesa = 100 * (p.ehp / f.ehp - 1), atributos = { Str = p.atr.Str - f.atr.Str, Dex = p.atr.Dex - f.atr.Dex, Int = p.atr.Int - f.atr.Int }, res = { p.res[1] - f.res[1], p.res[2] - f.res[2], p.res[3] - f.res[3], p.res[4] - f.res[4] }, espirito = p.espiritoLivre - f.espiritoLivre, junto = par and par.nome or nil }
  end
  local function comprar(lim, porPreco) reparos = 0
    local seguir = true while seguir do seguir = false
      local l, n0 = {}, I.nota(I.calcular(nil))
      for _, u in ipairs(uni) do local volta = ocupa[u.slot] and ocupa[u.slot].preco or 0 if u.preco + gasto - volta <= lim and not (ocupa[u.slot] and ocupa[u.slot].nome == u.nome) then local rep = false for _, c in pairs(ocupa) do if c.nome == u.nome then rep = true end end
        if not rep then local ok, o = pcall(I.calcular, { repSlotName = u.slot, repItem = u.item }) if ok then local g = I.nota(o) - n0 if g > 0.01 then l[#l + 1] = { u = u, g = porPreco and g / (1 + max(0, u.preco - volta) / max(1, min(lim, 1000))) or g } end end end end end
      table.sort(l, function(a, b) if a.g ~= b.g then return a.g > b.g end return a.u.nome < b.u.nome end)
      for k = 1, min(8, #l) do local u = l[k].u local antes = ocupa[u.slot] X.equipar({ { slot = u.slot, raw = u.item.raw } }) I.reconstruir() acerta() local p = foto()
        local par, antes2
        -- falta só atributo: procura uma segunda peça que o reponha, para comprar as duas juntas
        if p.falta > 0.01 and p.nota > f.nota + 0.05 and reparos < 2 then reparos = reparos + 1 local bv, bn
          for _, v in ipairs(uni) do if v.slot ~= u.slot and v.nome ~= u.nome and not (ocupa[v.slot] and ocupa[v.slot].nome == v.nome) then local dupla = false for _, c in pairs(ocupa) do if c.nome == v.nome then dupla = true end end
            if not dupla and gasto + u.preco - (antes and antes.preco or 0) + v.preco - (ocupa[v.slot] and ocupa[v.slot].preco or 0) <= lim then local ok, o = pcall(I.calcular, { repSlotName = v.slot, repItem = v.item }) if ok and X.faltaAtributos(o) <= 0.01 then local n = I.nota(o) if not bn or n > bn then bv, bn = v, n end end end end end
          if bv then antes2 = ocupa[bv.slot] X.equipar({ { slot = bv.slot, raw = bv.item.raw } }) I.reconstruir() acerta() p, par = foto(), bv end end
        if #motivos(p, f) == 0 and p.nota > f.nota + 0.01 and p.ehp >= 0.8 * f.ehp then
          gasto = gasto + u.preco - (antes and antes.preco or 0) + (par and par.preco - (antes2 and antes2.preco or 0) or 0)
          comprados[#comprados + 1] = linhaCompra(lim, u, antes, p, f, par) if par then comprados[#comprados + 1] = linhaCompra(lim, par, antes2, p, f, u) ocupa[par.slot] = par end
          ocupa[u.slot] = u
          f = p seguir = true break
        else if p.nota > f.nota + 0.05 or p.dps > 1.03 * f.dps then barrou[u.nome] = { orcamento = lim < 1e9 and lim or "ilimitado", slot = u.slot, nome = u.nome, preco = u.preco, daria = 100 * (p.dps / f.dps - 1), impede = motivos(p, f) } end
          if antes then X.equipar({ { slot = u.slot, raw = antes.item.raw } }) else por(u.slot, it0[u.slot]) end if par then if antes2 then X.equipar({ { slot = par.slot, raw = antes2.item.raw } }) else por(par.slot, it0[par.slot]) end end I.reconstruir() acerta() end end
    end
  end
  local tem = { gasto = 0, comprados = {}, f = f0, ocupa = {} } -- o que o orçamento menor já comprou
  local function copiaT(t) local c = {} for k, v in pairs(t) do c[k] = v end return c end
  r.compras = {}
  local antesLim = 0
  for _, lim in ipairs(limites) do
    local novidade = antesLim == 0 for _, u in ipairs(uni) do if u.preco > antesLim - tem.gasto and u.preco <= lim then novidade = true end end antesLim = lim
    -- dois caminhos: seguir do que já foi comprado, ou guardar o dinheiro e ir direto na peça que mais rende. Fica o melhor
    local melhor = not novidade and { gasto = tem.gasto, comprados = tem.comprados, f = tem.f, ocupa = tem.ocupa, modo = "igual" } or nil
    if novidade then for _, modo in ipairs({ "continuar", "guardar" }) do local s = modo == "continuar" and tem or { gasto = 0, comprados = {}, f = f0, ocupa = {} }
      gasto, comprados, f, ocupa = s.gasto, { unpack(s.comprados) }, s.f, copiaT(s.ocupa) voltaTudo(ocupa) comprar(lim, modo == "continuar") comprar(lim, false)
      if not melhor or f.nota > melhor.f.nota + 0.01 then melhor = { gasto = gasto, comprados = comprados, f = f, ocupa = ocupa, modo = modo } end end end
    tem = melhor gasto, comprados, f, ocupa = melhor.gasto, melhor.comprados, melhor.f, melhor.ocupa
    local c = {} for s, u in pairs(ocupa) do c[#c + 1] = { slot = s, nome = u.nome, preco = u.preco } end table.sort(c, function(a, b) return a.slot < b.slot end)
    r.orcamentos[#r.orcamentos + 1] = { limite = lim < 1e9 and lim or "ilimitado", caminho = melhor.modo, gasto = gasto, dps = f.dps, ehp = f.ehp, falta = f.falta, espiritoLivre = f.espiritoLivre, res = f.res, pecas = c, compras = comprados }
  end
  -- a peça boa que ficou de fora, e o que falta para poder usar
  r.barradas = {} for _, x in pairs(barrou) do local tenho = false for _, c in pairs(ocupa) do if c.nome == x.nome then tenho = true end end if not tenho then r.barradas[#r.barradas + 1] = x end end table.sort(r.barradas, function(a, b) if a.daria ~= b.daria then return a.daria > b.daria end return a.nome < b.nome end)
  r.compras = tem.comprados X.gravar(saida, r)
end

-- Regressão de atributo: monta uma build que só fica ligada por causa de um amuleto único (o nome vem do teste) e a versão sem ele.
-- O peitoral escolhido é o que mais pede Força entre os que o amuleto consegue segurar e a árvore sozinha não.
function M.provaAtributo(classe, asc, arqM, amuleto, saiA, saiB)
  local m, u = X.ler(arqM) for n, x in pairs(main.uniqueDB.list) do if (x.title or n) == amuleto then u = x end end assert(u, "amuleto não existe nos dados")
  local corpos = {} for id, b in pairs(data.itemBases) do if b.type == "Body Armour" and b.req and (b.req.str or 0) > 40 and not id:find("Unique") then corpos[#corpos + 1] = { n = b.name or id, s = b.req.str } end end
  table.sort(corpos, function(a, b) if a.s ~= b.s then return a.s > b.s end return a.n < b.n end)
  local function raw(base) return "Rarity: RARE\nProva\n" .. base .. "\nImplicits: 0" end
  local function com(extra) local c = {} for k, v in pairs(m) do c[k] = v end c.atributos = nil c.itens = {} for _, x in ipairs(m.itens or {}) do c.itens[#c.itens + 1] = x end for _, x in ipairs(extra) do for k = #c.itens, 1, -1 do if c.itens[k].slot == x.slot then table.remove(c.itens, k) end end c.itens[#c.itens + 1] = x end return c end
  -- as peças da build não podem ocupar os dois espaços da prova
  m.spec.itens = {} m.spec.gatilho, m.spec.disparada = nil, nil m.suportesDisparo, m.efeitos = nil, nil
  for _, c in ipairs(corpos) do
    local A = com({ { slot = "Amulet", raw = u.raw }, { slot = "Body Armour", raw = raw(c.n) } })
    M.remontar(classe, asc, A) acerta() local fa = foto()
    if #motivos(fa) == 0 then por("Amulet", { raw = "Rarity: RARE\nProva\nStellar Amulet\nImplicits: 0\n+3 to Level of all Spell Skills\n60% increased Spell Damage" }) I.reconstruir() acerta() local fs = foto()
      if fs.falta > 1 then
        local B = com({ { slot = "Amulet", raw = "Rarity: RARE\nProva\nStellar Amulet\nImplicits: 0\n+3 to Level of all Spell Skills\n60% increased Spell Damage" }, { slot = "Body Armour", raw = "Rarity: RARE\nProva\nVile Robe\nImplicits: 0\n+120 to maximum Life\n60% increased Energy Shield" } })
        A.invest, B.invest = "com o amuleto", "sem o amuleto" X.gravar(saiA, A) X.gravar(saiB, B) print("peitoral", c.n, c.s, "falta sem o amuleto", fs.falta) return
      end
    end
  end
  error("nenhum peitoral serve para a prova")
end
-- por que uma peça não entrou: veste as compras de um orçamento, troca uma peça e mostra as duas fotos e o que impede
function M.porQue(classe, asc, arq, arqOrc, slot, nome, saida)
  M.remontar(classe, asc, X.ler(arq)) acerta() local it0, orc = vestidos(), X.ler(arqOrc) local ult = orc.orcamentos[#orc.orcamentos]
  local function unico(s, n) for _, u in ipairs(X.unicosDoEspaco(s == "Ring 2" and "Ring 1" or s, build.itemsTab.items[it0[s].id])) do if u.nome == n then return u end end end
  for _, c in ipairs(ult.pecas) do local u = unico(c.slot, c.nome) if u then X.equipar({ { slot = c.slot, raw = u.item.raw } }) end end I.reconstruir() acerta() local a = foto()
  local u = unico(slot, nome) local o = I.calcular({ repSlotName = slot, repItem = u.item }) local rapido = I.nota(o) X.equipar({ { slot = slot, raw = u.item.raw } }) I.reconstruir() acerta() local b = foto()
  X.gravar(saida, { antes = a, depois = b, rapido = rapido, impede = motivos(b, a), linhas = X.linhasDoItem(u.item), saiuPeca = it0[slot].nome })
end
