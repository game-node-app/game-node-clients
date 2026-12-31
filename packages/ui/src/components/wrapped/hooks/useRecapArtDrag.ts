import {
  clampRecapArt,
  DEFAULT_RECAP_ART_FRAME,
  type RecapArtFrame,
} from "#@/components/wrapped/card/recapArtFrame";
import { useRef, type PointerEvent } from "react";

/**
 * Pointer handlers that move the picture by dragging the preview: it follows
 * the pointer, so dragging right shows more of its left side.
 */
export function useRecapArtDrag(
  frame: RecapArtFrame | null,
  onChange: (next: RecapArtFrame) => void,
) {
  const origin = useRef<{
    pointerX: number;
    pointerY: number;
    width: number;
    height: number;
    frame: RecapArtFrame;
  } | null>(null);

  const stop = () => {
    origin.current = null;
  };

  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.button !== 0) return;
      const { width, height } = event.currentTarget.getBoundingClientRect();
      origin.current = {
        pointerX: event.clientX,
        pointerY: event.clientY,
        width: width || 1,
        height: height || 1,
        frame: frame ?? DEFAULT_RECAP_ART_FRAME,
      };
      event.currentTarget.setPointerCapture?.(event.pointerId);
      // Stops the browser from dragging the image itself.
      event.preventDefault();
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const start = origin.current;
      if (!start) return;
      const dx = (event.clientX - start.pointerX) / start.width;
      const dy = (event.clientY - start.pointerY) / start.height;
      onChange({
        ...start.frame,
        x: clampRecapArt(start.frame.x - dx),
        y: clampRecapArt(start.frame.y - dy),
      });
    },
    onPointerUp: stop,
    onPointerCancel: stop,
  };
}
