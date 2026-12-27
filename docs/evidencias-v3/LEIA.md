# Evidências da auditoria do motor V3

- `V3-<Ascensão>/`: todos os resultados em JSON das seis ascensões (buscas, montagens, combates, migrações, planos e orçamentos).
- `EX/`: a busca completa usada para conferir a busca em etapas.
- `REF-<Ascensão>/` e `ref-*.txt`: as habilidades dos guias, montadas pelo nosso motor.
- `testes/`: a saída de cada arquivo de teste da última rodada.
- `geradores/`: os programas que montaram o relatório e a lista dos testes. O caminho da pasta foi trocado por `./`.

Os registros de texto que o Path of Building escreve durante a conta (vários GB) não estão aqui: são mensagens de carregamento, e o resultado de cada conta está no JSON.
Os resultados antigos, feitos antes do conserto do dano falso, também ficaram de fora porque não valem mais.

O relatório cita o commit 74f7764, o último do motor. O commit seguinte só acrescenta o relatório e estas evidências, enviados depois a pedido do dono do projeto.
