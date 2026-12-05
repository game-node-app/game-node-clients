# Spec Delta

## Purpose

Navegação da biblioteca de um usuário em web e mobile: barra lateral, cabeçalho, busca, filtros,
ordenação, agrupamento, layouts, preferências de exibição, estados e estado na URL, conforme o Figma
"Biblioteca · Web + Mobile 2026".

## ADDED Requirements

### Requirement: Contagens vêm da API

Toda contagem exibida (barra lateral, cabeçalho, chips de status do mobile, opções do popover de
filtros, "N de M", cabeçalhos de grupo, "Mostrar N jogos", "Selecionar todos os N", visões salvas)
SHALL vir do endpoint de resumo ou da paginação da listagem, nunca da página carregada.

#### Scenario: Contagem por status na barra lateral

- **WHEN** o dono abre a biblioteca com 37 jogos "Jogando" no servidor e só 30 carregados
- **THEN** o item "Jogando" da barra lateral mostra 37

#### Scenario: Resultado filtrado

- **WHEN** há filtros ativos que correspondem a 86 de 248 jogos
- **THEN** a linha de filtros ativos mostra "86 de 248" e o cabeçalho continua "248 jogos · N h registradas"

### Requirement: Estado da página na URL

Busca, filtros, modo de combinação, ordenação, direção, agrupamento, layout, escopo (favoritos),
visão ativa e aba do mobile SHALL viver na URL com os nomes da API; recarregar, voltar ou compartilhar
o link SHALL reproduzir a mesma visão. Parâmetros desconhecidos ou inválidos SHALL ser ignorados.

#### Scenario: Recarregar mantém a visão

- **WHEN** o usuário filtra por PC e PS5, nota 4+, ordena por tempo de jogo e escolhe tabela, e recarrega
- **THEN** a página volta com os mesmos filtros, ordenação, layout e resultados

#### Scenario: Parâmetro obsoleto

- **WHEN** a URL tem `foo=bar` e `sort=nope`
- **THEN** a página carrega com a ordenação padrão e nenhuma requisição recebe `400`

### Requirement: Barra lateral da biblioteca

Em ≥ 1024 px a página SHALL mostrar a barra lateral (232 px) com: título ("Biblioteca" para o dono,
"Biblioteca de <usuário>" para visitante) e botão de recolher; "Todos os jogos" e "Favoritos" com
contagem; grupo "Status" com os cinco status, ícone e contagem; grupo "Coleções" com "+" (dono), até
quatro coleções com contagem e "Ver todas as N coleções"; grupo "Visões salvas" (só dono) com as
visões marcadas para a barra lateral e sua contagem. O item que corresponde à visão atual SHALL ficar
ativo. Em 1024–1279 px ela começa recolhida e abre pelo botão da toolbar; em 768–1023 px vira o seletor
"Visões" acima da toolbar.

#### Scenario: Selecionar um status

- **WHEN** o dono clica em "Concluído" na barra lateral
- **THEN** a URL recebe `status=finished`, o título vira "Concluído" e a grade lista só jogos concluídos

#### Scenario: Visitante

- **WHEN** um visitante abre a biblioteca de Ana
- **THEN** a barra lateral mostra "Biblioteca de Ana", só coleções públicas e não mostra "Visões salvas"

### Requirement: Cabeçalho e toolbar

O cabeçalho SHALL mostrar o título da visão, "<total> jogos · <horas> h registradas" (dono) ou
"<total> jogos · <n> em comum com você" (visitante, com avatar), e as ações: "Importar jogos" e
"Adicionar jogo" (dono) ou "Compartilhar" e "Seguir" (visitante). A toolbar SHALL ter: busca na
biblioteca com atalho `/`, Filtros (com o número de grupos ativos), Ordenar, Agrupar, alternância
grade/tabela, Exibição e "Selecionar" (dono) ou "Em comum com você" (visitante).

#### Scenario: Atalho de busca

- **WHEN** o foco não está num campo de texto e o usuário tecla `/`
- **THEN** o campo "Buscar na biblioteca" recebe o foco

#### Scenario: Busca

- **WHEN** o usuário digita "elden"
- **THEN** a listagem é pedida com `search=elden` e a URL recebe `search=elden`

### Requirement: Filtros avançados

O popover de filtros (desktop), o drawer lateral (768–1023 px) e o bottom sheet (mobile) SHALL
oferecer: modo "Todos os filtros"/"Qualquer filtro"; status (várias opções, com contagem); plataformas
possuídas (as quatro mais comuns e "Mostrar mais N"); "Só favoritos", "Capa personalizada", "Com review
escrita"; nota mínima (Qualquer, 1+, 2+, 3+, 4+, 5) e "Incluir jogos sem nota"; tempo de jogo (presets
"Menos de 5 h", "5–20 h", "20–50 h", "50 h ou mais" e faixa livre 0 h até "Sem limite"); ano de
lançamento (faixa); adicionado à biblioteca ("Últimos 30 dias", "Este ano", "Ano passado",
"Personalizado"); gênero; tipo de conteúdo (Jogo principal, DLC e expansões, Remakes e remasters,
Pacotes e coletâneas, com contagem); coleções (com busca e "Fora de qualquer coleção"); visibilidade
(só dono). A busca "Buscar filtro" SHALL filtrar os grupos exibidos. O rodapé SHALL mostrar a prévia
ao vivo "<n> de <total> jogos correspondem" e as ações "Limpar tudo", "Salvar como visão" e
"Mostrar <n> jogos"; os filtros só são aplicados ao confirmar. O texto do tempo de jogo SHALL dizer que
só o tempo sincronizado (Steam, PSN, Xbox) é considerado.

#### Scenario: Prévia ao vivo

- **WHEN** o usuário marca Jogando e Concluído no popover sem confirmar
- **THEN** o rodapé mostra a contagem do servidor para esses filtros e a grade ainda não muda

#### Scenario: Aplicar

- **WHEN** o usuário confirma em "Mostrar 41 jogos"
- **THEN** o popover fecha, a URL recebe os filtros e a grade mostra os 41 jogos

#### Scenario: Modo qualquer filtro

- **WHEN** o usuário escolhe "Qualquer filtro" com status Jogando e plataforma PC
- **THEN** a listagem é pedida com `match=any`

### Requirement: Chips de filtros ativos

Com filtros ativos, a página SHALL mostrar um chip por grupo ("Plataforma: PC, PS5", "Nota: 4 ou mais",
"Em comum: jogos que vocês dois têm"…) com botão de remover, o link "Limpar", a contagem "<n> de
<total>" e, para o dono, "Salvar visão".

#### Scenario: Remover um chip

- **WHEN** o usuário remove o chip "Plataforma: PC, PS5"
- **THEN** só o filtro de plataformas sai da URL e da listagem

### Requirement: Ordenação

A página SHALL ordenar por Adicionado recentemente, Última atividade, Data de lançamento, Título (A–Z),
Sua nota, Tempo de jogo e, só em coleções, Ordem personalizada, com direção Decrescente/Crescente,
enviando exatamente uma chave em `orderBy`. O botão da toolbar SHALL mostrar o rótulo curto da
ordenação atual (por exemplo "Recentes", "Mais jogados").

#### Scenario: Ordenar por tempo de jogo

- **WHEN** o usuário escolhe "Tempo de jogo" e "Decrescente"
- **THEN** a listagem é pedida com `orderBy[playtime]=DESC` e o botão mostra "Mais jogados"

#### Scenario: Ordem personalizada fora de coleção

- **WHEN** o menu de ordenação abre na biblioteca inteira
- **THEN** "Ordem personalizada" aparece desabilitada com a dica "Coleções"

### Requirement: Agrupamento

A página SHALL agrupar por Status, Plataforma, Ano de lançamento, Ano em que concluiu, Gênero ou
Coleção. Cada seção SHALL mostrar nome, contagem vinda do resumo, botão de recolher e "Ver todos", que
aplica o valor do grupo como filtro e remove o agrupamento. Os itens de uma seção SHALL ser carregados
quando ela entra na tela.

#### Scenario: Agrupar por status

- **WHEN** o usuário escolhe "Status" em Agrupar
- **THEN** aparecem as seções Jogando 37, Concluído 112, Planejado 64… cada uma com seus jogos

### Requirement: Layouts e preferências de exibição

A página SHALL oferecer grade e tabela (lista abaixo de 768 px). A grade SHALL ter tamanho de capa
P/M/G/GG, densidade Confortável/Compacta e escolha do que aparece na capa (título, status, plataforma e
tempo de jogo, nota, favorito, ações rápidas ao passar o mouse). A tabela SHALL ter colunas
configuráveis e reordenáveis (Jogo fixa; Status, Plataformas, Nota, Tempo de jogo, Adicionado em,
Concluído em, Lançamento, Coleções, Visibilidade) e cabeçalhos que ordenam. No mobile, a grade SHALL
ter 2, 3 ou 4 colunas. Essas preferências SHALL ficar no dispositivo, separadas por layout, com
"Restaurar padrão".

#### Scenario: Preferência por dispositivo

- **WHEN** o usuário escolhe capa G e desliga a nota
- **THEN** a grade muda na hora, a escolha sobrevive a recarregar e não aparece na URL

### Requirement: Cartão de capa

O cartão SHALL mostrar capa (com capa personalizada do dono), selo de favorito, título e a linha
"<plataforma> · <horas> h" quando houver tempo sincronizado, omitindo o tempo quando não houver, com a
nota "★ 4,5" do dono. Ao
passar o mouse (dono, ações rápidas ligadas) SHALL mostrar a caixa de seleção e as ações rápidas de
status, coleção e menu ⋯. Selecionado SHALL ter borda e marcação da cor da marca.

#### Scenario: Jogo sem tempo sincronizado

- **WHEN** a entrada tem `playtimeSeconds` 0
- **THEN** a linha mostra apenas "<plataforma>", sem tempo e sem rótulo de ausência

### Requirement: Visitante

Na biblioteca de outro usuário a página SHALL respeitar a visibilidade do servidor e oferecer "Em comum
com você" (filtro `inCommon`), mostrar ao passar o mouse o status do jogo na biblioteca do visitante
("Na sua: Concluído") ou a opção de adicioná-lo, e nunca mostrar ações de edição.

#### Scenario: Em comum

- **WHEN** um visitante logado ativa "Em comum com você"
- **THEN** a listagem é pedida com `inCommon=1`, aparece o chip "Em comum: jogos que vocês dois têm" e a contagem "48 de 312"

### Requirement: Estados

A área de conteúdo SHALL mostrar os estados do quadro "Estados": biblioteca vazia do dono (sem toolbar,
com "Importar jogos" e "Buscar jogos"), nenhum resultado (lista os filtros ativos removíveis e "Limpar
filtros"), biblioteca oculta para o visitante (com "Seguir" quando seguir libera), carregando (esqueletos
nas mesmas colunas), erro (com "Tentar novamente") e fim da página com barra de progresso "Mostrando
<n> de <total> jogos" e "Carregar mais"; a listagem SHALL carregar a próxima página sozinha ao chegar ao
fim.

#### Scenario: Rolagem infinita

- **WHEN** o usuário rola até o fim de 30 de 248 jogos
- **THEN** a próxima página é pedida com `offset=30&limit=30` e anexada à grade

### Requirement: Layout mobile

Abaixo de 768 px (web e app) a página SHALL mostrar: segmento "Jogos · <n>" / "Coleções · <n>"; chips
de status roláveis com contagem ("Todos", "Jogando"…); busca, botão de filtros (com contagem) e botão
"Ordenar e exibir"; chips de filtros ativos e "<n> jogos · <ordenação>"; grade de capas ou lista;
botão flutuante "Adicionar" (dono). "Ordenar e exibir" SHALL ser um bottom sheet com critérios, direção,
grade/lista, colunas da grade, agrupar por e o que mostrar.

#### Scenario: Chip de status

- **WHEN** o usuário toca no chip "Concluído 112"
- **THEN** a listagem mostra só os concluídos e o chip fica ativo
