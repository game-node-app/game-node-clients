---
"web": minor
"mobile": minor
---

Add the company and franchise pages from the Figma design in both apps. The shared `@repo/ui` feature has the hero with the company's logo, parent company and role counts over a mosaic of its best-known covers (a single cover when there are too few), the IGDB description with "read more", the role-filtered games grid and the details, franchises and subsidiaries panels, plus the loading, few-data, 404 and error states.

On the web, the four catalog endpoints (`/v1/game/companies/:id`, `/v1/game/companies/:id/games`, `/v1/game/franchises/:id`, `/v1/game/franchises/:id/games`) come through the generated client, the developer and publisher of the game page link to their company page, and the pages render with the data prefetched in `getServerSideProps`. The mobile app adds `/company/:id`, `/company/:id/games` (infinite list, twenty per page) and `/franchise/:id` with a floating media header, an action sheet for sharing and a bottom sheet for the full IGDB text, all through the presenter registry.
