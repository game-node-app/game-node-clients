// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DOUBLE_TAP_MS,
  useDoubleTapLike,
} from "../../../../../packages/ui/src/components/feed/hooks/useDoubleTapLike";

function Photo(props: { onOpen: () => void; onLike: () => void }) {
  const { handleTap } = useDoubleTapLike(true);
  return (
    <button onClick={(event) =>
        handleTap(event, "a", props.onOpen, props.onLike)
      }>
      foto
    </button>
  );
}

describe("useDoubleTapLike", () => {
  afterEach(() => vi.useRealTimers());

  it("opens on one tap and only likes on two", () => {
    vi.useFakeTimers();
    const onOpen = vi.fn();
    const onLike = vi.fn();
    render(<Photo onOpen={onOpen} onLike={onLike} />);
    const photo = screen.getByRole("button");

    fireEvent.click(photo, { detail: 1 });
    fireEvent.click(photo, { detail: 2 });
    vi.advanceTimersByTime(DOUBLE_TAP_MS);
    expect(onLike).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();

    fireEvent.click(photo, { detail: 1 });
    vi.advanceTimersByTime(DOUBLE_TAP_MS);
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onLike).toHaveBeenCalledTimes(1);

    // A third quick tap keeps liking instead of opening.
    fireEvent.click(photo, { detail: 1 });
    fireEvent.click(photo, { detail: 2 });
    fireEvent.click(photo, { detail: 3 });
    vi.advanceTimersByTime(DOUBLE_TAP_MS);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
});
