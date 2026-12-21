import { useRef, useState, type PointerEvent, type MouseEvent } from "react";

/** Movement before a press counts as a drag, and picks its axis. */
const AXIS_LOCK_PX = 8;
/** A slow drag changes slide past this share of the width. */
const DISTANCE_SHARE = 0.25;
/** A quick flick changes slide regardless of the distance (px per ms). */
const FLICK_VELOCITY = 0.4;
/** How much the finger moves the track past the first or last slide. */
const EDGE_RESISTANCE = 0.3;

export function resolveSwipeIndex(
  index: number,
  count: number,
  delta: number,
  width: number,
  elapsedMs: number,
): number {
  const distance = Math.abs(delta);
  const far = width > 0 && distance > width * DISTANCE_SHARE;
  const flick =
    distance > AXIS_LOCK_PX &&
    distance / Math.max(elapsedMs, 1) > FLICK_VELOCITY;
  if (!far && !flick) return index;

  return Math.min(count - 1, Math.max(0, index + (delta < 0 ? 1 : -1)));
}

interface Press {
  id: number;
  x: number;
  y: number;
  at: number;
  horizontal: boolean;
}

/**
 * Hold-and-drag carousel: the track follows the pointer and settles on a slide
 * on release. Vertical movement is left to the page scroll (`touch-pan-y`).
 */
export function useSwipeCarousel(
  index: number,
  count: number,
  onChange: (index: number) => void,
) {
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const press = useRef<Press | null>(null);
  /** The click that ends a drag must not open or like the photo. */
  const swallowClick = useRef(false);

  const reset = () => {
    press.current = null;
    setDragging(false);
    setOffset(0);
  };

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    swallowClick.current = false;
    if (count < 2 || !event.isPrimary || event.button !== 0) return;
    press.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      at: event.timeStamp,
      horizontal: false,
    };
  };

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    const start = press.current;
    if (!start || start.id !== event.pointerId) return;

    const x = event.clientX - start.x;
    const y = event.clientY - start.y;

    if (!start.horizontal) {
      if (Math.max(Math.abs(x), Math.abs(y)) < AXIS_LOCK_PX) return;
      if (Math.abs(y) > Math.abs(x)) {
        press.current = null;
        return;
      }
      start.horizontal = true;
      swallowClick.current = true;
      event.currentTarget.setPointerCapture?.(event.pointerId);
      setDragging(true);
    }

    const pastEdge = (index === 0 && x > 0) || (index === count - 1 && x < 0);
    setOffset(pastEdge ? x * EDGE_RESISTANCE : x);
  };

  const onPointerUp = (event: PointerEvent<HTMLElement>) => {
    const start = press.current;
    if (!start || start.id !== event.pointerId) return;

    if (start.horizontal) {
      onChange(
        resolveSwipeIndex(
          index,
          count,
          event.clientX - start.x,
          event.currentTarget.clientWidth,
          event.timeStamp - start.at,
        ),
      );
    }
    reset();
  };

  const onClickCapture = (event: MouseEvent<HTMLElement>) => {
    if (!swallowClick.current) return;
    swallowClick.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  return {
    dragging,
    trackStyle: {
      transform: `translate3d(calc(${-index * 100}% + ${offset}px), 0, 0)`,
    },
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: reset,
      onClickCapture,
    },
  };
}
