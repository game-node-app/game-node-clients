# web

## 1.68.0

### Minor Changes

- 061ae5a: Duel a friend in Cover, Artwork, Keywords and Specs.

## 1.67.0

### Minor Changes

- de4ea79: Wrapped can include a back side with the covers of the games played in the period, has a format for X and adds the Desktop 2000, RPG and Versus templates. Also closes the gap under the hours on the Summary card.

## 1.66.1

### Patch Changes

- 1407835: Staff can write a message to the author when they handle a report, and can clear the bio, picture, banner or username of a reported profile. Moderation notifications show the whole message.

## 1.66.0

### Minor Changes

- df17004: Open the game share card, with your hours played, directly from the game page in your library.

## 1.65.0

### Minor Changes

- d88fe03: Word search duels, on the web and in the app: invite a friend by link, both confirm, and play the same board live with power cards earned from each word found.

## 1.64.0

### Minor Changes

- e506574: Explore: community reviews, activity and recent authors, text-tab filters and cleaner game art.

### Patch Changes

- e506574: Daily: "How to play" now explains the game you are on, and the archive is a month calendar.
- e506574: Tidier profile tabs, game achievements, journal, collections, empty library and Recap chart.

## 1.63.0

### Minor Changes

- 7a08c9b: Daily word search: play easy, medium and hard on the same day; each adds its points.

## 1.62.3

### Patch Changes

- 24e9c37: The right column of the feed scrolls with the page until its last card shows, so the reviews below the recent authors can be reached.
- b9a8ae1: The medium word search is harder: three of its six words are listed only by length, and three are written backwards.

## 1.62.2

### Patch Changes

- 6f2e283: Show the home weekly trending games as equal covers, without the larger first tile.

## 1.62.1

### Patch Changes

- edb3dbe: Flatten the home "Not sure what to play?" picks: columns split by a divider instead of cards inside the card.

## 1.62.0

### Minor Changes

- 58e6d49: Launch GameNode Desktop on the site: `/desktop` and `/downloads` now offer the newest Windows and Linux files, and the page describes emulators, Proton, save copies and what each system supports.

## 1.61.0

### Minor Changes

- a2fbbdc: Interface do tema Xbox renovada (home, perfil, página do jogo, cabeçalho e navegação), logo em SVG e sublinhado animado nas abas da página do jogo.

## 1.60.0

### Minor Changes

- c8b9312: GameNode Daily ganha o caça-palavras e o Completa Aí, com convites para os dois na home e no feed.

## 1.59.1

### Patch Changes

- f64a0b5: Fix the release calendar: every day shows its real number of releases, busy days no longer hide the ones after them, and all games of a day can be browsed.

## 1.59.0

### Minor Changes

- e2682ca: The activity page is now a gaming diary: entries grouped by day, game covers, achievement names and icons, review and post excerpts, and inline comments.
- e2682ca: In the feed, comments open under each post, a double tap likes a photo, photos go edge to edge on phones, and cards suggest the Daily, the recap, the importer and the achievements.
- e2682ca: The activity diary no longer repeats or skips entries while scrolling, shows post images, and keeps its side cards steady. "Liked by" now covers the whole feed, and replying to a reply notifies the person you answered.

### Patch Changes

- e2682ca: The feed composer bar shrinks while scrolling instead of disappearing on phones.
- e2682ca: The featured games card of the feed keeps its title on screen while scrolling.
- e2682ca: The mobile "open in app" sheet is now a compact banner: app icon beside the message, with Google Play and Open in app side by side.
- e2682ca: Steam achievement icons of recent games load again.

## 1.58.0

### Minor Changes

- ebcf7b5: Comment threads have like and reply actions, and on phones the capture viewer gives the picture most of the screen and opens comments in a sheet.

## 1.57.2

### Patch Changes

- 956c9a7: The reviews page keeps its side margin on phones.
- 956c9a7: Wrapped: tighter spacing on the story cards, the logo on the receipt, and dimmer art by default.

## 1.57.1

### Patch Changes

- 886adeb: Phones on the web use a single 16px side gutter, and the home captures section is now called Explore.

## 1.57.0

### Minor Changes

- ec4f87e: Announce GameNode Desktop with a new `/desktop` page, add a `/downloads` page for every platform, and link both from the landing page, About, the header, the footer and the account menus.

## 1.56.1

### Patch Changes

- 82166b4: Keep the Wrapped preview still while it loads, link to the store privacy page when onboarding cannot read a private library, and paint the mobile home hero sooner with a phone-sized image.

## 1.56.0

### Minor Changes

- 1950702: Redesigned blog: underlined category tabs, a featured banner with the text beside the cover and plain category labels.
- 1950702: Wrapped: new story templates (Magazine, Collectible, Receipt, Leaderboard and Mosaic), five new feed templates and a three-column editor on wide screens, plus an option to hide the hours from the cards.

### Patch Changes

- 1950702: Home: community captures are now a mosaic that follows the shape of each photo and takes turns showing more of them.
- 1950702: The Light theme now uses its own GameNode logo, with dark lettering that reads on white surfaces.
- 1950702: On phones, the top bar now gets a background once the page scrolls, so it no longer overlaps the content.
- 1950702: Pages and tabs now show a skeleton instead of a spinner while loading.
- 1950702: The Wrapped editor now fits in the window on wide screens: the preview resizes to the space available and only the options panel scrolls.

## 1.55.0

### Minor Changes

- f40143d: Explore is now one feed of community posts and captures, with a Following tab. Posts can include up to 10 captures. Game discussions and profile posts use the same composer and cards. Images in a post are now captures. The previous Explore screen is available from Home.

## 1.54.0

### Minor Changes

- a6e9fec: Captures: on desktop web, the upload flow on `/captures` builds the post inline at the top of the feed (draft preview with game, caption, moments, visibility, spoiler and showcase pin). Mobile web and the mobile app (Capacitor) keep the mobile upload modal flow. The feed has For you / Following tabs, a carousel that follows the finger, and full-width photos on phones, where a double tap likes and the feed no longer opens the full-screen viewer. Uploads can optionally stamp the author's avatar and @ into the photo (off by default). The photo editor, comments sheet, upload empty state and viewer comments panel reach both web and mobile.

  Review feed: on phone-width web, the auto-translated label now spans the full card width above the Like and Comment actions instead of collapsing into a narrow column.

  Appearance: the Light theme is now available to everyone, like the default Dark theme.

  Follow lists: fixed duplicated users when scrolling followers and following.

## 1.53.2

### Patch Changes

- e2b5aba: Show specific recovery options in the importer queue when a provider sync fails: explain reauthentication, throttling, unavailability and generic errors, let users try again, and offer a reconnect flow when the connection needs authentication.

## 1.53.1

### Patch Changes

- 76eb9fc: Show compact staff role badges (admin, moderator, editor) next to user names on profiles, review cards, feeds and comments, with role details on hover, keyboard focus activation or tap.

## 1.53.0

### Minor Changes

- 8bed6b4: Polish the Captures upload flow: each photo keeps its own details while editing, mobile publishes the ready subset and shows unresolved photos clearly, published rows retire cleanly, and the mobile flow adds native camera capture, safe-area padding, a forced mobile layout on phones and tablets, and a draggable publish sheet with partial and fullscreen breakpoints.

## 1.52.2

### Patch Changes

- 9546950: Show the revealed Specs column as a highlighted answer row in the guesses table, so a hint is visible next to the guesses on web and mobile.

## 1.52.1

### Patch Changes

- d09641a: Group review captures uploaded together into the same visible 1/2/3-tile blocks used for existing capture selections, publishing them as a single marker block of up to three captures. Let editors remove one capture from a group and drag a capture block onto another to merge their layouts (up to three captures), for both existing captures and pending uploads.

## 1.52.0

### Minor Changes

- 1a3140d: Add captures to reviews. The review editor can upload new captures or pick existing ones (up to 10, grouped in blocks of three) and place them between text blocks, with a Capture toolbar action and drag support on desktop. Review cards, the game Reviews tab, profile reviews and the home recent reviews render the referenced captures in order, open them in the capture viewer and show processing, failed, private and spoiler states. Deleting or hiding a capture used in a review warns which reviews it will disappear from. The review endpoints return ready captures and unfinished capture statuses, and the admin app drops the Epic namespace fill panel that called an endpoint the server does not expose.

## 1.51.2

### Patch Changes

- 207dcf5: Warn signed-out Daily players that guest plays do not score in the ranking, and explain imported guest results on the result screen.

## 1.51.1

### Patch Changes

- 39f8adf: Fix the supporter accent color picker so a picked color commits immediately and can be replaced by another color without pressing Reset first.
- 39f8adf: Allow usernames with at least 3 characters in onboarding, profile settings and the profile edit form.

## 1.51.0

### Minor Changes

- 34a05bf: Redesign the reviews on the game and profile screens. The game Reviews tab and the profile overview and Reviews tab now load cursor-paginated feeds with rating filters, sort tabs, a text-only toggle, author and game side panels, mobile filter and comment sheets, and inline cursor-paginated comments. Review cards share one layout for full-text, short and score-only reviews across web and mobile.

## 1.50.2

### Patch Changes

- f35429e: The "View franchise" action on a library entry now opens the franchise page instead of a modal listing its games, on desktop and mobile.

## 1.50.1

### Patch Changes

- edf740b: Fix the Reviews feed toolbar stacking so the "Only with text" label renders above the hero media instead of being covered by it.

## 1.50.0

### Minor Changes

- 54fd74f: Redesign the Home with the V5 layout: state-aware hero (signed in, visitor and first visit), Daily card/ranking, seasonal events, main and side columns, and compact rail section headers.
- 54fd74f: Add the Reviews feed screen with the weekly rating ruler, recent/trending/following tabs, text filter, grouped score-only reviews, inline comments, focus game panel, wide-screen index and mobile game sheet, load it through a cursor-paginated feed, and link it from the V5 Home recent reviews section.

### Patch Changes

- 54fd74f: Keep the web Reviews feed toolbar in the page flow and restore the original-vs-translation switch on feed reviews, with the client choosing translations like the rest of the site.

## 1.49.0

### Minor Changes

- d96561d: Supporters can use an animated GIF as their profile avatar or banner. The original GIF goes through the existing video crop and upload flow with a 15 MiB limit, and the server converts it to a video; non-supporters still can't upload GIFs.

## 1.48.3

### Patch Changes

- 82f9679: Fix the yearly Recap for games without tracked playtime: keep them in the played games count, exclude them from the hours chart and top games ranking, hide empty hours sections, and show sub-hour durations as minutes.

## 1.48.2

### Patch Changes

- b0a046f: Show and open notifications for likes and comments on captures.

## 1.48.1

### Patch Changes

- ab50991: Show every supported connection on the landing and About pages, including Nintendo, Amazon Games and RetroAchievements, and refresh connection mentions across onboarding, Premium and empty states.

## 1.48.0

### Minor Changes

- 8c0fded: Add RetroAchievements connection support across settings, importer, playtime, achievements, and admin unmapped external games.

## 1.47.1

### Patch Changes

- 4ebada2: Add product analytics events for sign-up, library import, games added, Daily results and subscription checkout.

## 1.47.0

### Minor Changes

- 3bfd452: Onboarding is now the Living Shelf: a short, guided setup where you choose how the community finds you, connect the stores you use and mark your first games, seeing your shelf come to life as you go. Finishing it unlocks the First Shelf milestone.

  Your profile now has its own address — gamenode.app/your-name — which both the website and the app can open, and sharing your profile always points there.

  Home also keeps a way back into setup while it is unfinished, and quick shortcuts to the things you said you care about: logging a session, drawing what to play next, or opening Daily Nodes. Connecting a store from the setup flow now brings you right back to it.

## 1.46.7

### Patch Changes

- 4cbf24c: Install, build, test and serve every app with Bun instead of Node.js and pnpm, and upgrade the mobile build to Vite 8 and its tests to Vitest 5.

## 1.46.6

### Patch Changes

- edbab17: Keep showcase cell metadata hidden until hover/focus, so game names and counters no longer cover the photos on narrow screens.

## 1.46.5

### Patch Changes

- 1121343: Home sections load with the page again instead of waiting until you scroll near them, so scrolling never stops to fetch. The sections' code still loads on demand and their skeletons still cover a slow chunk.

## 1.46.4

### Patch Changes

- 4e22d29: Make the game page hero full-bleed on phones: the artwork now runs edge to edge and up behind the see-through topbar, like in the mobile app, instead of sitting inside the shell gutter.

## 1.46.3

### Patch Changes

- d57b47f: Going back to a page now returns you to where you were instead of the top, with everything you had already loaded still in place.
- d57b47f: The sections further down the home page now load before you reach them, and their placeholders match the final layout, so scrolling no longer shows blank gaps or makes the page jump.

## 1.46.2

### Patch Changes

- 2019107: Optimize web vitals, bundle sizes, and request waterfalls across Home, Explore, Game Info, Profile, and marketing pages: SSR-prefetch the Home hero and seasonal events with an in-process SWR cache, defer below-the-fold sections and hidden tabs, split heavy editors/modals and lazy theme fonts out of initial bundles, replace Tiptap in read-only rich text rendering with a lightweight allowlist sanitizer, convert hero/landing PNGs to WebP, disable eager viewport link prefetching on web, and fix footer/avatar/progress accessibility.

## 1.46.1

### Patch Changes

- 13220ed: Theme the Dock's scrollbar and stop it from adding a horizontal bar on short viewports.

## 1.46.0

### Minor Changes

- c0d9e11: Unified content reports. Reports are now reviewed in a single queue grouped by target, with the reported content snapshot attached, the same six categories everywhere, reporting for capture comments, and moderation notifications that say whether content was removed.

## 1.45.1

### Patch Changes

- aee7634: Keep the game page quick-add menu inside the viewport. The menu is now anchored to the chevron, capped to the space available on the side it opens and scrolls when the content is taller than the screen, so it no longer opens off the top or bottom of the viewport on mobile.

## 1.45.0

### Minor Changes

- ac9705b: Add an "Outside the library" filter to the "What to play?" picker: it also draws released games similar to the ones you liked, and offers to add them to your library right from the result.

## 1.44.0

### Minor Changes

- edaa0d2: Bring back the home trending hero, the diagonal-cut search bar (with the "/" shortcut), the solid nav icons for the active Dock item, and move the logo to the top of a full-height Dock on desktop, with Wrapped above Explore and the small GameNode mark at the top of the collapsed Dock.

  On web, the default home now uses the console-style hero. Searching collapses it to the search field and lists every result in the usual grid with pagination, as on main, and clearing the search brings the hero and the home sections back. The Dock gets diagonal cuts, enter/exit animations and expands on hover; the header is always transparent; the account menu gets matching cuts and the redundant Profile item leaves the Dock.

  Wrapped starts with 5% blur and 95% art opacity, shows a larger official image picker and skips transparent logo artworks.

## 1.43.0

### Minor Changes

- f9b0a47: Advertise the Supporter hourly player sync: landing plan card, Premium plan list, comparison and FAQ, About premium groups, and the supporter settings library perk.

## 1.42.1

### Patch Changes

- cbf423a: Fix the profile reviews list so every review card fills the column instead of shrinking to its own content width.

## 1.42.0

### Minor Changes

- d9e2bc9: Add the company and franchise pages from the Figma design in both apps. The shared `@repo/ui` feature has the hero with the company's logo, parent company and role counts over a mosaic of its best-known covers (a single cover when there are too few), the IGDB description with "read more", the role-filtered games grid and the details, franchises and subsidiaries panels, plus the loading, few-data, 404 and error states.

  On the web, the four catalog endpoints (`/v1/game/companies/:id`, `/v1/game/companies/:id/games`, `/v1/game/franchises/:id`, `/v1/game/franchises/:id/games`) come through the generated client, the developer and publisher of the game page link to their company page, and the pages render with the data prefetched in `getServerSideProps`. The mobile app adds `/company/:id`, `/company/:id/games` (infinite list, twenty per page) and `/franchise/:id` with a floating media header, an action sheet for sharing and a bottom sheet for the full IGDB text, all through the presenter registry.

## 1.41.2

### Patch Changes

- c446ac4: Capture viewer: keep the active filmstrip thumbnail in view while navigating with the arrow keys, zoom the desktop photo on a plain click (matching the zoom-in cursor) and make zoomed panning follow the pointer without the trailing transition.

## 1.41.1

### Patch Changes

- 5b28398: Revert the Wrapped Mosaic template and hide-hours switch, the mobile console hero, and the shared mobile UI changes from #201. The game page capture caption fix is kept.

## 1.41.0

### Minor Changes

- bae768f: Add a switch to hide the hours of each game in the Wrapped cards and a Mosaic template. The mobile home now opens with the console hero, and the console hero no longer autoplays game trailers.

### Patch Changes

- 3bccea3: Redesign the trending review card: the game name opens the card, followed by the reviewer and rating, so the Visit button no longer gets cut off.

## 1.40.1

### Patch Changes

- acc218b: Capture viewer: pull the mobile comments sheet between its collapsed and expanded states, keep the gesture legend below the photo instead of over it, and add pinch, wheel and button zoom on mobile and desktop.

## 1.40.0

### Minor Changes

- eaa5a34: New "What to play?" block on the home page, replacing "Based on your played games" for signed-in users with at least five planned games. It opens a picker with filters, a live count, a random draw and a duel, a daily suggestion set, and a snooze action, and it is also reachable from the "What to play?" button in your own library. On mobile the picker opens as a bottom sheet.

## 1.39.0

### Minor Changes

- 22d1778: Redesign the game page from the new design: a full-bleed hero with the cover, quick actions and library status, plus five tabs (Overview, Reviews, Captures, Discussion, Achievements) that share a two-column panel layout on desktop and a single column on mobile. The app's game page header now floats over the hero.

### Patch Changes

- 22d1778: Use the extra room on large and ultrawide monitors: the content container grows from 1408px to 1760px (2080px on screens 2560px or wider) and grids, carousels and the Explore ranking rail gain columns/slides, so covers keep their usual size instead of stretching. The game page stops capping itself at the Figma's 1144px on those screens and fills the container like the other pages, with its side column growing to 400px.

## 1.38.3

### Patch Changes

- a4109d8: The "Add capture" picker of a narrated album now asks the server to leave out the captures already in the album (`excludeAlbumId`), so every page is made of captures that can still be added: it no longer shows "No captures yet" over captures that exist, "Show more" always brings new captures, and the empty state says when every capture already belongs to the album.
- a4109d8: Authors now always read their own text in the original: captions, album intros and chapter narratives, capture comments, reviews, posts, comments, the profile bio and collection descriptions are no longer auto-translated (nor offer "See translation") for the person who wrote them, and no translation is requested for them.

## 1.38.2

### Patch Changes

- 0cbeaec: Read the active showcase cover capture directly from the profile response across the profile banner, mobile sidebar menu, settings preview, Xbox profile theme, and link previews, eliminating the banner flicker on profile load.

## 1.38.1

### Patch Changes

- ca0ed1f: Choose the profile cover from the "Change banner" modal: a new "My captures" source lists your captures with search, previews the pick in both device sizes, and saves it as the cover. The showcase editor gets a "Profile cover" block that says where the cover comes from (the featured capture, a chosen capture, or the uploaded banner/none), previews the cover at the real banner ratio (kept apart from the showcase preview, since it is not part of the layout), and adds a "Use as cover" control to each showcase slot; the star on the picker tiles and the "Featured becomes profile cover" switch are gone. The mobile capture viewer can set and remove the cover, the profile header has one banner button that opens the right editor, uploading a banner replaces a capture cover, and the settings banner preview shows the capture cover. The label on a capture cover shows only the game and playtime. The cover uses one icon everywhere. The picker keeps cached captures visible when a background refresh fails and loads older captures with "Show more".

## 1.38.0

### Minor Changes

- a04305e: Upload captures in parallel and track the server's background processing: the upload queue keeps three requests in flight, pauses on the processing backlog, shows processing/waiting states and a Done flow, and the owner gallery gets a processing banner with failed-capture dismissal.

## 1.37.0

### Minor Changes

- c3e6c59: Add Captures: upload, crop and organize game screenshots into albums, browse the captures feed, save other players' captures, pin a showcase on your profile and see captures alongside your journal play log. Captures support comments, likes, spoiler flags, reports and content translation.

### Patch Changes

- c3e6c59: Refresh the library, its sidebar counters and the per-game library badges after adding or changing a game through the quick-add menu on the game page or in the search modal.

## 1.36.0

### Minor Changes

- 60c6f33: Redesign the Game Importer for Web and Mobile with infinite scroll, playtime and last-played metadata, sorting, multi-select with select-all/exclusion, batched import with inline progress and stop/retry controls, initial status and collections selection, and dedicated all-imported and private-library states.

## 1.35.0

### Minor Changes

- 8bf5ba3: Redesign the game-in-library entry page across desktop and mobile for both owners and visitors, with synced playtime sessions, inline record editing, DLC/expansion and franchise tracking, side-by-side visitor comparison, and unified click-to-page navigation with explicit Quick Edit (`E`, `Space`, or `⋯`).

## 1.34.7

### Patch Changes

- 6b36ecf: Remove the game name autocomplete dropdown from the search bar (results already follow the typing) and add a Games/Users switch to the mobile search page so users can be found by name.

## 1.34.6

### Patch Changes

- 1e08f53: Keep the Explore shelf arrows under the pointer while they are pressed. Mantine's pressed style was replacing the vertical centering transform, so the button dropped mid-click and the first click was lost; the arrows now sit in their own positioned wrapper.

## 1.34.5

### Patch Changes

- f70694b: Let the library cover menu's shortcut hints (`C`, `F`, `E` and `1`–`5`) run while the menu is open, and keep them working when focus sits on a control inside the cover or row, such as the `⋯` trigger after its menu closes.

## 1.34.4

### Patch Changes

- 8dbafcb: Make the app faster to start and more responsive:

  - The saved cache loads without blocking the screen. It is written in small pieces in the background, and it no longer keeps unused data or past days' release calendars.
  - Session recording starts after the app is ready.
  - Review and comment text renders without creating an editor for each card.
  - Opening a page or switching tabs renders the new screen without freezing the tap, and links on hidden tabs no longer re-render on every navigation.
  - The library loads games one page at a time and opens in the phone layout.

## 1.34.3

### Patch Changes

- 5b48bfe: Fix the Add to collection picker keeping a stale checkbox after a game is added, and let mobile bottom sheets close by dragging them down.

## 1.34.2

### Patch Changes

- 385c1f7: Fix saving a library view from the filters: the "Save view" dialog now opens above the filters popover, Escape or a click outside closes only the dialog, and the filters drawer footer no longer squeezes its match count.

## 1.34.1

### Patch Changes

- 54be5e8: Enter the library selection mode when a cover or row checkbox is checked, so the bulk actions and selection header appear without pressing "Select" first.

## 1.34.0

### Minor Changes

- 0a0ed83: Redesign the library page with filters, sorting, grouping, summary counts, bulk actions, saved views and collection reordering. Playtime copy now refers only to synced playtime. Review pagination now follows the available results, since rankings no longer return a total.

## 1.33.4

### Patch Changes

- 6db3432: Open the Recap stories instantly. The mobile router now keeps the Recap and stories routes exact, so tapping "Ver em stories" enters the stories view instead of leaving the Recap screen on display; the web route no longer waits on a server roundtrip.

## 1.33.3

### Patch Changes

- 823bd71: Point every Discord link at the current invite and make the trending games clickable: the home spotlight opens the game from the cover, title, meta and summary, and both landing marquee copies respond to clicks instead of the moving duplicate swallowing them.

## 1.33.2

### Patch Changes

- dcfc66b: Keep library, profile and achievement data fresh without a manual reload. Web and mobile now share a one-minute stale window, so pages refetch data older than a minute when they open, regain focus or reconnect. Importing, adding, editing or removing games refreshes the library, collections, profile stats and journal. On mobile, returning to the app after a minute refreshes the visible data, and the cache restored at launch is refreshed in the background.

## 1.33.1

### Patch Changes

- 283d4de: Fix the GameNode logo contrast on the sign-in screen: it no longer turns black on the dark screen under the Ruins theme, and the desktop hero shows it in a single light ink over the orange artwork.

## 1.33.0

### Minor Changes

- 6180e66: Add Amazon Games account connection and library import to mobile and web, including the link guide, delegated-code callback validation, and privacy scrubbing for Amazon OpenID callback URLs. Admin now recognizes Amazon Games external entries.

## 1.32.5

### Patch Changes

- 85f1b69: Show an empty state on profile collections and achievements when there is nothing to list, for visitors as well as the owner.

## 1.32.4

### Patch Changes

- 4eace99: Include expanded games (such as _Ketsui Deathtiny_ and _Persona 5 Royal_) in default game search and library filters, show `expandedGames` under "Other versions of this game" and `expandedGameOf` under "Expanded version of" on game pages, and load related games through the new lean `GET /v1/game/repository/:id/related` endpoint (`game-node-app/game-node-server#306`).

## 1.32.3

### Patch Changes

- 751399b: Remove the cover "title hidden" mask overlay and flicker between reveal levels in Daily, reveal the full 16:9 artwork once an Artwork round ends, display shared genre and platform clues on non-correct guesses, and allow 2-character game search queries. Pairs with the server's crisp cover crop and artwork macro zoom-out reveal update (`game-node-app/game-node-server#299`).

## 1.32.2

### Patch Changes

- 34684b1: Show the saved review the first time the Review tab of the Edit game modal is opened. The rating and text were only filled in after switching to another tab and back because the form state was written to the parent `review` path while the panel watched `review.rating` and `review.content`.

## 1.32.1

### Patch Changes

- ad1447d: Release the expanded MCP permission labels and clear the lint errors that blocked the previous web and mobile release.

## 1.32.0

### Minor Changes

- 2220a9e: Guild Seals, Emporium, Passport, Arcs, and Community Bounties for web and mobile, plus hardened error recovery, spending/abandon confirmation guardrails, chrome deduplication, Ruins light-theme alignment, keyboard accessibility, and clickable game/library links.

## 1.31.1

### Patch Changes

- fb7deb0: List every importable platform on the importer landing page: connected accounts open their import queue, and the remaining platforms offer the connection setup in place.

## 1.31.0

### Minor Changes

- dc62a59: Explore on the web now looks like the app: period picker and genre chips on top, a ranked "Top overall" shelf and one shelf per genre, laid out for phones, tablets and desktops. "See all" and the chips open the ranking grid, and the platform, theme and mode filters stay available behind the filter button. Both apps now share the same screen.

  Resizing or rotating the screen on pages with many covers no longer fails with "Maximum update depth exceeded".

## 1.30.1

### Patch Changes

- d0cd057: Faster navigation and fewer API requests: lists batch their game, review, profile, statistics and own library entry reads, comment counts come from statistics, the release calendar only loads the days it shows, explore pages stop re-requesting earlier pages, signed-out visitors skip requests that could only fail, and the mobile app freezes inactive tabs and persists its cache off the main path.

## 1.30.0

### Minor Changes

- 1a72687: Adventurers Guild early access for supporters: quest board, contracts and Lina the receptionist. Requires the server's `add-adventurers-guild` release to be deployed first.

### Patch Changes

- 1a72687: Guild contract deadlines, account XP and expiring reminders
- 1a72687: Fix Guild and empty-state text contrast in the Ruins, GameNode and Xbox themes

## 1.29.0

### Minor Changes

- 6c7d813: Redesign the game share screen: Story and Feed image cards with selectable background (art, plain, transparent) and optional rating, playtime, achievements and owned-platform blocks. It is available signed out, for games outside the library and without a review, and mobile can now save the generated image to the device.

## 1.28.2

### Patch Changes

- e6642d2: Fix blog article text contrast in light themes such as Ruins by theming the article body from tokens.

## 1.28.1

### Patch Changes

- d8a035f: Fix light-theme contrast across the Ruins theme (Year Recap, mobile tab bar, Settings, Supporter, Wrapped, Awards, Events, Daily, Journal, and shared UI), prevent Vite from tree-shaking the Ruins primitives stylesheet in mobile builds, and add ESLint, CSS, and rendered light-theme contrast CI guards.

## 1.28.0

### Minor Changes

- 3d5c362: Add Ruins, a light sepia-and-graphite theme in the Supporter-only Special themes in Appearance. It brings square corners, Zen Kaku Gothic New with Share Tech Mono for metadata, ruled numbered section headers, a hard-shadow selection style and slightly sepia covers.

  Ruins has its own options on each device: a boot terminal when GameNode opens (always, once a day or never; skipped by tap, click, Esc or Enter, and reduced to a short static logo when the system asks for reduced motion), an optional paper texture and a loading scanline. The app's color scheme now follows the active theme, so Mantine and Ionic components render in light colors under Ruins and stay dark under GameNode and Xbox. On Android, the launch splash follows the theme too: Ruins opens with its ink-on-paper colors, and the boot terminal starts once the splash is gone. Dark cards over game art (trending games, trending reviews, the Explore featured game) now follow the theme instead of staying black, and the release calendar's today marker stays readable when the day has no releases.

## 1.27.1

### Patch Changes

- 86e936d: Keep five games visible in the home trending carousel on small web screens and show up to 15 where space allows. Use higher-resolution covers for the featured game and thumbnails.

## 1.27.0

### Minor Changes

- 40bb692: Search games inside a library or collection by title or alternative name. The search keeps its place in the URL across tabs, sorting and filters, and shows a clear message with a way back when nothing matches.

  On phones, the library no longer shows a collection picker above the games; collections stay one tap away in the navigation. On tablets, the collections sidebar now sits beside the games instead of stacking above them.

## 1.26.1

### Patch Changes

- c9a1fb4: Improve the Xbox console header contrast over the hero and crop the YouTube player chrome from the home trailer so only the footage shows.

## 1.26.0

### Minor Changes

- 3112805: Supporters can choose the Xbox-inspired theme in Appearance on web and mobile. It adds a console layout and themed screens. The selection stays on the device across reloads and restarts. Dark (GameNode) stays available to everyone.

## 1.25.2

### Patch Changes

- 440e532: Make creating a collection easy to find: a labeled "New collection" button in the library sidebar and next to the collection picker on small screens, a create button and empty state in the profile Collections tab, and a "New collection" shortcut in the add/edit game form that selects the new collection.

## 1.25.1

### Patch Changes

- 2579684: Add Previous and Next category buttons and a "1/3 nominations picked" counter to the Awards nominations screen. Categories can be skipped or left with fewer than three picks.

## 1.25.0

### Minor Changes

- c216024: Ship the changes merged in #151 and #153, whose releases did not run because main's checks were failing:

  - Redesign the home "Trending games" section with a featured game spotlight (blurred screenshot background, large cover, summary) and a selector of smaller covers that rotates every 10 seconds. The spotlight keeps a fixed height, pauses while focused and has a pause button; the Explore trending shelf uses the same style and both show a retry when loading fails.
  - Add the Aura Story template to Wrapped, ported from Echo: a brand-colored glow on the dark ground behind a tilted row of the top covers, the hours as a large accent figure and four panel tiles.
  - Improve text contrast on brand-orange controls: filled buttons, icons and indicators now use dark text (5.3:1 instead of 3.6:1), and light badges use a slightly lighter orange that reaches 4.5:1.
  - Mobile: redesign GameNode + IA, Posts, Achievements, Stats, Journal and Reviews screens with the grouped-card style used in Settings, with the same 16px margins on every screen. GameNode + IA now starts on Claude.ai, with terminal assistants under "Other assistants". Journal months follow the app language.
  - Mobile: redesign the Settings screen: four grouped cards (Account, Library & display, Platforms & import, Apps & tools) with icon rows, a violet supporter entry and 44px connection actions.
  - Web: parity with mobile: localised month names, an empty state and an "add a game" shortcut in the journal, loading and empty states in the posts feed, gray/green library stats chart with a legend, a friendly retry message when a platform connection fails to load, and readable dark text on orange chips and segmented controls.

## 1.24.0

### Minor Changes

- 6eed7a3: Redesigned the mobile sidebar menu with sections, added trending shelves and genre chips to Explore, and added an activity shelf to the mobile home. Activity items, event cards, library tabs and the trending review carousel were polished.

## 1.23.2

### Patch Changes

- bd1f186: Profile activity heatmap now only offers years that have journal entries instead of always showing the previous two years.

## 1.23.1

### Patch Changes

- 6ac169b: Show alternate languages below the blog byline. Open a single translation directly or choose from a menu when several are available, including in the admin preview.

## 1.23.0

### Minor Changes

- ada8fff: Redesigned the blog home: category labels on posts, a hero with compact rows, a shelf per category, pill navigation with the active entry highlighted, and a grayer card surface. On mobile the tab bar now slides out on blog pages.

## 1.22.4

### Patch Changes

- b6ea409: Blog lists (feed, archive and the post page's recent posts) use the same editorial card as the home carousel. Blog cards no longer nest the author's profile link inside the post link.

## 1.22.3

### Patch Changes

- 587edce: Remove the promised "Email code" sign-in method from privacy settings.

## 1.22.2

### Patch Changes

- 10815b9: Improve SEO and link previews across the website. Blog posts, profiles, libraries, collections, library entries, activities, recaps, awards and the remaining public pages now have their own titles, descriptions and preview images. Pages also get canonical and `hreflang` links, structured data (games, blog posts, profiles), a sitemap at `/sitemap.xml` and a `robots.txt`. Missing games return a 404, and Portuguese pages declare `lang="pt-BR"`.

## 1.22.1

### Patch Changes

- a0b575e: Request higher-resolution game covers wherever they render large: the profile favorites grid, the recap page's top game, community cards and card backdrops, the recap cover art, awards nominee and GOTY images, the release calendar agenda, the daily result panel, the landing game cards and the related-games carousel.

## 1.22.0

### Minor Changes

- 7320bdb: Ship the shared profile screen and settings-panel rework on web and mobile, which failed to release after its check run broke on the mobile connection item test, and keep that test aligned with the link-based importer call to action.

## 1.21.2

### Patch Changes

- a7f2745: The game page actions are one shared component now. Mobile gets the reworked layout: the add/update split button spans a full row, and favorite, cover, visibility and share sit on one row that never wraps, with "Remove from library" behind the More actions menu. Icon buttons are labelled for screen readers, and the favorite button stays visible (but inactive) when the game is not in the library. On touch screens, visibility keeps its own button because the More actions submenu depends on hover; on web the submenu is unchanged. Sharing still opens the native sheet on mobile — it is injected through the new `shareFile` hook registry — and dismissing the share sheet no longer shows an error.

## 1.21.1

### Patch Changes

- 0a35937: Rework the game page action buttons: the add/update split button now spans the full row, and favorite, "Change cover" and share share a second row without wrapping. Library visibility and the destructive "Remove from library" action move into a "More actions" menu (visibility is a submenu). The favorite button now explains why it is disabled and reflects its state in its label.

## 1.21.0

### Minor Changes

- 73ec180: Ship the library and per-game visibility controls (public, followers-only and private) and the Home Awards nomination cover art in every card layout. Both were committed but never released because their earlier release runs failed or were cancelled.

## 1.20.2

### Patch Changes

- fe4dc44: Upgrade Next.js to 16.4.6 to address a published security advisory.
- fe4dc44: Show the "Your nomination" cover art on the Home Awards nominations card in the wide and mobile layouts too, not only in the half layout.

## 1.20.1

### Patch Changes

- 17962c0: Improve banner image framing with vertical positioning, zoom, and profile previews for desktop and mobile before uploading.

## 1.20.0

### Minor Changes

- 1c38cea: Add the Daily ranking (overall and per mode, by period, with a following filter), the ranking result card after each daily, the weekly challenge with a friends ranking, and unlimited Cover and Specs practice. Requires the server's `add-daily-ranking-and-challenges` release to be deployed first.

## 1.19.3

### Patch Changes

- 7468fab: Align the Awards ballot and results pages with the Figma design: event band with phase timeline, category list with progress, nominee grid cards, vote bar and mobile sheet, GOTY hero with vote shares, scoreboard and category tiles.

## 1.19.2

### Patch Changes

- 8dce44b: Rebuild the Home "Happening on GameNode" cards to match the design: new card surface with glow, eyebrow, headline and buttons, the Awards phase bars with the "Sua indicação" art, and the Retrospectiva hours figure with the labeled monthly bars.
- 8dce44b: Keep the Wrapped entry in the sidebar and Dock next to the yearly Recap, and move Wrapped to `/wrapped` (`/recap` on the web redirects there).

## 1.19.1

### Patch Changes

- 8b6c538: Rebuild the Recap page to match the design: flat sections for the hero nodes chart, most played game, play calendar heatmap, community, genres, platforms, backlog units, Awards and goal cards, and cap the Home recap card monthly strip on wide layouts.

## 1.19.0

### Minor Changes

- c11f9ab: Integrate the 2026 Recap and Awards: a seasonal events section on the Home with Awards and Recap cards that follow the server phase, Awards/Retrospectiva entries in the web Dock and the mobile menu, community nominations, a ballot with game context, personal GOTY and a public shared ballot, results with a personal scoreboard, the new year Recap page with its five shareable 1080×1920 stories and the next-year goal, plus the Awards, Recap and goal notifications.
- c11f9ab: Localize Awards category content: web and mobile show the English or Portuguese (pt-BR) name and description of each Awards category when that translation exists, falling back to the base text otherwise, and the admin category form edits both locales and shows which locales each category covers.

## 1.18.2

### Patch Changes

- 1ff726d: Reduce activity feed requests by using embedded card data and like state, and load achievement details only when opened.

## 1.18.1

### Patch Changes

- 7d58aa3: Add the public Premium landing page at `/premium` with the new perks, plan comparison, monthly/yearly pricing, supporters wall and FAQ, and point the landing header and footer Premium links to it.

## 1.18.0

### Minor Changes

- 01dcf23: Redesign the Wrapped cards and editor around the game covers: the cards lead with the hours and the top game's cover, show how much of the period it took and hide the comparison with the previous period unless asked for. The editor previews the real templates, and any card can use a photo or a video clip as its background, with an overlay intensity control for contrast.

### Patch Changes

- 01dcf23: Fix link previews on WhatsApp and X: the banner and the Open Graph and Twitter tags now use absolute URLs, a lighter 1200x630 image, and no longer repeat on pages that set their own.

## 1.17.2

### Patch Changes

- 3b044fb: Keep the picked clip loaded on the Recap screen: the video preview URL is created when the file is chosen instead of in an effect, so the preview stays ready for export.

## 1.17.1

### Patch Changes

- 86535c0: Redesign the About page with the new marketing sections, real Premium supporters wall, Premium section and closing calls to action.

## 1.17.0

### Minor Changes

- a521725: Redesign the Feats page with the profile level card, feats summary, almost-there and event sections, category/search/status filters, per-tier feat cards, tier details with obtained dates, and the code redeem flow that reveals the unlocked feat.

## 1.16.1

### Patch Changes

- b1d10a0: Fix header sizing on web and stop the mobile request progress bar from flashing on background refetches or pushing the page content down.

## 1.16.0

### Minor Changes

- 42fc7f2: Redesign web navigation with a Dock, Topbar and account menu, and add the notification center with a bell popover, a full inbox page and unread badges.

### Patch Changes

- 42fc7f2: Update the About page with the currently supported platforms, the in-app Supporter plan and a GameNode + AI section.
- 42fc7f2: Drop the "Custom game covers" coming-soon promise from the Supporter settings and the landing page.

## 1.15.0

### Minor Changes

- 53372ed: Add supporter profile perks: a badge, a title, an animated avatar border and a theme in the supporter's accent color on the profile, live "Playing now" presence from Steam, a supporters wall on the About page and mobile Supporter screen, and real perk controls in the Supporter settings. Free accounts keep a 5-collection creation limit with an inline upgrade notice in the collection form.

### Patch Changes

- 53372ed: Add a "level not found" 404 screen with pixel-art 404 and trending games.

## 1.14.0

### Minor Changes

- 694a0e5: Add custom game covers: choose an alternative IGDB cover per game, see other players' choices, and set how custom covers are displayed in appearance settings.
- 694a0e5: Let supporters upload looping videos for their profile avatar and banner, played in avatars and banners across web, admin and mobile. GIF avatar and banner uploads are no longer accepted.

## 1.13.0

### Minor Changes

- 2ac0d0a: Move the supporter experience into settings on web and mobile: a redesigned Supporter tab/screen with a plan picker, subscription management, an upcoming-features catalog with a profile preview, an always-free summary and inline checkout result banners. The standalone `/supporter` page is removed on both clients; all supporter links now open the settings surface.

## 1.12.3

### Patch Changes

- 63bffa2: Refresh the GameNode Daily web experience with redesigned puzzle screens, clearer how-to-play guidance, and updated hint and result flows.

## 1.12.2

### Patch Changes

- b866fea: Open the settings modal on mobile web on the settings list instead of the first tab's page, and use an icon back button in the settings page header.

## 1.12.1

### Patch Changes

- f12d14b: Keep the settings menu accessible on short screens and fix page scrolling on mobile web.

## 1.12.0

### Minor Changes

- 3798428: Replace the sidebar avatar menu with a compact menu and a new Settings modal (profile, connections, library, notifications, privacy and sessions, appearance and language, MCP apps, Premium). Old `/preferences` links open the matching tab.

## 1.11.2

### Patch Changes

- e937b25: Remove the upcoming/recent release lists under the home release calendar, fix the clipped "today" ring and show the next 30 days.

## 1.11.1

### Patch Changes

- fd041ce: Fix the CI lint and test failures: remove an unused import from the landing page and relax the GOG copy length check.

## 1.11.0

### Minor Changes

- b046012: Add the home release timeline and expandable monthly calendar, with daily game details and localized release dates.

## 1.10.3

### Patch Changes

- 71260a2: Clarify Nintendo account connection with a short copy-link guide before sign-in, translated instructions, and reduced-motion support.

## 1.10.2

### Patch Changes

- 715cda8: Show the web login screen full-width without the app sidebar and header.

## 1.10.1

### Patch Changes

- 5c23225: Fix the mobile language selector: remove it from the home screen, make the Preferences one apply the language, and start in the saved language. Release web, mobile and admin together.

## 1.10.0

### Minor Changes

- 91f05a1: Add Epic Games connection onboarding and mapping tools.

## 1.9.1

### Patch Changes

- 7b4f53f: Fix blog article body colors on the dark theme by using inverted prose styles.

## 1.9.0

### Minor Changes

- 74c5d36: Add the OAuth consent screen with scope selection and the MCP connection setup experience to web.

## 1.8.0

### Minor Changes

- 5762d5d: Migrate web and admin authentication from SuperTokens to Better Auth.

## 1.7.28

### Patch Changes

- c858b82: Release the latest merged platform achievement catalog for web and admin through the explicit app release pipeline.
