# Design

## Context

- Hoje `LibraryView` (`packages/ui/src/components/library/view`) lista por uma aba de status, com
  paginação numerada, `useUrlState` (um JSON por chave) e `GameView` (grade/lista genérica). Web
  monta `LibraryViewLayout` (barra lateral de coleções) + `LibraryView`; mobile monta o mesmo dentro de
  `AppPage`. Coleções usam `CollectionView` + `CollectionViewActions`; reordenar é uma página/modal à
  parte (`CollectionOrderingUpdateForm`) que envia um `PATCH` por movimento.
- O gerador do wrapper (`@lamarcke/openapi-typescript-codegen`, `httpClient: "fetch"`) cria métodos
  **posicionais**; listas na query saem repetidas (`status=playing&status=finished`) e objetos como
  `chave[sub]=valor`, formatos que o servidor aceita.
- O contrato do servidor está em `server-handoff.md` (copiado da change do servidor). Regras que
  moldam o cliente: nada é filtrado/contado no cliente sobre a página carregada; contagens vêm de
  `GET .../summary`; seções agrupadas são uma listagem por grupo; "Selecionar todos os N" usa
  `filters` no bulk; enviar sempre `limit`; um único `orderBy`.
- Referências visuais (fora do repositório, leitura local):
  - Capturas dos quadros: `/tmp/claude-1000/-home-cassi--t3-worktrees-game-node-clients-t3-f8654623-4476deb7278a4ed1/e6c3211c-0d82-46b3-8f04-3600100138cf/scratchpad/figma/*.png`
    (`W1-grid`, `W2-table`, `W3-filters`, `W4-grouped`, `W5-visitor`, `W6-reorder`, `W7-menus`,
    `W8-states`, `M1-grid` … `M7-collections`, `00-components`, `00-overview`).
  - Código de referência extraído do Figma por nó (medidas, cores, fontes, ícones):
    `…/scratchpad/figma-spec/*.tsx` e o índice `…/scratchpad/figma-spec/INDEX.md`.
  - Todos os textos por quadro: `…/scratchpad/figma-copy.txt`.

## Goals / Non-Goals

**Goals:**
- Uma única tela compartilhada (`@repo/ui`) que serve web e mobile, trocando de layout pela largura
  (o mesmo layout < 768 px no web estreito e no app), fiel 1:1 aos quadros do Figma nos temas
  GameNode (escuro) e Ruins (claro).
- Todo o estado de navegação na URL; preferências de exibição no dispositivo; visões salvas na conta.
- Contratos internos estáveis (contexto, hooks, arquivos) para que várias pessoas implementem em
  paralelo sem editar os mesmos arquivos.

**Non-Goals:**
- Tempo de jogo informado manualmente (servidor não usa).
- Listagem agrupada no servidor, configuração de colunas na conta (fica no dispositivo).
- Página de detalhe da entrada (`/library/:userId/collection/entry/:id`) e formulários de edição
  existentes, além de abri-los a partir da nova tela.

## Decisions

### 1. Módulos e posse de arquivos

Tudo novo vive em `packages/ui/src/components/library/` (exportado pelo barrel com
`pnpm --filter @repo/ui barrels:generate`). Cada pasta tem um dono por onda (ver tasks.md):

| Pasta | Conteúdo |
| --- | --- |
| `state/` | Tipo `LibraryQuery`, padrões, `parseLibraryQuery(URLSearchParams)`, `serializeLibraryQuery`, `sanitizeSavedViewQuery`, contagem e descrição dos filtros ativos (chips), grupos de tipo de conteúdo, presets (tempo de jogo, nota, adicionado), rótulos de ordenação. Funções puras, testadas. |
| `api/` | Adaptadores que recebem **objetos** e chamam os métodos posicionais do wrapper: `fetchLibraryEntries({ scope, ownerId, collectionId, request })` (biblioteca, favoritos ou coleção via POST), `fetchLibrarySummary(ownerId, filters, facets)`. Nenhum outro arquivo chama esses métodos posicionais. |
| `hooks/` | `useLibraryQueryState` (URL ↔ `LibraryQuery`), `useLibraryEntries` (infinite query), `useLibrarySummary`, `useLibraryItems` (entradas + jogos com capa/gêneros/empresas via `useGames`, com `ownerUserId` para capas personalizadas), `useLibraryViews` + mutações, `useLibraryBulkAction`, `useSaveCollectionOrder`, `useLibraryDisplayPrefs`, `useLibraryBreakpoint`, `useOwnEntriesForGames` (visitante). |
| `context/` | `LibraryProvider`/`useLibrary()` com: `ownerId`, `isOwner`, `viewerId`, `scope` (`library` \| `favorites` \| `collection`), `collectionId`, `query` e `setQuery`/`patchQuery`/`resetFilters`, resumo sem filtros (`librarySummary`), seleção, painel do jogo aberto, modo reordenar, preferências de exibição e breakpoint. |
| `primitives/` | Componentes visuais do quadro "Componentes · Biblioteca" e "Estados": `LibraryStatusPill`, `LibraryStatusDot`, `LibraryFilterChip`, `LibraryRailItem`, `LibraryToolbarButton`, `LibraryCountBadge`, `LibraryCheckbox`, `LibraryStars`, `LibraryCoverCard` (padrão / hover com ações rápidas / selecionado, slots para ações, número de ordem, selo "Na sua"), `LibraryTableRowShell`, estados (`LibraryEmptyState`, `LibraryNoResultsState`, `LibraryHiddenLibraryState`, `LibraryLoadingState`, `LibraryErrorState`, `LibraryEndOfList`). Só props, sem hooks de dados. |
| `screen/` | `LibraryScreen` (entrada única: `ownerId`, `collectionId?`) e `LibraryContent` (escolhe grade, tabela, lista ou seções agrupadas). |
| `desktop/` | Layout ≥ 768 px: barra lateral, cabeçalho (dono, visitante, coleção), toolbar, menus Ordenar/Agrupar, popover Exibição (com Colunas da tabela), chips ativos, seletor "Visões" (768–1023). |
| `content/` | `LibraryGrid`, `LibraryTable`, `LibraryList` (linhas do M5), `LibraryGroupedSections`. |
| `filters/` | Popover de filtros (W3), drawer lateral (768–1023), bottom sheet (M2) e seus subpainéis, grupos de filtro compartilhados, diálogo "Salvar visão". |
| `actions/` | Menu da capa + submenus (status, visibilidade), seletor "Adicionar à coleção" (com estado misto e criação), barra de ações em lote (W2), cabeçalho e barra inferior de seleção (M4), sheet de ações rápidas (M6), confirmação de remoção, `useLibraryEntryActions`. |
| `panel/` | `LibraryGamePanel` (W4). |
| `mobile/` | Layout < 768 px: cabeçalho com segmento Jogos/Coleções, chips de status, busca + filtros + ordenar, sheet Ordenar e exibir (M3), aba Coleções com visões salvas (M7). |
| `collection/` | Cabeçalho da coleção, banner e grade do modo reordenar (W6). |

Na onda 1, a estrutura da tela (`screen/`, `context/`) é criada com **stubs** nos caminhos acima
(componentes que retornam `null` e exportam a assinatura final). Ondas seguintes só preenchem seus
próprios arquivos, sem renomear nem mover exports. A pasta antiga (`library/view`, `library/tabs`,
`library/filters`) e `collection/view` seguem até a limpeza final.

### 2. Esquema da URL

`LibraryQuery` serializa para parâmetros planos com os nomes da API (assim a `query` das visões
salvas é legível e estável); listas separadas por vírgula; valores padrão nunca vão para a URL.

| Parâmetro | Valor |
| --- | --- |
| `search` | texto |
| `status` | `playing,finished,…` |
| `platformIds`, `genreIds`, `collectionIds` | ids separados por vírgula |
| `notInCollection`, `isFavorite`, `hasCustomCover`, `hasReview`, `includeUnrated`, `inCommon` | `1` (ou `0` só em `hasReview`) |
| `minRating` | `1`…`5` |
| `playtimeMinSeconds`, `playtimeMaxSeconds` | segundos |
| `releaseYearFrom`, `releaseYearTo`, `finishYearFrom`, `finishYearTo` | ano |
| `added` | `30d` \| `year` \| `lastYear` \| `custom`; com `custom`, `addedFrom`/`addedTo` (`YYYY-MM-DD`). Os presets viram datas ISO só ao montar a requisição, para continuarem relativos numa visão salva. |
| `visibility` | `public,followers,private` |
| `types` | grupos de tipo de conteúdo: `main,dlc,remake,bundle` (padrão `main,remake`) |
| `match` | `any` (padrão `all`) |
| `sort`, `dir` | chave de ordenação e `asc`/`desc` (padrão `addedDate`/`desc`; em coleção `userCustom`/`asc`) |
| `group` | `status` \| `platform` \| `releaseYear` \| `finishYear` \| `genre` \| `collection` |
| `layout` | `grid` \| `table` (no < 768 px, `table` vira lista) |
| `scope` | `favorites` |
| `view` | id da visão salva ativa |
| `tab` | `collections` (segmento do mobile) |

`parseLibraryQuery` ignora parâmetros desconhecidos e valores inválidos (volta ao padrão).
`sanitizeSavedViewQuery` aplica o parse e serializa de novo, então visões antigas nunca mandam
chaves obsoletas nem dois `orderBy`. Escritas na URL usam `router.push(..., { replace: true,
shallow: true, scroll: false })` do `useRouter` injetado; mudar filtros/ordem zera a rolagem da
listagem (nova query).

Tipos de conteúdo → `gameFilters.category` (`EGameCategory`): `main` = 0, 10 (jogo principal e
expandido), 11 (port); `dlc` = 1, 2, 4, 6, 7 (DLC, expansão, expansão independente, episódio,
temporada); `remake` = 8, 9; `bundle` = 3, 13 (pacote, pack). Sem `types` na URL o cliente não envia
`gameFilters` (o servidor aplica principal, remaster, remake e expandido, igual ao padrão
`main,remake`).

### 3. Dados

- Listagem: `useInfiniteQuery`, `limit` 30 sempre explícito, `offset` por página; chave
  `["library", "entries", scope, ownerId, collectionId ?? null, request, viewerId ?? null]`.
  Rolagem infinita por `IntersectionObserver` com o botão "Carregar mais" como alternativa
  (estado "Fim da página").
- Jogos: `useGames({ gameIds, relations: { cover: true, genres: true, involvedCompanies: { company: true } } }, true, { ownerUserId })`
  por página carregada (já é o padrão atual); a entrada da listagem fornece status, favorito,
  plataformas, coleções, datas, `rating` e `playtimeSeconds`.
- Resumo: `useLibrarySummary(ownerId, filters, facets, { debounceMs })`, chave
  `["library", "summary", ownerId, filters, facets, viewerId]`. A tela faz **um** resumo sem filtros
  (barra lateral, cabeçalho, contagens do popover): facetas `statuses`, `favorites`, `platforms`,
  `genres`, `categories`, `collections`, `outsideAnyCollection`, `visibility` (dono),
  `totalPlaytime`, `inCommon` (visitante). Resumos filtrados pedem só `total`: "86 de 248", prévia
  ao vivo do popover (debounce 300 ms), "Selecionar todos os N" e contagem de cada visão salva.
- Seções agrupadas: cabeçalhos pelos contadores do resumo (`statuses`, `platforms`, `releaseYears`,
  `finishYears`, `genres`, `collections`, pedidos com os filtros atuais) e uma listagem por seção
  com o valor do grupo como filtro, carregada quando a seção entra na tela.
- Mutações (bulk, reordenar, visões, ações da capa, painel) invalidam com
  `invalidateLibraryContentQueries(queryClient)`, que passa a incluir a raiz `["library"]`; visões
  invalidam `["library", "views"]`.
- Visitante: status da própria entrada do visitante por jogo vem de
  `collectionsEntriesControllerFindOwnEntriesByGameIdsV1` (uma chamada por página).

### 4. Layout responsivo e apresentação

- `useLibraryBreakpoint()` → `mobile` (< 768), `tablet` (768–1023), `laptop` (1024–1279),
  `desktop` (≥ 1280), por `useMediaQuery` com valor inicial no efeito (SSR renderiza desktop).
- ≥ 1280: barra lateral fixa de 232 px, recolhível; painel do jogo (376 px) empurra o conteúdo.
  1024–1279: barra lateral recolhida por padrão e aberta pelo botão da toolbar (sobrepõe);
  painel sobrepõe a grade. 768–1023: sem barra lateral; seletor "Visões" acima da toolbar; filtros
  em drawer lateral; sem painel (clique na capa abre a página da entrada). < 768: layout mobile.
- Sheets no mobile e no web estreito usam o `Modal` injetado (`#@/util`) com breakpoints de sheet, de
  modo que o app renderiza `ion-modal`. Menus e popovers no desktop usam Mantine `Menu`/`Popover`.
- No app, o modo seleção esconde a tab bar e mostra a barra de ações no lugar (classe no `body`
  aplicada enquanto a seleção existe, removida ao sair).
- Cores só por tokens (regras do AGENTS.md). Mapeamento das variáveis do Figma:
  `color/bg/canvas #0b0b0b` → `nav-canvas`; `#111` → `nav-surface`/`body`; `color/bg/raised #222`
  → `nav-raised`; `color/border/subtle #2a2a2a` → `nav-border`/`line`; `color/text/primary` →
  `nav-text`/`text-emphasis`; `color/text/secondary #adadad` → `nav-muted`; `color/text-dimmed
  #808080` → `dimmed-1`; `color/primary #f15025` → `brand`; fundos tingidos de marca →
  `brand-tint`/`nav-accent-subtle`; status: Jogando → `brand`, Concluído → `status-success-text`,
  Planejado → `dimmed-2`, Abandonado → `status-danger-text`, Em andamento → `status-warning-text`,
  com fundo do pill em `color-mix` do mesmo token. Texto sobre capa usa o par
  `media-scrim`/`media-text`. Se faltar um token para um valor do Figma, usar o mais próximo
  existente; não criar cores fixas.
- Ícones: `@tabler/icons-react` equivalentes aos nomes dos ícones do Figma (listados no INDEX).

### 5. Interações principais

- Clique na capa: em seleção alterna a seleção; dono em ≥ 1024 abre o painel do jogo; demais casos
  navegam para a página da entrada. Toque longo (mobile) abre as ações rápidas; com seleção ativa,
  toque longo adiciona à seleção.
- Seleção: conjunto de ids + flag "todos os N que correspondem" (bulk com `filters`); sair limpa.
- Ações rápidas ao passar o mouse (padrão ligado): status (dropdown), adicionar à coleção, menu ⋯.
  Atalhos com a capa focada: `C` coleção, `F` favorito, `E` editar, `1`–`5` status no submenu.
  `/` foca a busca da biblioteca (fora de campos de texto).
- Reordenar (coleção do dono): entra pelo menu ⋮ do cabeçalho; carrega todas as entradas
  (`orderBy[userCustom]=ASC`, páginas de 1000); arrastar ou Alt + setas move; "Desfazer" desfaz o
  último movimento; "Concluir" envia `PUT /ordering/{collectionId}` com todos os ids e sai do modo.
  O fluxo antigo de `PATCH` por movimento deixa de ser usado pela tela.
- Visões salvas: aplicar = navegar para `?<query sanitizada>&view=<id>`; abrir a própria biblioteca
  sem parâmetros aplica a visão `isDefault`, se houver.
- Painel do jogo salva cada alteração na hora (mostra "Salvo automaticamente"); status, favorito e
  visibilidade usam os endpoints próprios; datas/plataformas usam `POST /v1/collections-entries`
  com o corpo completo atual (inclui `startedAt`); nota e review abrem o fluxo de review existente.

## Risks / Trade-offs

- [Muitas consultas de resumo] → um resumo sem filtros por tela, resumos filtrados só com `total`,
  debounce no popover, `staleTime` padrão.
- [Seções agrupadas longas (gêneros, anos)] → carregamento por visibilidade; cabeçalhos pelo
  resumo.
- [Reordenar coleções grandes] → páginas de 1000 até completar (limite do servidor 5000).
- [Wrapper posicional frágil] → só os adaptadores de `api/` chamam os métodos posicionais, com
  testes que conferem a ordem dos argumentos.
- [Fidelidade ao Figma por implementadores sem acesso ao Figma] → specs em texto por nó, capturas
  locais e revisão visual lado a lado pelo revisor.

## Migration Plan

O servidor da change `redesign-library-page` precisa estar em produção antes do release de `web` e
`mobile` (o cliente depende das novas rotas e da forma nova das listagens). Rollback: reverter o
release dos apps; o servidor é compatível com o cliente antigo exceto pela remoção de
`summary`/`storyline`/`url`/`checksum` do jogo listado, que o cliente antigo não lê.
