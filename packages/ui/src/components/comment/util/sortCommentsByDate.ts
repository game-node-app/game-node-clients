import type { UserComment } from "#@/components/comment/types";

/** Oldest first. */
export function sortCommentsByDate(comments: UserComment[]) {
  return comments.toSorted(
    (a, b) =>
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
}
