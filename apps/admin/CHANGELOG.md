# Changelog

## 1.14.0

### Minor Changes

- 1407835: Staff can write a message to the author when they handle a report, and can clear the bio, picture, banner or username of a reported profile. Moderation notifications show the whole message.

## 1.13.4

### Patch Changes

- a2fbbdc: Interface do tema Xbox renovada (home, perfil, página do jogo, cabeçalho e navegação), logo em SVG e sublinhado animado nas abas da página do jogo.

## 1.13.3

### Patch Changes

- 1950702: The Light theme now uses its own GameNode logo, with dark lettering that reads on white surfaces.

## 1.13.2

### Patch Changes

- d09641a: Group review captures uploaded together into the same visible 1/2/3-tile blocks used for existing capture selections, publishing them as a single marker block of up to three captures. Let editors remove one capture from a group and drag a capture block onto another to merge their layouts (up to three captures), for both existing captures and pending uploads.

## 1.13.1

### Patch Changes

- 1a3140d: Add captures to reviews. The review editor can upload new captures or pick existing ones (up to 10, grouped in blocks of three) and place them between text blocks, with a Capture toolbar action and drag support on desktop. Review cards, the game Reviews tab, profile reviews and the home recent reviews render the referenced captures in order, open them in the capture viewer and show processing, failed, private and spoiler states. Deleting or hiding a capture used in a review warns which reviews it will disappear from. The review endpoints return ready captures and unfinished capture statuses, and the admin app drops the Epic namespace fill panel that called an endpoint the server does not expose.

## 1.13.0

### Minor Changes

- 8c0fded: Add RetroAchievements connection support across settings, importer, playtime, achievements, and admin unmapped external games.

## 1.12.1

### Patch Changes

- 4cbf24c: Install, build, test and serve every app with Bun instead of Node.js and pnpm, and upgrade the mobile build to Vite 8 and its tests to Vitest 5.

## 1.12.0

### Minor Changes

- c0d9e11: Unified content reports. Reports are now reviewed in a single queue grouped by target, with the reported content snapshot attached, the same six categories everywhere, reporting for capture comments, and moderation notifications that say whether content was removed.

## 1.11.2

### Patch Changes

- 823bd71: Point every Discord link at the current invite and make the trending games clickable: the home spotlight opens the game from the cover, title, meta and summary, and both landing marquee copies respond to clicks instead of the moving duplicate swallowing them.

## 1.11.1

### Patch Changes

- 283d4de: Fix the GameNode logo contrast on the sign-in screen: it no longer turns black on the dark screen under the Ruins theme, and the desktop hero shows it in a single light ink over the orange artwork.

## 1.11.0

### Minor Changes

- 6180e66: Add Amazon Games account connection and library import to mobile and web, including the link guide, delegated-code callback validation, and privacy scrubbing for Amazon OpenID callback URLs. Admin now recognizes Amazon Games external entries.

## 1.10.2

### Patch Changes

- 6ac169b: Show alternate languages below the blog byline. Open a single translation directly or choose from a menu when several are available, including in the admin preview.

## 1.10.1

### Patch Changes

- fe4dc44: Upgrade Next.js to 16.4.6 to address a published security advisory.

## 1.10.0

### Minor Changes

- c11f9ab: Add the 2026 Awards admin: nomination and eligibility cutoff dates with validation, the current phase on the event list and detail, a nominee count and finalization state for categories, and a Retrospectiva card that sets each year's Recap opening.
- c11f9ab: Localize Awards category content: web and mobile show the English or Portuguese (pt-BR) name and description of each Awards category when that translation exists, falling back to the base text otherwise, and the admin category form edits both locales and shows which locales each category covers.

## 1.9.0

### Minor Changes

- 694a0e5: Add custom game covers: choose an alternative IGDB cover per game, see other players' choices, and set how custom covers are displayed in appearance settings.
- 694a0e5: Let supporters upload looping videos for their profile avatar and banner, played in avatars and banners across web, admin and mobile. GIF avatar and banner uploads are no longer accepted.

## 1.8.2

### Patch Changes

- fd041ce: Fix the CI lint and test failures: remove an unused import from the landing page and relax the GOG copy length check.

## 1.8.1

### Patch Changes

- 5c23225: Fix the mobile language selector: remove it from the home screen, make the Preferences one apply the language, and start in the saved language. Release web, mobile and admin together.

## 1.8.0

### Minor Changes

- 91f05a1: Add Epic Games connection onboarding and mapping tools.

## 1.7.0

### Minor Changes

- 5762d5d: Migrate web and admin authentication from SuperTokens to Better Auth.

## 1.6.4

### Patch Changes

- c858b82: Release the latest merged platform achievement catalog for web and admin through the explicit app release pipeline.

All notable changes to this project will be documented in this file. See [standard-version](https://github.com/conventional-changelog/standard-version) for commit guidelines.
