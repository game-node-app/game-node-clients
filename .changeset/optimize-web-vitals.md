---
"web": patch
"mobile": patch
---

Optimize web vitals, bundle sizes, and request waterfalls across Home, Explore, Game Info, Profile, and marketing pages: SSR-prefetch the Home hero and seasonal events with an in-process SWR cache, defer below-the-fold sections and hidden tabs, split heavy editors/modals and lazy theme fonts out of initial bundles, replace Tiptap in read-only rich text rendering with a lightweight allowlist sanitizer, convert hero/landing PNGs to WebP, disable eager viewport link prefetching on web, and fix footer/avatar/progress accessibility.
