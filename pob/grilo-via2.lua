-- Entrada da segunda via de descoberta (grilo-combinar.lua). O motor de sempre, grilo-otimizar.lua, não é alterado: este arquivo o lê e acrescenta,
-- só na memória, o modo que entrega as peças dele à nova via. Assim os resultados publicados continuam amarrados ao mesmo motor.
-- luajit grilo-via2.lua combinar <passo> ...
local RAMO = [==[
elseif modo == "combinar" then -- passo, resto: a segunda via de descoberta, por combinações (grilo-combinar.lua). Não mexe na busca de sempre
  local X = { DISPARO = DISPARO, ligar = ligar, unicos = unicos, SUPORTES = SUPORTES, LINHAGEM = LINHAGEM, ARMAS = ARMAS, log = log, gravar = gravar, ler = function(c) return json.decode(ler(c)) end, ehp = ehp, faltaAtributos = faltaAtributos,
    gemaPorNome = gemaPorNome, instancia = instancia, preparar = preparar, rawItem = rawItem, arvoreGulosa = arvoreGulosa, revisar = revisar, combinar = combinar, nosAlocados = nosAlocados, variantesDe = variantesDe, comVariantes = comVariantes, ascNoNivel = ascNoNivel, soquetes = soquetesNoNivel, itensModelo = itensTopoRaros, equipar = equipar, limparArmas = limparArmas, itensArma = itensArma, elementoTags = elementoTags, melhorParte = melhorParte, suportesGulosos = suportesGulosos,
    acertar = acertarAtributos, nosDaAscensao = nosDaAscensao, otimizar = function(...) return otimizarCandidato(...) end, montarVencedor = montarVencedor, itensTopo = itensTopo, itensTopoRaros = itensTopoRaros, unicosDoEspaco = unicosDoEspaco,
    habilidades = habilidadesPermitidas, ehDano = ehDanoPrincipal, armasDaGema = armasDaGema, nivelDoTier = nivelDoTier, nivelGema = nivelGema, indiceGrupo = indiceGrupo, pontosNoNivel = pontosNoNivel, linhasDoItem = linhasDoItem,
    antes = { dps = dps, nota = nota, calcular = calcular, montarGrupo = montarGrupo, reconstruir = reconstruir, topoDoEspaco = topoDoEspaco, melhorUnico = melhorUnico },
    grupo = function() return grupo end, usarGrupo = function(g) grupo = g end, nivelFim = function(L) if L then NIVEL_FIM = L end return NIVEL_FIM end, obriga = function() return OBRIGA end }
  X.vida1, X.pegarKeystone, X.CI, X.PORNOME, X.pontosUsados = function(v) VIDA1 = v and true or false end, pegarKeystone, CI, gemaPorNome, pontosUsados
  X.montar1 = function(g, s) montarGrupo(g, 20, s) end
  X.montarNivel = function(g, n, s) montarGrupo(g, n, s) end
  function X.trocar(t)
    dps = t.dps or dps nota = t.nota or nota calcular = t.calcular or calcular montarGrupo = t.montarGrupo or montarGrupo reconstruir = t.reconstruir or reconstruir
    topoDoEspaco = t.topoDoEspaco or topoDoEspaco melhorUnico = t.melhorUnico or melhorUnico
  end
  local ok, erro = xpcall(function() assert(loadfile("grilo-combinar.lua"))(X)[a1](a2, a3, a4, a5, a6, a7, a8) end, debug.traceback)
  if not ok then log("ERRO", erro) io.stderr:write(tostring(erro), "\n") os.exit(1) end
]==]
-- O Path of Building calcula o reembolso de energia, mas não mostra o custo médio nem a taxa antes da recarga. Só na memória, a conta dele passa a informar isso.
GRILO_FONTES = {}
package.preload["Modules.CalcTriggers"] = function(...)
  local a = assert(io.open("Modules/CalcTriggers.lua", "rb")) local s = a:read("*a"):gsub("\r\n", "\n") a:close()
  local function troca(alvo, novo) local i, j = s:find(alvo, 1, true) assert(i and not s:find(alvo, j, true), "CalcTriggers.lua mudou: refaça a leitura da energia") s = s:sub(1, i - 1) .. novo .. s:sub(j + 1) end
  -- cada estado dá uma energia diferente: guarda a taxa e a energia de cada um, que o Path of Building troca pela média
  local soma = "return (shockRate * shockEnergy + igniteRate * igniteEnergy + freezeRate * freezeEnergy) / rate, rate, breakdown"
  troca(soma, "GRILO_FONTES[rate] = { { shockRate, shockEnergy }, { igniteRate, igniteEnergy }, { freezeRate, freezeEnergy } } " .. soma)
  local taxa = "output.SkillTriggerRate = m_min(eventRate / events, triggerRateCap)"
  troca(taxa, taxa .. " output.GriloFontes, output.GriloBase, output.GriloSemTeto, output.GriloCustoMedio, output.GriloPorEvento, output.GriloEventos, output.GriloReembolso, output.GriloMeioCusto = GRILO_FONTES[eventRate], baseEnergyPerEvent, eventRate / events, averageCost, energyPerEvent, eventRate, refundChance, consumeHalfChance")
  return assert(loadstring(s, "@Modules/CalcTriggers.lua"))(...)
end
local f = assert(io.open("grilo-otimizar.lua", "rb")) local s = f:read("*a"):gsub("\r\n", "\n") f:close()
local onde = 'elseif modo == "gemas" then exportarGemas(a1)'
local i = s:find(onde, 1, true) assert(i and not s:find(onde, i + 1, true), "grilo-otimizar.lua mudou: a entrada da segunda via não achou o lugar")
local fim = s:find('elseif modo == "combinar" then', 1, true) -- cópia antiga com o modo dentro: não acrescenta de novo
return assert(loadstring(fim and s or s:sub(1, i - 1) .. RAMO .. s:sub(i), "@grilo-otimizar.lua"))(...)
