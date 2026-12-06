# Proposal

## Why

O Figma "Biblioteca · Web + Mobile 2026" (arquivo `ikcThguwowTdynGz0L2YkS`, página `5902:677`)
transforma a biblioteca de uma grade com abas de status numa ferramenta de gestão. O servidor já
responde a tudo que o design pede (change `redesign-library-page` do `game-node-server`, contrato em
`server-handoff.md` nesta pasta): filtros combináveis, sete ordenações, contagens por facetas,
ações em lote, reordenação completa de coleção e visões salvas. Os clientes ainda listam por uma
única aba de status e não usam nada disso.

## What Changes

- Wrapper regenerado a partir do `server_swagger.json` da change do servidor. **BREAKING** para
  chamadas posicionais: `collectionsEntriesControllerFindAllByLibraryIdV1` e
  `...FindFavoritesByLibraryIdV1` ganharam ~20 parâmetros antes de `orderBy`, `status` virou lista,
  `CollectionEntriesPaginatedResponseDto.data` virou `CollectionEntryListItemDto[]` (com `rating` e
  `playtimeSeconds`, `game` sem `summary`/`storyline`/`url`/`checksum`), e
  `AchievementsService` trocou a ordem posicional de `offset`/`limit`. Todas as chamadas passam por
  adaptadores que recebem um objeto.
- Página da biblioteca (web e mobile) refeita conforme os quadros W1–W6, M1–M7, "Menus e popovers",
  "Estados" e "Componentes · Biblioteca":
  - Barra lateral com contagens vindas da API (todos, favoritos, status, coleções, visões salvas),
    recolhível; vira seletor "Visões" entre 768 e 1023 px.
  - Barra de ferramentas: busca (atalho `/`), Filtros (com contagem), Ordenar (7 critérios + direção),
    Agrupar, alternância grade/tabela, Exibição (preferências por dispositivo), Selecionar.
  - Popover de filtros em 3 colunas (desktop) e bottom sheet (mobile), modo Todos/Qualquer,
    contagem ao vivo e "Mostrar N jogos"; chips de filtros ativos com "Limpar".
  - Layouts grade (tamanho P/M/G/GG, densidade, o que aparece na capa), tabela com colunas
    configuráveis e lista (mobile), e agrupamento por status, plataforma, ano de lançamento, ano em
    que concluiu, gênero e coleção.
  - Menu da capa (⋯ ou clique direito; toque longo no mobile) com troca de status, coleções,
    favorito, edição, capa, visibilidade, link e remoção; painel do jogo editável ao lado da grade.
  - Multisseleção com barra de ações em lote (status, coleção, favorito, visibilidade, remover),
    inclusive "Selecionar todos os N" pelo filtro atual.
  - Visitante: "Em comum com você", "Na sua: <status>" na capa, Compartilhar e Seguir.
  - Coleção: cabeçalho com descrição e metadados, ordem personalizada e modo reordenar
    (arrastar ou Alt + setas) salvo de uma vez.
  - Visões salvas na conta: salvar, mostrar na barra lateral, abrir a biblioteca nesta visão.
  - Estados: vazia (dono), nenhum resultado, oculta (visitante), carregando, erro e fim da página
    com rolagem infinita e "Carregar mais".
- Todo o estado da página (busca, filtros, ordem, grupo, layout, visão) fica na URL.
- O texto de tempo de jogo passa a dizer que só o tempo sincronizado conta (o servidor não usa o
  tempo informado manualmente).
- Remove os componentes antigos que ficarem sem uso (`LibraryViewTabs`, `LibraryViewActions`,
  `CollectionViewActions` e afins).

## Capabilities

### New Capabilities

- `library-browsing`: navegação da biblioteca (barra lateral, cabeçalho, busca, filtros, ordenação,
  agrupamento, layouts, preferências de exibição, estados, visitante e estado na URL) em web e mobile.
- `library-entry-actions`: ações sobre entradas a partir da biblioteca (menu da capa, ações rápidas,
  painel do jogo, multisseleção e ações em lote).
- `library-saved-views`: visões salvas na conta e seu uso na barra lateral e no mobile.
- `library-collection-view`: página de uma coleção dentro da biblioteca, com ordem personalizada e
  modo reordenar.

### Modified Capabilities

Nenhuma.

## Impact

- `packages/wrapper` (gerado), `packages/ui/src/components/library/**` (novo núcleo da página),
  `packages/ui/src/components/collection/**` (hooks de listagem, view de coleção, reordenação),
  hooks de conquistas (ordem de parâmetros), `packages/locales` (pt-BR e en).
- Web: `apps/web/src/pages/library/**`. Mobile: `apps/mobile/src/pages/library/**`,
  `apps/mobile/src/components/library/**` e testes que mockam as listagens.
- Depende do deploy do servidor com a change `redesign-library-page` antes do release.
