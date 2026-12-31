## O que mudou na 0.3.6

31 de dezembro de 2026. Foco em simplicidade e navegação guiada para iniciantes.

### Melhorado
- **Modo Iniciante vs. Modo Avançado:** no caminho "Começar do zero", o app abre com as 3 abas essenciais (`Agora`, `Passo a passo` e `Árvore`), com um botão para alternar para todas as abas avançadas a qualquer momento.
- **Entrada guiada:** destaque para "Começar do zero", botão "Trocar objetivo", passo a passo curto para copiar o link do `poe.ninja` / `Path of Building` e painel de conta PoE 2 (OAuth) recolhido no cabeçalho.
- **Builds prontas primeiro:** o seletor de habilidade mostra por padrão o guia pronto de abertura imediata, deixando combinações personalizadas (~15 min) em opção separada.
- **Quanto vale meu item e Melhorar:** caixa de `Ctrl+V` no topo de "Quanto vale meu item" e avisos recolhidos em "Melhorar".
- **Acessibilidade, mobile e desempenho:** navegação por teclado nas abas (`tablist`), correção de rolagem em tabelas, alvos de toque `>= 44px` no mobile e menos realocações no canvas da árvore.

---

## O que mudou na 0.3.5

28 de dezembro de 2026. Esta lista reúne tudo o que foi feito depois da 0.3.4.

### Corrigido
- **Dano exagerado perto do limite de crítico.** Crítico recente, Shock, Ignite, Poison, Bleeding, cargas e Rage contavam como sempre ligados ou nunca ligados. Agora contam pelo tempo em que ficam ligados. Na Reap da Blood Mage, a joia Flesh Crucible aparecia com +104,6% de dano; o certo é +52,4%.
- **Leitura do personagem.** O app lê todas as habilidades, inclusive as de lacaio e companheiro, conta as missões, as Affinities e as peças de base nova, e avisa quando falta alguma informação. De 12 personagens comparados com o site de origem, 11 batem em tudo.
- **Trocas recomendadas** são conferidas nos dois conjuntos de armas. O app não sugere mais compra pelo dano quando não sabe calcular quem mata.
- **Pontos trancados da árvore** saíram das builds prontas e do passo a passo.
- **Eviscerate do Master at Arms** com espada de duas mãos voltou para a disputa.
- **Dano multiplicado por engano** em habilidade de várias partes com gatilho.
- **Como jogar:** cada fase mostra só habilidades da arma daquela fase.

### Recalculado
- **397 builds e o endgame das 26 ascensões**, com as regras corrigidas. Neste último recálculo, 87 builds e 12 endgames mudaram. Nenhum endgame ficou pior que o anterior, medido na mesma regra.
- As maiores mudanças de endgame: Acolyte of Chayula, Infiltrator e Disciple of Varashta.

### Novo
- **Três compras lado a lado** em "Melhorar": econômica, intermediária e máxima, com raros e únicos na mesma disputa. O app também sabe dizer "fique como está".
- **"Quero exatamente isto":** você marca o que a peça precisa ter.
- **Caminho completo do zero ao endgame**, com a troca de build passo a passo.
- **Joia das Affinities** nos guias, com as linhas que servem a cada build.

### Ainda sem conferência completa
- **Nada foi medido dentro do jogo.** Os números são do Path of Building e servem para comparar.
- **As builds prontas repetem demais.** Snipe vence com arco nas 26 ascensões, por exemplo. É sinal de falha na escolha, ainda em investigação.
- **Flameblast vence o endgame das 26 ascensões.** A conta foi conferida à mão, mas o tempo de carregar os 10 estágios não foi medido no jogo.
- **Acolyte of Chayula de cajado** conta com 10 chamas roxas. Sem elas, o dano da build de campanha cai de 467 mil para 180 mil.
- O dano do Squire e de outros aliados com peças próprias não é calculado.
- O filtro de drops e a janelinha de preço seguem com os testes no jogo pendentes.

O relatório completo está em [AUDITORIA-V4.md](https://github.com/OhGrilo/grilo-build-lab/blob/main/docs/AUDITORIA-V4.md), e o histórico em [atualizacoes.md](https://github.com/OhGrilo/grilo-build-lab/blob/main/docs/atualizacoes.md).

O **PQP (Poe que Pariu)** é o novo nome do Grilo Build Lab.

Planejador de builds de Path of Exile 2, em português. Gratuito, roda no seu computador e não pede senha nem a sua conta do jogo.

## Como instalar

1. Baixe o **PQP-….zip**, logo abaixo em **Assets**. Os arquivos "Source code" não servem para usar o app.
2. Clique com o botão direito no arquivo, **Extrair tudo**, e escolha uma pasta fácil, por exemplo `C:\PQP`.
3. Dê dois cliques em **Abrir PQP** e deixe a janela preta aberta.

O **Guia do PQP.pdf**, também abaixo, tem o passo a passo, a parte de segurança e a solução dos problemas comuns.

## Leia antes de usar

- **Baixe só desta página.** Se alguém mandar o app por outro link, não abra.
- O Windows pode mostrar "O Windows protegeu o computador", porque o app não tem assinatura digital paga. Clique em **Mais informações** e **Executar assim mesmo**.
- **Os números são estimativas** e as builds prontas não foram testadas dentro do jogo. Use para comparar opções.
- **As builds prontas são um ponto de partida, não as melhores do jogo.** A mesma habilidade ainda repete em quase todas as ascensões para cada arma, e estamos investigando o motivo.
- O botão **Achar a melhor para mim** consulta o mercado oficial de um jeito que a Grinding Gear Games não autoriza para programas de fora. O app avisa antes, e o uso é opcional. Dá para fazer a mesma conta colando a página.

Projeto de fãs, sem ligação com a Grinding Gear Games.
