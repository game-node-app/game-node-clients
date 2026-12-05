/**
 * Languages offered in "Languages I read". Primary BCP-47 subtags, the same
 * form the server stores (`pt`, not `pt-BR`). Any other code saved on the
 * account is still listed and can be removed.
 */
export const CONTENT_TRANSLATION_LANGUAGE_CODES = [
  "ar",
  "cs",
  "da",
  "de",
  "el",
  "en",
  "es",
  "fi",
  "fr",
  "he",
  "hi",
  "hu",
  "id",
  "it",
  "ja",
  "ko",
  "nl",
  "no",
  "pl",
  "pt",
  "ro",
  "ru",
  "sv",
  "th",
  "tr",
  "uk",
  "vi",
  "zh",
] as const;

/** `pt-BR` → `pt`, `ES` → `es`. Mirrors the server's normalization. */
export function primaryLanguageSubtag(
  language: string | null | undefined,
): string | undefined {
  return language?.trim().toLowerCase().split(/[-_]/)[0] || undefined;
}

/** Primary subtags, deduplicated in first-seen order. */
export function normalizeLanguageList(codes: readonly string[]): string[] {
  const primary = codes
    .map(primaryLanguageSubtag)
    .filter((code): code is string => code !== undefined);
  return [...new Set(primary)];
}
