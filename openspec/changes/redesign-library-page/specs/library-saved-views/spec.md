# Spec Delta

## Purpose

Visões salvas da biblioteca guardadas na conta: criação a partir do estado atual, listagem na barra
lateral e no mobile, aplicação, edição, ordem e visão padrão.

## ADDED Requirements

### Requirement: Salvar visão

O dono SHALL poder salvar o estado atual (filtros, ordenação, agrupamento e layout) pelo diálogo
"Salvar visão": nome (1–80 caracteres), resumo "Esta visão guarda" com um chip por item, "Mostrar na
barra lateral" (padrão ligado) e "Abrir a biblioteca nesta visão". Salvar SHALL criar a visão em
`POST /v1/libraries/views` com a query da URL sanitizada.

#### Scenario: Criar visão
- **WHEN** o dono filtra por PC e tempo de jogo de 10 h ou mais em tabela e salva "PC · 10 h ou mais"
- **THEN** a visão é criada com essa query, aparece em "Visões salvas" com a contagem do servidor e fica ativa

#### Scenario: Limite
- **WHEN** o servidor responde `400` por limite de 50 visões
- **THEN** o diálogo mostra o erro e continua aberto

### Requirement: Aplicar e gerenciar visões

Clicar numa visão SHALL aplicar a query sanitizada (sem parâmetros desconhecidos e com no máximo uma
ordenação) e marcar a visão como ativa. O dono SHALL poder renomear, atualizar com o estado atual,
mostrar/ocultar na barra lateral, definir como padrão, reordenar e excluir visões. Abrir a própria
biblioteca sem parâmetros SHALL aplicar a visão padrão, se houver.

#### Scenario: Visão padrão
- **WHEN** o dono marcou "Para o Steam Deck" como padrão e abre `/library/<id>` sem parâmetros
- **THEN** a página carrega com a query dessa visão

#### Scenario: Visão com parâmetro obsoleto
- **WHEN** uma visão guarda `foo=1&sort=title&dir=asc`
- **THEN** aplicar a visão ignora `foo` e lista por título crescente

### Requirement: Visões no mobile

Na aba "Coleções" do mobile, "Visões salvas" SHALL aparecer como cartões horizontais (ícone, nome,
"<n> jogos") com "Editar", que abre a gestão das visões (renomear, padrão, barra lateral, ordem,
excluir).

#### Scenario: Abrir visão no mobile
- **WHEN** o dono toca no cartão "PC · 10 h ou mais"
- **THEN** a aba "Jogos" abre com a query da visão
