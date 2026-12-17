import { createContext, useContext } from "react";
import type { CaptureResponseDto } from "@repo/wrapper/server";

export interface LocalCaptureUpload {
  localId: string;
  file: File;
  previewUrl: string;
  status: "pending" | "uploading" | "accepted" | "failed";
  captureId: string | null;
  errorMessage?: string;
}

export interface EditorCaptureState {
  status: "ready" | "processing" | "deleted" | "failed";
  capture?: CaptureResponseDto;
  previewUrl?: string;
}

export interface ReviewEditorCapturesContextValue {
  layout: "web" | "mobile";
  uploads: Record<string, LocalCaptureUpload>;
  selectedLocalId: string | null;
  selectBlock: (localId: string) => void;
  getCaptureState: (captureId: string) => EditorCaptureState;
  openReplacePicker: (localId: string, captureIds: string[]) => void;
  moveBlock: (localId: string, direction: -1 | 1) => void;
  canMoveBlock: (localId: string, direction: -1 | 1) => boolean;
  removeBlock: (localId: string) => void;
  removeCapture: (localId: string, captureId: string) => void;
  beginCaptureDrag: (localId: string) => void;
  endCaptureDrag: () => void;
  canDropCaptureOn: (targetLocalId: string) => boolean;
  mergeCaptureInto: (targetLocalId: string) => boolean;
  retryUpload: (localId: string) => void;
  removeUpload: (localId: string) => void;
  /** Read-only inline view (collection quick-review panel): no capture actions. */
  readOnly?: boolean;
}

const noop = () => {};

const defaultContextValue: ReviewEditorCapturesContextValue = {
  layout: "web",
  uploads: {},
  selectedLocalId: null,
  selectBlock: noop,
  getCaptureState: () => ({ status: "deleted" }),
  openReplacePicker: noop,
  moveBlock: noop,
  canMoveBlock: () => false,
  removeBlock: noop,
  removeCapture: noop,
  beginCaptureDrag: noop,
  endCaptureDrag: noop,
  canDropCaptureOn: () => false,
  mergeCaptureInto: () => false,
  retryUpload: noop,
  removeUpload: noop,
  readOnly: true,
};

export const ReviewEditorCapturesContext =
  createContext<ReviewEditorCapturesContextValue>(defaultContextValue);

export function useReviewEditorCaptures(): ReviewEditorCapturesContextValue {
  return useContext(ReviewEditorCapturesContext);
}
