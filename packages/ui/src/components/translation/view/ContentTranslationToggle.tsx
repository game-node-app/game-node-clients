import type { ContentTranslationState } from "#@/components/translation/hooks/useContentTranslation";
import { getLanguageDisplayName } from "#@/components/translation/util/contentTranslationText";
import { cn } from "#@/util";
import { Anchor, Group, Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconLanguage } from "@tabler/icons-react";
import type { ReactNode } from "react";

/**
 * Wraps the text that swaps between original and translation, and fades it in
 * when the version changes after mount (a switch, or a translation that arrives
 * after the original rendered). Cached translations render still.
 */
const ContentTranslationSwap = ({
  translation,
  className,
  children,
  inline = false,
}: {
  translation: ContentTranslationState;
  className?: string;
  children: ReactNode;
  /** Render a `span` (inside a paragraph) instead of a `div`. */
  inline?: boolean;
}) => {
  const Element = inline ? "span" : "div";
  return (
    <Element
      key={translation.viewKey}
      lang={translation.isShowingTranslation ? translation.locale : undefined}
      className={cn(
        translation.animate &&
          "motion-safe:animate-[gn-fade-in_180ms_cubic-bezier(0.22,1,0.36,1)_both]",
        className,
      )}
    >
      {children}
    </Element>
  );
};

interface Props {
  translation: ContentTranslationState;
  /**
   * `media`: text drawn over imagery (`media-ink`). The action inherits the
   * media ink instead of the brand link color.
   */
  tone?: "default" | "media";
  className?: string;
}

/**
 * The line under a block of user text: "Auto-translated from Portuguese
 * See original" while the translation is shown, or "See translation" while
 * the original is (the reader switched back, turned auto-translation off or
 * reads the original's language).
 * Renders nothing when no translation exists for the reader's language.
 */
const ContentTranslationToggle = ({
  translation,
  tone = "default",
  className,
}: Props) => {
  const { t, i18n } = useTranslation();

  if (!translation.isAvailable) return null;

  const { isShowingTranslation, sourceLanguage, toggle } = translation;
  const uiLanguage = i18n?.resolvedLanguage ?? i18n?.language ?? "en";
  const languageName = sourceLanguage
    ? getLanguageDisplayName(sourceLanguage, uiLanguage)
    : null;

  return (
    <Group
      data-slot="content-translation"
      gap={6}
      wrap="nowrap"
      align="flex-start"
      className={cn("min-w-0", className)}
    >
      <IconLanguage
        aria-hidden
        size={15}
        stroke={1.75}
        className={cn(
          "mt-[2px] shrink-0 transition-colors duration-150",
          isShowingTranslation && tone === "default"
            ? "text-brand-4"
            : "text-[color:var(--mantine-color-dimmed)]",
        )}
      />
      <Text
        component="div"
        size="xs"
        c="dimmed"
        className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 leading-5 [overflow-wrap:anywhere]"
      >
        {/* No separator glyph: when the line wraps, the action moves down whole. */}
        {isShowingTranslation && (
          <span>
            {languageName
              ? t("contentTranslation.labels.translatedFrom", {
                  language: languageName,
                })
              : t("contentTranslation.labels.translated")}
          </span>
        )}
        <Anchor
          component="button"
          type="button"
          size="xs"
          fw={600}
          onClick={toggle}
          underline="hover"
          className={cn(
            "align-baseline leading-5 underline-offset-[3px] transition-colors duration-150",
            tone === "default"
              ? "text-[color:var(--mantine-color-text)] hover:text-brand-4 focus-visible:text-brand-4"
              : "text-[color:var(--gn-media-text)]",
          )}
        >
          {isShowingTranslation
            ? t("contentTranslation.actions.showOriginal")
            : t("contentTranslation.actions.show")}
        </Anchor>
      </Text>
    </Group>
  );
};

export { ContentTranslationSwap, ContentTranslationToggle };
