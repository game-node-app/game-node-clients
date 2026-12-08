---
"web": patch
"mobile": patch
---

The "Add capture" picker of a narrated album now asks the server to leave out the captures already in the album (`excludeAlbumId`), so every page is made of captures that can still be added: it no longer shows "No captures yet" over captures that exist, "Show more" always brings new captures, and the empty state says when every capture already belongs to the album.
