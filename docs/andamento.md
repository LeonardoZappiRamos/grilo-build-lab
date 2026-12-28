# Onde o projeto está

Atualizado em 28 de dezembro de 2026.

> **Em obras.** Ainda estamos arrumando muita coisa. O código daqui é trabalho em andamento: pode ter erro, os números podem mudar e nada foi testado dentro do jogo. Para usar o app, baixe a versão publicada em [Releases](https://github.com/OhGrilo/grilo-build-lab/releases/latest), que hoje é a **0.3.5**. Veja as [atualizações](atualizacoes.md).

## Feito na 0.3.5 (28/12)

### Correções da conta
- Efeitos como crítico recente, Shock e Ignite contam pelo tempo em que ficam ligados. Acaba o dano exagerado perto do limite.
- Leitura do personagem com todas as habilidades, lacaios, missões e Affinities.
- Trocas conferidas nos dois conjuntos de armas.

### Melhorar a build atual
- Três compras lado a lado: econômica, intermediária e máxima, com raros e únicos na mesma disputa.
- Compara ficar como está, só itens, só gemas, só árvore e tudo junto. Também sabe dizer "fique como está".
- Avisa quando a peça nova tira algo de que a build depende, como roubo de vida, Parry ou atributo.
- "Quero exatamente isto": o jogador marca o que a peça precisa ter.

### Do zero ao endgame
- Caminho completo, com etapa intermediária e investimento máximo.
- Troca de build passo a passo, com antes e depois.
- Builds recalculadas: 41 ficaram melhores.
- Recálculo geral de 28/12: 87 das 397 builds e 12 das 26 de endgame mudaram.
- Pontos trancados da árvore não entram mais nas builds.

### Motor novo de descoberta (só no código, sem tela no app)
- Procura builds por combinações de habilidade, gatilho, itens e árvore.
- Conta energia dos gatilhos, mana e dano em 3, 30 e 60 segundos.
- Corrigido um dano falso em habilidades de várias partes com gatilho.
- Testado em seis ascensões: Stormweaver, Master at Arms, Invoker, Titan, Deadeye e Lich.

## O que ainda falta

### Antes de refazer as contas de todas as ascensões
- **Descobrir por que as builds prontas repetem.** A mesma habilidade vence com a mesma arma em quase todas as ascensões, sinal de que a ascensão pesa pouco na escolha.
- O orçamento quase não muda de 5 a 100 Divines e não chega à build avançada.
- A montagem às vezes para em uma solução ruim quando existe outra bem melhor.
- Medir no jogo o tempo dos 10 estágios da Flameblast e se a magia disparada por gatilho gasta mana.
- Receber a auditoria independente e corrigir o que ela apontar.

### Depois disso
- Refazer as seis ascensões como prova e só então as 27.
- Criar a tela do motor novo no app.
- Trocar, em alguns guias, as habilidades que não combinam com a arma.
- Repetir as buscas no mercado real: até agora foi uma busca, com um personagem.
- Colocar as joias únicas na disputa. Quase todas ainda estão de fora.

### Limites que já conhecemos
- **Nenhuma build foi testada dentro do jogo.** Os números servem para comparar, não como dano exato.
- Algumas builds avançadas ainda têm resistência de elemento abaixo de 74%.
- Dezessete habilidades têm número de acertos incerto e contam só um.
- Alguns gatilhos não têm como ser calculados: Barrier Invocation, Cast on Charm Use e Cast on Melee Stun.
- As habilidades dos guias conhecidos rendem bem menos na nossa conta do que as nossas campeãs. Isso ainda precisa ser explicado.

## Para quem quer os detalhes

- [Auditoria V4, com o recálculo geral](AUDITORIA-V4.md)
- [Auditoria do motor de descoberta](AUDITORIA-MOTOR-DESCOBERTA-V3.md) e as [evidências](evidencias-v3/LEIA.md)
- [Mercado e migração](relatorio-mercado-e-migracao.md) e as [7 etapas](relatorio-etapas.md)
- [Lista de pedidos](lista-de-pedidos.md)
