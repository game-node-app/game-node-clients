import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_NODE_DASH_BACKGROUND,
  EMPTY_NODE_DASH_DRAFT,
  type NodeDashBackground,
  type NodeDashDraft,
} from "./nodeDashModel";

/** Kept by the composer provider, so closing the panel does not lose the draft. */
export function useNodeDashState() {
  const [opened, setOpened] = useState(false);
  const [draft, setDraft] = useState<NodeDashDraft>(EMPTY_NODE_DASH_DRAFT);
  const [background, setBackgroundState] = useState<NodeDashBackground>(
    DEFAULT_NODE_DASH_BACKGROUND,
  );
  const videoUrl = useRef<string | null>(null);

  const setBackground = useCallback((next: NodeDashBackground) => {
    const url = next.kind === "video" ? next.url : null;
    if (videoUrl.current && videoUrl.current !== url) {
      URL.revokeObjectURL(videoUrl.current);
    }
    videoUrl.current = url;
    setBackgroundState(next);
  }, []);

  useEffect(
    () => () => {
      if (videoUrl.current) URL.revokeObjectURL(videoUrl.current);
    },
    [],
  );

  const reset = useCallback(() => {
    setOpened(false);
    setDraft(EMPTY_NODE_DASH_DRAFT);
    setBackground(DEFAULT_NODE_DASH_BACKGROUND);
  }, [setBackground]);

  return {
    opened,
    open: () => setOpened(true),
    close: () => setOpened(false),
    reset,
    draft,
    patch: (next: Partial<NodeDashDraft>) =>
      setDraft((current) => ({ ...current, ...next })),
    background,
    setBackground,
  };
}

export type NodeDashState = ReturnType<typeof useNodeDashState>;
