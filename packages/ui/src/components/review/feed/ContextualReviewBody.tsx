import type {
  CaptureResponseDto,
  ReviewCaptureStatusDto,
} from "@repo/wrapper/server";
import { ReviewCaptureContent } from "#@/components/review/captures/ReviewCaptureContent";
import type { ContentTranslationState } from "#@/components/translation/hooks/useContentTranslation";
import { cn } from "#@/util";
import styles from "./ContextualReviews.module.css";

export interface ContextualReviewBodyProps {
  content: string | null | undefined;
  layout: "web" | "mobile";
  translation?: ContentTranslationState;
  captures?: CaptureResponseDto[];
  captureStatuses?: ReviewCaptureStatusDto[];
  slot?: string;
}

export function ContextualReviewBody({
  content,
  layout,
  translation,
  captures,
  captureStatuses,
  slot = "contextual-review-body",
}: ContextualReviewBodyProps) {
  return (
    <ReviewCaptureContent
      content={content}
      captures={captures}
      captureStatuses={captureStatuses}
      layout={layout}
      translation={translation}
      slot={slot}
      outerClassName={styles.textBodyBlock}
      bodyClassName={cn(
        styles.textBody,
        layout === "mobile" && styles.mobileTextBody,
      )}
      textClampClassName={cn(styles.textClamp, styles.textClamp6)}
      continueButtonClassName={styles.continueButton}
    />
  );
}
