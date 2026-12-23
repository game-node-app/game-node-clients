import { createContext, useContext } from "react";
import type { CaptureResponseDto } from "@repo/wrapper/server";

export type FeedComposerMode = "closed" | "post" | "capture";

export interface FeedComposerPrefill {
  capture?: CaptureResponseDto;
  game?: { id: number; name: string; coverUrl?: string | null };
}

export interface FeedComposerContextValue {
  mode: FeedComposerMode;
  /** Opens the post draft; signed-out visitors go to login instead. */
  openPost: (prefill?: FeedComposerPrefill) => void;
  /** Opens the capture draft; signed-out visitors go to login instead. */
  openCapture: () => void;
  /** Opens the Node Dash panel in the feed; signed-out visitors go to login instead. */
  openNodeDash: () => void;
  /** Closes, asking first when a draft would be lost. */
  requestClose: () => void;
  /** Grows by one after each confirmed publish, so the feed can scroll up. */
  publishCount: number;
}

export const FeedComposerContext = createContext<FeedComposerContextValue>({
  mode: "closed",
  openPost: () => {},
  openCapture: () => {},
  openNodeDash: () => {},
  requestClose: () => {},
  publishCount: 0,
});

export const useFeedComposer = () => useContext(FeedComposerContext);
