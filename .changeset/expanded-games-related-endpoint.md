---
"web": patch
"mobile": patch
---

Include expanded games (such as *Ketsui Deathtiny* and *Persona 5 Royal*) in default game search and library filters, show `expandedGames` under "Other versions of this game" and `expandedGameOf` under "Expanded version of" on game pages, and load related games through the new lean `GET /v1/game/repository/:id/related` endpoint (`game-node-app/game-node-server#306`).
