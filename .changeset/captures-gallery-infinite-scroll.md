---
"web": patch
"mobile": patch
---

Load more captures on the profile captures gallery with an opaque keyset cursor instead of an offset: the first page asks for 60 captures, deep pages stay under the 150 ms p95 budget, and the grid keeps fetching the next page automatically as you scroll (with an inline retry if a page fails) instead of a "Show more" button. The API keeps accepting `offset` for older app versions.
