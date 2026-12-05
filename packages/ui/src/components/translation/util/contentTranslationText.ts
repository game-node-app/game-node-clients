/** Whether the text has anything to read once markup is removed. */
export function hasVisibleText(text: string | null | undefined): boolean {
  if (!text) return false;
  return (
    text
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/g, " ")
      .trim() !== ""
  );
}

/**
 * Short, stable fingerprint of the source text. It goes into the query key, so an
 * edited text never reuses the cached answer for its previous version.
 */
export function textFingerprint(text: string): string {
  let hash = 5381;
  for (let i = 0; i < text.length; i++) {
    hash = ((hash << 5) + hash + text.charCodeAt(i)) | 0;
  }
  return `${text.length}.${(hash >>> 0).toString(36)}`;
}

/**
 * Name of a detected language in the interface language ("Portuguese",
 * "inglês"), or `null` when the code can't be named.
 */
export function getLanguageDisplayName(
  languageCode: string,
  uiLanguage: string,
): string | null {
  const primary = languageCode.split("-")[0];
  if (!primary) return null;
  try {
    const name = new Intl.DisplayNames([uiLanguage], { type: "language" }).of(
      primary,
    );
    return name && name.toLowerCase() !== primary.toLowerCase() ? name : null;
  } catch {
    return null;
  }
}
