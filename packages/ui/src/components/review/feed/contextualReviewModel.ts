import type { TFunction } from "i18next";
import type { ReviewFeedItemDto } from "@repo/wrapper/server";
import { formatFeedHours } from "./feedModel";

export type ContextualReviewContext = "game" | "profile";

function getPlaytimeHours(authorContext: ReviewFeedItemDto["authorContext"]) {
  const playtimeSeconds = authorContext?.playtimeSeconds;
  if (playtimeSeconds == null || playtimeSeconds <= 0) return null;
  return Math.max(1, Math.round(playtimeSeconds / 3600));
}

export function getReviewPlaytimeText(
  item: Pick<ReviewFeedItemDto, "authorContext">,
  locale: string,
  t: TFunction,
  context: ContextualReviewContext,
  compactHours = false,
) {
  const hours = getPlaytimeHours(item.authorContext);
  if (hours == null) return "";
  return t(
    compactHours || context === "profile"
      ? "reviews.profile.contextHoursCompact"
      : "reviews.feed.context.hours",
    { hours: formatFeedHours(hours, locale) },
  );
}

export function getReviewAuthorContextParts(
  item: Pick<ReviewFeedItemDto, "authorContext">,
  locale: string,
  t: TFunction,
  context: ContextualReviewContext,
  compactHours = false,
) {
  const authorContext = item.authorContext;
  if (!authorContext) return [] as string[];
  const parts: string[] = [];
  const playtime = getReviewPlaytimeText(
    item,
    locale,
    t,
    context,
    compactHours,
  );
  if (playtime) parts.push(playtime);
  if (authorContext.status) {
    parts.push(t(`reviews.feed.status.${authorContext.status}`));
  }
  if (authorContext.platform) {
    parts.push(authorContext.platform);
  }
  return parts;
}

export function getReviewAuthorContextText(
  item: Pick<ReviewFeedItemDto, "authorContext">,
  locale: string,
  t: TFunction,
  context: ContextualReviewContext,
  compactHours = false,
) {
  return getReviewAuthorContextParts(
    item,
    locale,
    t,
    context,
    compactHours,
  ).join(" · ");
}
