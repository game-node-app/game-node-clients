# Spec Delta

## Purpose

Página de uma coleção dentro da biblioteca: cabeçalho, listagem com os mesmos filtros e layouts da
biblioteca, ordem personalizada e modo reordenar; no mobile, a aba de coleções com mosaicos.

## ADDED Requirements

### Requirement: Cabeçalho da coleção

A página da coleção SHALL usar a mesma barra lateral, toolbar, filtros e layouts da biblioteca, com o
item da coleção ativo na barra lateral, e um cabeçalho com nome, descrição, "<n> jogos · <Pública |
Só seguidores | Privada> · ordem personalizada · atualizada há <tempo>", e, para o dono, "Editar
coleção", "Adicionar jogos" e o menu ⋮ (com "Reordenar jogos"). A ordenação padrão da coleção SHALL ser
a ordem personalizada.

#### Scenario: Abrir coleção
- **WHEN** o dono clica em "Zerados em 2026" na barra lateral
- **THEN** a página da coleção abre listando com `orderBy[userCustom]=ASC`

### Requirement: Modo reordenar

No modo reordenar a página SHALL mostrar o banner "Modo reordenar: arraste as capas ou use Alt + ↑/↓.
A ordem é salva quando você clica em Concluir." com "Desfazer", numerar as capas, permitir arrastar e
mover a capa focada com Alt + setas, e trocar "Selecionar" por "Concluir". "Concluir" SHALL enviar a
ordem completa em `PUT /v1/collections-entries/ordering/{collectionId}` e sair do modo; "Desfazer" SHALL
desfazer o último movimento.

#### Scenario: Reordenar pelo teclado
- **WHEN** a capa 3 está focada e o dono tecla Alt + ←
- **THEN** a capa vai para a posição 2 e a numeração atualiza

#### Scenario: Concluir
- **WHEN** o dono conclui após mover Sekiro para a posição 3
- **THEN** o cliente envia todos os ids da coleção na nova ordem e a listagem volta na nova ordem

#### Scenario: Conflito
- **WHEN** o servidor responde `409` porque a coleção mudou
- **THEN** a página avisa, recarrega a ordem do servidor e permanece no modo reordenar

### Requirement: Coleções no mobile

A aba "Coleções" do mobile SHALL listar as coleções visíveis com mosaico de até três capas (pelos
`gameIds` do resumo), nome, ícone de visibilidade, "<n> jogos · <visibilidade>" e botão flutuante "Nova
coleção" (dono).

#### Scenario: Mosaico
- **WHEN** a coleção "Zerados em 2026" tem 24 jogos
- **THEN** o cartão mostra as capas dos três primeiros jogos da ordem personalizada e "24 jogos · Pública"
