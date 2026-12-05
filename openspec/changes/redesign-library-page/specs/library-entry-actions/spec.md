# Spec Delta

## Purpose

Ações do dono sobre entradas da biblioteca sem sair da página: menu da capa, ações rápidas, painel do
jogo, multisseleção e ações em lote, em web e mobile.

## ADDED Requirements

### Requirement: Menu da capa

Para o dono, o botão ⋯ da capa, o clique direito na capa e o ⋯ da linha da tabela SHALL abrir o mesmo
menu: Mudar status (submenu com os cinco status, atalhos 1–5, marca no atual), Adicionar à coleção
(`C`), Adicionar aos/Remover dos favoritos (`F`), Editar entrada (`E`), Trocar capa, Visibilidade
(submenu), Abrir página do jogo, Copiar link e Remover da biblioteca (com confirmação). Os atalhos
SHALL funcionar com a capa focada. Setas navegam, Enter aplica e Esc fecha.

#### Scenario: Mudar status pelo submenu
- **WHEN** o dono escolhe "Concluído" no submenu de status de Hades
- **THEN** a entrada é atualizada no servidor, a capa e as contagens refletem o novo status

#### Scenario: Atalho de favorito
- **WHEN** a capa de Hades está focada e o dono tecla `F`
- **THEN** Hades alterna o favorito

### Requirement: Adicionar à coleção

O seletor SHALL listar as coleções do dono com busca ("Buscar ou criar coleção"), contagem, marcação
para cada coleção que contém todos os jogos selecionados, estado misto quando só parte contém, e
"Nova coleção". Funciona para um jogo ou para a seleção.

#### Scenario: Estado misto
- **WHEN** três jogos estão selecionados e só um está em "Soulslike"
- **THEN** "Soulslike" aparece com marcação mista e marcar adiciona os outros dois

### Requirement: Ações rápidas na capa

Com ações rápidas ligadas, passar o mouse na capa do dono SHALL mostrar um dropdown de status, o botão
de adicionar à coleção e o ⋯. No mobile, o toque longo SHALL abrir um bottom sheet com o jogo, a troca
de status em um toque e as ações do menu da capa, com a dica "Dica: toque longo em outra capa adiciona à
seleção."

#### Scenario: Toque longo
- **WHEN** o dono mantém o toque na capa de Hades no mobile
- **THEN** abre o sheet com "Hades", "2020 · PC · 64 h · ★ 4,5" e os chips de status

### Requirement: Painel do jogo

Em ≥ 1024 px, clicar numa capa do dono SHALL abrir o painel lateral do jogo com: capa, nome, "<ano> ·
<desenvolvedora> · <gênero>", "Abrir página do jogo", status (chips), datas "Começou" e "Concluiu"
editáveis, plataformas possuídas com "Editar", nota, tempo de jogo com a origem da sincronização,
review com "Editar", coleções (remover e "Adicionar"), "Favorito", "Visível no perfil" e "Remover". Cada
alteração SHALL ser salva na hora ("Salvo automaticamente").

#### Scenario: Editar data de início
- **WHEN** o dono muda "Começou" para 02 fev 2022
- **THEN** o cliente envia `POST /v1/collections-entries` com `startedAt` e o painel mostra a nova data

### Requirement: Multisseleção e ações em lote

"Selecionar" (ou a caixa de seleção da capa/linha) SHALL entrar no modo seleção. A barra de ações SHALL
mostrar a quantidade, "Selecionar todos os <n>" (todos os que correspondem aos filtros atuais), Mudar
status, Adicionar à coleção, Favoritar, Visibilidade, Remover e fechar. As ações SHALL usar
`POST /v1/collections-entries/bulk` com `entryIds` ou, quando todos foram selecionados, com `filters`
da visão atual, e informar quantas entradas mudaram. No mobile, o modo seleção SHALL trocar o cabeçalho
por "<n> selecionados" / "Selecionar todos" e a tab bar pela barra Status, Coleção, Favoritar,
Visibilidade, Remover.

#### Scenario: Status em lote
- **WHEN** três jogos estão selecionados e o dono escolhe "Concluído" em Mudar status
- **THEN** o cliente envia `{ entryIds: [3 ids], action: { type: "status", status: "finished" } }` e as contagens atualizam

#### Scenario: Selecionar todos pelo filtro
- **WHEN** o dono clica em "Selecionar todos os 248" e depois em Favoritar
- **THEN** o cliente envia `filters` com os filtros atuais (sem `orderBy`, `limit`, `offset`) e `action.type` "favorite"

#### Scenario: Remover em lote
- **WHEN** o dono escolhe Remover com seleção ativa
- **THEN** um diálogo confirma a quantidade antes de enviar `action.type` "remove"
