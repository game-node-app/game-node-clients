import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "@repo/locales";
import type {
  CaptureResponseDto,
  ReviewCaptureStatusDto,
} from "@repo/wrapper/server";
import { CaptureViewerModal } from "#@/components/captures/viewer/CaptureViewerModal";
import { RichTextContent } from "#@/components/general/editor/RichTextContent";
import type { ContentTranslationState } from "#@/components/translation/hooks/useContentTranslation";
import { ContentTranslationSwap } from "#@/components/translation/view/ContentTranslationToggle";
import { cn } from "#@/util";
import {
  ReviewCaptureBlock,
  ReviewCapturePreview,
  type ReviewCaptureReaderEntry,
} from "./ReviewCaptureBlock";
import {
  MAX_REVIEW_CAPTURES_PER_BLOCK,
  parseReviewCaptureSegments,
  type ReviewCaptureSegment,
} from "./reviewCaptureContentModel";
import styles from "./ReviewCaptureContent.module.css";

export interface ReviewCaptureContentProps {
  content: string | null | undefined;
  captures?: CaptureResponseDto[];
  captureStatuses?: ReviewCaptureStatusDto[];
  layout: "web" | "mobile";
  translation?: ContentTranslationState;
  slot?: string;
  outerClassName?: string;
  bodyClassName?: string;
  /** Clamp classes used by the existing text-only review body. */
  textClampClassName?: string;
  continueButtonClassName?: string;
}

type ReviewRenderItem =
  | { kind: "text"; html: string }
  | { kind: "capture"; entries: ReviewCaptureReaderEntry[] };

function buildRenderItems(
  content: string | null | undefined,
  captures: CaptureResponseDto[],
  captureStatuses: ReviewCaptureStatusDto[],
): ReviewRenderItem[] {
  const captureById = new Map(captures.map((capture) => [capture.id, capture]));
  const statusById = new Map(
    captureStatuses.map((status) => [status.id, status.processingStatus]),
  );
  const segments: ReviewCaptureSegment[] = parseReviewCaptureSegments(content);
  const items: ReviewRenderItem[] = [];

  const pushText = (html: string) => {
    if (!html) return;
    const previous = items[items.length - 1];
    if (previous?.kind === "text") {
      previous.html += html;
    } else {
      items.push({ kind: "text", html });
    }
  };

  let sawCaptureSegment = false;
  for (const segment of segments) {
    if (segment.type === "text") {
      pushText(segment.html);
      continue;
    }
    sawCaptureSegment = true;
    const entries: ReviewCaptureReaderEntry[] = [];
    for (const id of segment.ids) {
      const capture = captureById.get(id);
      if (capture) {
        entries.push({ kind: "capture", capture });
      } else {
        const status = statusById.get(id);
        if (status) {
          entries.push({ kind: "status", captureId: id, status });
        }
      }
      if (entries.length >= MAX_REVIEW_CAPTURES_PER_BLOCK) break;
    }
    if (entries.length > 0) {
      items.push({ kind: "capture", entries });
    }
  }

  // Defensive fallback for callers whose content lost its markers (for example
  // an over-eager translation sanitizer) but still hydrated captures/statuses.
  if (
    !sawCaptureSegment &&
    (captures.length > 0 || captureStatuses.length > 0)
  ) {
    const fallbackEntries: ReviewCaptureReaderEntry[] = [
      ...captures.map(
        (capture): ReviewCaptureReaderEntry => ({ kind: "capture", capture }),
      ),
      ...captureStatuses.map(
        (status): ReviewCaptureReaderEntry => ({
          kind: "status",
          captureId: status.id,
          status: status.processingStatus,
        }),
      ),
    ];
    for (
      let index = 0;
      index < fallbackEntries.length;
      index += MAX_REVIEW_CAPTURES_PER_BLOCK
    ) {
      items.push({
        kind: "capture",
        entries: fallbackEntries.slice(
          index,
          index + MAX_REVIEW_CAPTURES_PER_BLOCK,
        ),
      });
    }
  }

  return items;
}

export function ReviewCaptureContent({
  content,
  captures = [],
  captureStatuses = [],
  layout,
  translation,
  slot = "review-capture-body",
  outerClassName,
  bodyClassName,
  textClampClassName,
  continueButtonClassName,
}: ReviewCaptureContentProps) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const [textCanExpand, setTextCanExpand] = useState(false);
  const [leadingOverflow, setLeadingOverflow] = useState(false);
  const [revealedIds, setRevealedIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [viewer, setViewer] = useState<{ initialIndex: number } | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const leadingRef = useRef<HTMLDivElement>(null);

  const renderItems = buildRenderItems(content, captures, captureStatuses);
  const firstCaptureIndex = renderItems.findIndex(
    (item) => item.kind === "capture",
  );
  const hasCaptures = firstCaptureIndex >= 0;
  const textOnlyHtml = renderItems
    .map((item) => (item.kind === "text" ? item.html : ""))
    .join("");
  const leadingHtml = hasCaptures
    ? renderItems
        .slice(0, firstCaptureIndex)
        .map((item) => (item.kind === "text" ? item.html : ""))
        .join("")
    : "";
  const availableEntries = renderItems.flatMap((item) =>
    item.kind === "capture" ? item.entries : [],
  );
  const availableCaptures = availableEntries.flatMap((entry) =>
    entry.kind === "capture" ? [entry.capture] : [],
  );
  const totalAvailableEntries = availableEntries.length;
  const firstAvailableEntry = hasCaptures ? availableEntries[0] : undefined;
  const remainingCount = Math.max(0, totalAvailableEntries - 1);
  const hasContentAfterFirstCapture =
    hasCaptures && firstCaptureIndex < renderItems.length - 1;
  const hasMoreContent =
    hasCaptures && (totalAvailableEntries > 1 || hasContentAfterFirstCapture);

  useEffect(() => {
    if (!hasCaptures) {
      const root = bodyRef.current;
      if (!root) return;
      const inner = root.querySelector<HTMLElement>(".ProseMirror");
      if (!inner) return;

      const measure = () => {
        if (expanded) return;
        setTextCanExpand(inner.scrollHeight > inner.clientHeight + 1);
      };
      measure();
      if (typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(measure);
      observer.observe(inner);
      return () => observer.disconnect();
    }

    const leading = leadingRef.current;
    if (!leading) {
      setLeadingOverflow(false);
      return;
    }
    const inner = leading.querySelector<HTMLElement>(".ProseMirror");
    if (!inner) {
      setLeadingOverflow(false);
      return;
    }

    const measure = () => {
      if (expanded) return;
      setLeadingOverflow(inner.scrollHeight > inner.clientHeight + 1);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(inner);
    return () => observer.disconnect();
  }, [content, expanded, layout, hasCaptures, leadingHtml]);

  const wrapText = (html: string): ReactNode => {
    const richText = <RichTextContent content={html} />;
    return translation ? (
      <ContentTranslationSwap translation={translation}>
        {richText}
      </ContentTranslationSwap>
    ) : (
      richText
    );
  };

  const handleReveal = (captureId: string) => {
    setRevealedIds((previous) => {
      if (previous.has(captureId)) return previous;
      const next = new Set(previous);
      next.add(captureId);
      return next;
    });
  };

  const handleOpen = (captureId: string) => {
    const initialIndex = availableCaptures.findIndex(
      (capture) => capture.id === captureId,
    );
    setViewer({ initialIndex: Math.max(0, initialIndex) });
  };

  if (!hasCaptures) {
    if (!textOnlyHtml) return null;
    return (
      <div className={outerClassName}>
        <div
          ref={bodyRef}
          className={cn(bodyClassName, !expanded && textClampClassName)}
          data-slot={slot}
        >
          {wrapText(textOnlyHtml)}
        </div>
        {textCanExpand && !expanded && (
          <button
            type={"button"}
            className={continueButtonClassName}
            onClick={() => setExpanded(true)}
          >
            {t("reviews.feed.actions.continueReading")}
          </button>
        )}
      </div>
    );
  }

  const showContinue = hasMoreContent || leadingOverflow;

  return (
    <>
      <div className={outerClassName}>
        {expanded ? (
          <div
            ref={bodyRef}
            className={cn(bodyClassName, styles.captureBody)}
            data-slot={slot}
            data-has-captures={"true"}
          >
            {renderItems.map((item, index) =>
              item.kind === "text" ? (
                <div key={`text-${index}`} className={styles.textSegment}>
                  {wrapText(item.html)}
                </div>
              ) : (
                <ReviewCaptureBlock
                  key={`capture-${index}-${item.entries
                    .map((entry) =>
                      entry.kind === "capture"
                        ? entry.capture.id
                        : `status:${entry.captureId}:${entry.status}`,
                    )
                    .join(",")}`}
                  entries={item.entries}
                  layout={layout}
                  revealedIds={revealedIds}
                  onReveal={handleReveal}
                  onOpen={handleOpen}
                />
              ),
            )}
          </div>
        ) : (
          <div
            ref={bodyRef}
            className={cn(bodyClassName, styles.captureBody)}
            data-slot={slot}
            data-has-captures={"true"}
          >
            {leadingHtml && (
              <div
                ref={leadingRef}
                className={cn(
                  styles.textSegment,
                  styles.leadingText,
                  layout === "mobile"
                    ? styles.leadingClamp4
                    : styles.leadingClamp3,
                )}
              >
                {wrapText(leadingHtml)}
              </div>
            )}
            {firstAvailableEntry && (
              <ReviewCapturePreview
                entry={firstAvailableEntry}
                layout={layout}
                remainingCount={remainingCount}
                revealed={
                  firstAvailableEntry.kind === "capture" &&
                  revealedIds.has(firstAvailableEntry.capture.id)
                }
                onReveal={handleReveal}
                onOpen={handleOpen}
              />
            )}
          </div>
        )}

        {expanded ? (
          <button
            type={"button"}
            className={continueButtonClassName}
            onClick={() => setExpanded(false)}
          >
            {t("actions.showLess")}
          </button>
        ) : (
          showContinue && (
            <button
              type={"button"}
              className={continueButtonClassName}
              onClick={() => setExpanded(true)}
            >
              {t("reviews.feed.actions.continueReading")}
            </button>
          )
        )}
      </div>

      <CaptureViewerModal
        opened={viewer != null}
        onClose={() => setViewer(null)}
        captures={availableCaptures}
        initialIndex={viewer?.initialIndex ?? 0}
      />
    </>
  );
}
