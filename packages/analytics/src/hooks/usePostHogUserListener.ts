import { useEffect, useRef } from "react";
import { useUserId, useUserProfile } from "@repo/ui";
import posthog from "posthog-js";
import { runWhenPageIsPublic } from "#@/publicPageQueue";

export function usePostHogUserListener() {
  const userId = useUserId();
  const { data: userProfile } = useUserProfile(userId);
  const identity = useRef<symbol | null>(null);

  useEffect(() => {
    if (!userId || !userProfile) {
      identity.current = null;
      return;
    }
    const token = Symbol();
    identity.current = token;
    runWhenPageIsPublic(() => {
      if (identity.current !== token) return;
      posthog.identify(userId, {
        username: userProfile.username,
        id: userId,
        joined_at: userProfile.createdAt,
      });
    });
    return () => {
      if (identity.current === token) {
        identity.current = null;
      }
    };
  }, [userId, userProfile]);

  return;
}
