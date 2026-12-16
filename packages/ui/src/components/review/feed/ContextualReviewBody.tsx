import { useEffect, useRef, useState } from "react";
import { useTranslation } from "@repo/locales";
import { RichTextContent } from "#@/components/general/editor/RichTextContent";
import type { ContentTranslationState } from "#@/components/translation/hooks/useContentTranslation";
import { ContentTranslationSwap } from "#@/components/translation/view/ContentTranslationToggle";
import { cn } from "#@/util";
import styles from "./ContextualReviews.module.css";

export interface ContextualReviewBodyProps {
  content: string | null | undefined;
  layout: "web" | "mobile";
  translation?: ContentTranslationState;
  slot?: string;
}

export function ContextualReviewBody({
  content,
  layout,
  translation,
  slot = "contextual-review-body",
}: ContextualReviewBodyProps) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const [canExpand, setCanExpand] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    const inner = body.querySelector<HTMLElement>(".ProseMirror");
    if (!inner) return;

    const measure = () => {
      if (expanded) return;
      setCanExpand(inner.scrollHeight > inner.clientHeight + 1);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(inner);
    return () => observer.disconnect();
  }, [content, expanded, layout]);

  const richText = <RichTextContent content={content} />;

  return (
    <div className={styles.textBodyBlock}>
      <div
        ref={bodyRef}
        className={cn(
          styles.textBody,
          layout === "mobile" && styles.mobileTextBody,
          !expanded && styles.textClamp,
          !expanded && styles.textClamp6,
        )}
        data-slot={slot}
      >
        {translation ? (
          <ContentTranslationSwap translation={translation}>
            {richText}
          </ContentTranslationSwap>
        ) : (
          richText
        )}
      </div>
      {canExpand && !expanded && (
        <button
          type={"button"}
          className={styles.continueButton}
          onClick={() => setExpanded(true)}
        >
          {t("reviews.feed.actions.continueReading")}
        </button>
      )}
    </div>
  );
}
