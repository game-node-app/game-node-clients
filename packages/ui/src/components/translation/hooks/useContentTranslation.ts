import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useContentTranslationPreferences } from "#@/components/translation/hooks/useContentTranslationPreferences";
import { primaryLanguageSubtag } from "#@/components/translation/util/contentTranslationLanguages";
import {
  hasVisibleText,
  textFingerprint,
} from "#@/components/translation/util/contentTranslationText";
import {
  type ContentTranslationLocale,
  type ContentTranslationSourceType,
  fetchContentTranslation,
} from "#@/components/translation/util/translationBatcher";
import { useTranslation } from "@repo/locales";
import {
  FindTranslationsRequestDto,
  TranslationResponseDto,
} from "@repo/wrapper/server";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

export interface UseContentTranslationOptions {
  sourceType: ContentTranslationSourceType;
  sourceId: string | null | undefined;
  /** The original text as rendered (HTML for rich content, plain text otherwise). */
  content: string | null | undefined;
  /** Who wrote the text: authors always read their own words untranslated. */
  authorId?: string | null;
  enabled?: boolean;
  /**
   * Translation already attached to the item by its list endpoint. When the
   * prop is present (including `null`), no translation request is made.
   */
  preloadedTranslation?: Pick<
    TranslationResponseDto,
    "content" | "sourceLanguage"
  > | null;
}

export interface ContentTranslationState {
  /** Text to render: the translation while it is shown, otherwise the original. */
  content: string | null | undefined;
  /** A stored translation exists for the interface language. */
  isAvailable: boolean;
  isShowingTranslation: boolean;
  /** Detected language of the original, e.g. `pt` or `en`. */
  sourceLanguage: string | null;
  /** Language the translation is in (the interface language). */
  locale: ContentTranslationLocale;
  /** Changes whenever the displayed version changes (original ↔ translation). */
  viewKey: "original" | "translation";
  /**
   * Fade the text in: the reader switched, or the translation arrived after the
   * original was already on screen. Never on a first render with cached data.
   */
  animate: boolean;
  toggle: () => void;
}

/** Interface language as a translation target (`pt*` → `pt-BR`, otherwise `en`). */
export function useContentTranslationLocale(): ContentTranslationLocale {
  const { i18n } = useTranslation();
  const language = i18n?.resolvedLanguage ?? i18n?.language;
  return language?.startsWith("pt")
    ? FindTranslationsRequestDto.targetLocale.PT_BR
    : FindTranslationsRequestDto.targetLocale.EN;
}

export function getContentTranslationKey(
  sourceType: ContentTranslationSourceType,
  locale: ContentTranslationLocale,
  sourceId: string,
  content: string,
) {
  return [
    "translations",
    sourceType,
    locale,
    sourceId,
    textFingerprint(content),
  ] as const;
}

/**
 * Stored machine translation of user content into the interface language, with a
 * per-item "see original / see translation" switch.
 *
 * The translation is shown by default unless the reader turned auto-translation
 * off or listed the original's language under "Languages I read"; then the
 * original stays and the switch offers the translation instead.
 *
 * Only reads what the server already produced: no translation means the text is
 * already in the reader's language (or its translation isn't ready), so the
 * original stays and the switch is hidden. Requests from the same render are
 * batched into one call.
 */
export function useContentTranslation({
  sourceType,
  sourceId,
  content,
  authorId,
  enabled = true,
  preloadedTranslation,
}: UseContentTranslationOptions): ContentTranslationState {
  const locale = useContentTranslationLocale();
  const viewerId = useUserId();
  const { preferences, isReady } = useContentTranslationPreferences();
  // The reader's own pick, scoped to the item it was made on: views that reuse
  // one hook while paging between items (capture viewer, feed carousel) start
  // each item from the preferences again. `null` follows the preferences.
  const itemKey = sourceId ?? "";
  const [picked, setPicked] = useState<{
    itemKey: string;
    choice: "original" | "translation";
  } | null>(null);
  const choice = picked?.itemKey === itemKey ? picked.choice : null;
  const text = content ?? "";
  const isOwnContent = !!authorId && authorId === viewerId;
  const canTranslate =
    enabled && !isOwnContent && !!sourceId && hasVisibleText(text);
  const hasPreloadedTranslation = preloadedTranslation !== undefined;

  const query = useQuery<TranslationResponseDto | null>({
    queryKey: getContentTranslationKey(
      sourceType,
      locale,
      sourceId ?? "",
      text,
    ),
    queryFn: () => fetchContentTranslation(sourceType, sourceId!, locale),
    enabled: canTranslate && !hasPreloadedTranslation,
    retry: false,
  });

  const translation = canTranslate
    ? hasPreloadedTranslation
      ? (preloadedTranslation ?? null)
      : (query.data ?? null)
    : null;
  const sourceLanguage = primaryLanguageSubtag(translation?.sourceLanguage);
  const translateByDefault =
    isReady &&
    preferences.autoTranslate &&
    !(sourceLanguage && preferences.keepOriginal.includes(sourceLanguage));
  const showTranslation =
    translation != null &&
    (choice ? choice === "translation" : translateByDefault);
  const viewKey = showTranslation ? "translation" : "original";
  // The version on screen when the item first rendered: a cached translation
  // shows without a fade, also after paging to another item.
  const [initial, setInitial] = useState({ itemKey, viewKey });
  if (initial.itemKey !== itemKey) setInitial({ itemKey, viewKey });
  const initialViewKey =
    initial.itemKey === itemKey ? initial.viewKey : viewKey;

  return {
    content: showTranslation ? translation.content : content,
    isAvailable: translation != null,
    isShowingTranslation: showTranslation,
    sourceLanguage: translation?.sourceLanguage ?? null,
    locale,
    viewKey,
    animate: choice != null || viewKey !== initialViewKey,
    toggle: () =>
      setPicked({
        itemKey,
        choice: showTranslation ? "original" : "translation",
      }),
  };
}
