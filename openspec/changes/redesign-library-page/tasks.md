# Tasks

Ondas: 1 = grupos 1–4 · 2 = grupos 5–8 · 3 = grupos 9–10 · 4 = grupo 11. Cada grupo tem um único
dono e só edita as pastas/arquivos indicados. As referências visuais (capturas e specs em texto do
Figma, por quadro W1–W8 e M1–M7) são passadas pelo orquestrador no briefing de cada agente.

## 1. Wrapper e migração das listagens (A1)

- [x] 1.1 Copiar `server_swagger.json` da change do servidor e rodar `pnpm wrapper:generate`; verificar que `LibraryViewsService`, `librarySummaryControllerFindSummaryV1`, `collectionsEntriesBulkControllerApplyV1` e `CollectionEntryListItemDto` existem em `packages/wrapper/src/server`
- [x] 1.2 Ajustar `useAchievements`/`useAchievementsV2` à nova ordem `limit, offset` do wrapper; verificar com `pnpm --filter @repo/ui exec tsc --noEmit -p .` sem erros nesses arquivos
- [x] 1.3 Criar `library/api/` com `fetchLibraryEntries({ scope, ownerId, collectionId, request })` e `fetchLibrarySummary({ ownerId, filters, facets })`, únicos chamadores dos métodos posicionais de listagem/resumo; verificar com teste (vitest em `apps/mobile`) que confere a ordem dos argumentos posicionais e o `limit` explícito
- [x] 1.4 Migrar todos os chamadores antigos das listagens (`useCollectionEntriesForUserId`, `useFavoriteCollectionEntriesForUserId`, `useCollectionEntriesForCollectionId`, `useInfiniteCollectionEntriesForCollectionId` e demais encontrados por busca) para os adaptadores ou para a nova assinatura com `status` em array, e atualizar mocks/testes; verificar que `pnpm type-check` não acusa erro nesses arquivos e `pnpm --filter mobile test` passa
- [x] 1.5 Conferir que nenhum cliente lê `game.summary`, `storyline`, `url` ou `checksum` de jogos vindos de listagens de entradas; verificar por busca e registrar o resultado na entrega
- [x] 1.6 Incluir a raiz `["library"]` em `invalidateLibraryContentQueries`; verificar com teste de unidade que a função invalida essa chave

## 2. Estado, hooks e esqueleto da tela (A1)

- [x] 2.1 Criar `library/state/` (`LibraryQuery`, padrões, `parseLibraryQuery`, `serializeLibraryQuery`, `sanitizeSavedViewQuery`, `toEntriesRequest`/`toSummaryFilters`, descrição dos chips ativos, grupos de tipo de conteúdo → categorias, presets de tempo/nota/adicionado, rótulos de ordenação) conforme o esquema do design; verificar com testes: ida e volta da URL, parâmetros desconhecidos ignorados, `sort` inválido volta ao padrão, uma só chave em `orderBy`, presets `added` viram datas só na requisição, `types` ausente não envia `gameFilters`
- [x] 2.2 Criar `useLibraryQueryState` (URL ↔ `LibraryQuery` pelo `useRouter` injetado, `replace`/`shallow`/`scroll: false`) e `useLibraryBreakpoint`; verificar com teste do hook com router mockado
- [x] 2.3 Criar `useLibraryEntries` (infinite, `limit` 30, chave do design), `useLibraryItems` (entradas + jogos via `useGames` com `cover`, `genres`, `involvedCompanies.company` e `ownerUserId`) e `useOwnEntriesForGames`; verificar com testes que a segunda página pede `offset=30` e que a chave muda com os filtros
- [x] 2.4 Criar `useLibrarySummary` (com debounce opcional e facetas), `useLibraryViews` + mutações (criar, atualizar, excluir, salvar ordem), `useLibraryBulkAction`, `useSaveCollectionOrder` (PUT ordem completa, trata `409`) e `useLibraryDisplayPrefs` (localStorage com try/catch, separado por layout, restaurar padrão); verificar com testes de cada hook usando `vi.spyOn` nos serviços
- [x] 2.5 Criar `library/context/` (`LibraryProvider`/`useLibrary` com os campos do design) e `library/screen/` (`LibraryScreen`, `LibraryContent`) com stubs que retornam `null` nos caminhos finais de `desktop/`, `content/`, `filters/`, `actions/`, `panel/`, `mobile/` e `collection/`, cada stub já com a assinatura de props final documentada no arquivo; aplicar a visão padrão ao abrir a própria biblioteca sem parâmetros; verificar que `pnpm --filter @repo/ui barrels:generate` e o type-check do pacote passam

## 3. Textos (A2)

- [x] 3.1 Adicionar em `en.json` e `pt-BR.json`, sob `library.*`, todas as strings do Figma da biblioteca (barra lateral, cabeçalhos, toolbar, menus, filtros, chips, exibição, colunas, tabela, grupos, painel, ações em lote, seleção mobile, ações rápidas, visões salvas, coleção e reordenar, estados), com plural onde houver número; o texto de tempo de jogo diz que só conta o tempo sincronizado (Steam, PSN, Xbox), sem "ou o informado por você"; verificar com `pnpm locales:generate-types` e conferindo que as duas línguas têm as mesmas chaves

## 4. Primitivos e estados (A2)

- [x] 4.1 Criar em `library/primitives/` `LibraryStatusPill`, `LibraryStatusDot`, `LibraryFilterChip`, `LibraryRailItem`, `LibraryToolbarButton`, `LibraryCountBadge`, `LibraryCheckbox` (marcado, misto) e `LibraryStars`, só com props e tokens, iguais ao quadro "Componentes · Biblioteca"; verificar com testes de renderização (props → texto/estado) e `pnpm colors:check`
- [x] 4.2 Criar `LibraryCoverCard` (padrão, hover com slot de ações rápidas e caixa de seleção, selecionado, selo de favorito, nota, linha plataforma · horas (omitindo o tempo quando não houver), número de ordem, selo "Na sua: …", texto sobre a capa com `media-scrim`/`media-text`) e `LibraryTableRowShell`; verificar com teste de renderização dos estados e `pnpm colors:check`
- [x] 4.3 Criar os estados do quadro "Estados" (`LibraryEmptyState`, `LibraryNoResultsState`, `LibraryHiddenLibraryState`, `LibraryLoadingState` com esqueletos no mesmo número de colunas, `LibraryErrorState`, `LibraryEndOfList` com barra de progresso e "Carregar mais"); verificar com testes de renderização e `pnpm colors:check`

## 5. Shell desktop, grade e páginas web (B1)

- [x] 5.1 Implementar `desktop/` barra lateral (232 px, recolher, Todos/Favoritos, Status, Coleções com "+" e "Ver todas as N", Visões salvas com menu de gerenciamento, item ativo, versão visitante) com contagens do resumo; verificar pelo teste de renderização com resumo mockado e no navegador a 1440 px
- [x] 5.2 Implementar cabeçalhos do dono e do visitante e a toolbar (busca com atalho `/`, Filtros com contagem, Ordenar, Agrupar, grade/tabela, Exibição, Selecionar / Em comum com você), menus Ordenar (Ordem personalizada desabilitada fora de coleção) e Agrupar, popover Exibição (tamanho de capa, densidade, o que mostrar, colunas da tabela, restaurar padrão) e o seletor "Visões" de 768–1023 px; verificar com teste de que ordenar por tempo de jogo decrescente gera `orderBy[playtime]=DESC` e o rótulo "Mais jogados"
- [x] 5.3 Implementar a linha de chips ativos (um chip por grupo, remover, Limpar, "N de M", Salvar visão) e `content/LibraryGrid` (tamanhos P/M/G/GG, densidade, rolagem infinita com `IntersectionObserver` e `LibraryEndOfList`, estados vazio/sem resultado/oculta/carregando/erro, clique na capa conforme o design, sobreposição "Na sua" para visitante); verificar com teste de que remover um chip só remove aquele filtro
- [x] 5.4 Trocar as páginas web `library/[userId]/index.tsx` e `library/[userId]/collection/[collectionId].tsx` para `LibraryScreen` (mantendo `<Head>` e SSR existentes); verificar no navegador que a biblioteca abre e recarregar mantém filtros, ordenação e layout

## 6. Filtros e salvar visão (B2)

- [x] 6.1 Implementar os grupos de filtro compartilhados em `filters/` (modo todos/qualquer, status, plataformas com "Mostrar mais N", favoritos/capa/review, nota mínima e sem nota, tempo de jogo com presets e faixa, ano de lançamento, adicionado, gênero, tipo de conteúdo, coleções com busca e "Fora de qualquer coleção", visibilidade só do dono) com contagens do resumo e busca "Buscar filtro"; verificar com teste de que cada grupo altera o rascunho certo
- [x] 6.2 Implementar o popover desktop (W3) com rascunho, prévia ao vivo "N de M jogos correspondem" (resumo só `total`, debounce 300 ms), Limpar tudo, Salvar como visão e "Mostrar N jogos" que aplica à URL; o drawer lateral (768–1023) e o bottom sheet mobile (M2) pelo `Modal` injetado; verificar com teste de que a grade só muda ao confirmar e que `match=any` vai para a requisição
- [x] 6.3 Implementar o diálogo "Salvar visão" (nome 1–80, resumo "Esta visão guarda" em chips, Mostrar na barra lateral, Abrir a biblioteca nesta visão, erro do servidor sem fechar) e o fluxo de renomear/atualizar com o estado atual; verificar com teste de que salvar envia a query sanitizada e marca a visão como ativa

## 7. Ações da entrada e seleção (B3)

- [x] 7.1 Implementar `useLibraryEntryActions` e o menu da capa (⋯, clique direito, linha da tabela) com submenus de status e visibilidade, favoritos, editar entrada, trocar capa, abrir página, copiar link, remover com confirmação, atalhos `C`/`F`/`E`/`1`–`5` com a capa focada e navegação por teclado; verificar com teste de que `F` alterna o favorito e que mudar status invalida a biblioteca
- [x] 7.2 Implementar o seletor "Adicionar à coleção" (busca, contagem, marcado/misto/vazio, nova coleção) para um jogo ou seleção, e as ações rápidas do hover (dropdown de status, coleção, ⋯); verificar com teste do estado misto
- [x] 7.3 Implementar a barra de ações em lote (W2: quantidade, Selecionar todos os N, status, coleção, favoritar, visibilidade, remover com confirmação, fechar) usando `entryIds` ou `filters` sem `orderBy`/`limit`/`offset`, com notificação de quantas entradas mudaram; o cabeçalho e a barra inferior de seleção do mobile (M4, escondendo a tab bar) e o sheet de ações rápidas por toque longo (M6); verificar com testes dos corpos enviados ao bulk nos dois modos

## 8. Tabela, grupos, lista e painel (B4)

- [x] 8.1 Implementar `content/LibraryTable` (W2: colunas configuráveis e reordenáveis pelas preferências, Jogo fixa, cabeçalhos que ordenam, caixa de seleção, ⋯ por linha, rolagem infinita) e `content/LibraryList` (M5); verificar com teste de que clicar no cabeçalho "Tempo de jogo" muda a ordenação
- [x] 8.2 Implementar `content/LibraryGroupedSections` (W4: seções pelos contadores do resumo, recolher, "Ver todos" que aplica o filtro e remove o agrupamento, itens carregados quando a seção entra na tela); verificar com teste de que "Ver todos" gera a query certa
- [x] 8.3 Implementar `panel/LibraryGamePanel` (W4: capa, nome, ano · desenvolvedora · gênero, abrir página, status, datas editáveis por `POST /v1/collections-entries` com corpo completo, plataformas, nota, tempo de jogo com origem sincronizada, review, coleções, favorito, visível no perfil, remover, "Salvo automaticamente"), empurrando a grade em ≥ 1280 e sobrepondo em 1024–1279; verificar com teste de que mudar "Começou" envia `startedAt`

## 9. Layout mobile e app (C1)

- [x] 9.1 Implementar `mobile/` (M1: segmento Jogos/Coleções com contagem, chips de status roláveis, busca + filtros + "Ordenar e exibir", chips ativos, "N jogos · ordenação", grade 2/3/4 colunas ou lista, FAB Adicionar), o sheet "Ordenar e exibir" (M3) e a aba Coleções (M7: visões salvas em cartões com Editar e gestão das visões, coleções com mosaico de três capas pelos `gameIds`, FAB Nova coleção); verificar com teste de que o chip de status aplica o filtro e no navegador a 390 px
- [x] 9.2 Trocar as páginas do app (`apps/mobile/src/pages/library/library.tsx`, `library_collections.tsx`, `collection.tsx`) para `LibraryScreen`, mantendo refresher e rotas, e ligar a classe que esconde a tab bar durante a seleção; verificar com `pnpm --filter mobile test` e no navegador (porta 3002)

## 10. Coleção e visitante (C2)

- [x] 10.1 Implementar `collection/` cabeçalho da coleção (nome, descrição, "N jogos · visibilidade · ordem personalizada · atualizada há …", Editar coleção, Adicionar jogos, menu ⋮ com Reordenar jogos) e o modo reordenar (W6: banner, Desfazer, capas numeradas, arrastar, Alt + setas, Concluir com PUT da ordem completa, `409` recarrega e avisa); verificar com testes do reordenamento por teclado, do desfazer e do corpo do PUT
- [x] 10.2 Completar o fluxo de visitante (W5: cabeçalho com avatar e "N em comum com você", Compartilhar, Seguir, "Em comum com você" com chip e "N de M", status "Na sua" ou adicionar no hover, coleções públicas, sem ações de edição, estado de biblioteca oculta com Seguir); verificar com teste de que o visitante não vê menus de edição e no navegador com dois usuários

## 11. Integração final (D1)

- [x] 11.1 Remover os componentes antigos que deixaram de ser usados (`LibraryView`, `LibraryViewTabs`, `LibraryViewActions`, `CollectionView`, `CollectionViewActions`, `CollectionOrderingUpdateForm` se sem chamadores) e regenerar os barrels; verificar por busca que não restam imports e que `pnpm type-check` passa
- [x] 11.2 Adicionar changeset para `web` e `mobile` e verificar com `pnpm lint`, `pnpm type-check`, `pnpm colors:check` e `pnpm --filter mobile test` passando
