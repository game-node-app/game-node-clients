// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { getRecapArtFrameStyle } from "../../../../../packages/ui/src/components/wrapped/card/recapArtFrame";
import { useRecapArtDrag } from "../../../../../packages/ui/src/components/wrapped/hooks/useRecapArtDrag";

/** jsdom has no PointerEvent: a mouse event carries the coordinates. */
function pointer(node: Element, type: string, x: number, y: number) {
  fireEvent(
    node,
    new MouseEvent(type, { bubbles: true, clientX: x, clientY: y }),
  );
}

function Pad({ onChange }: { onChange: (next: unknown) => void }) {
  return <div data-testid={"pad"} {...useRecapArtDrag(null, onChange)} />;
}

describe("recap art framing", () => {
  it("leaves the picture alone until the user frames it", () => {
    expect(getRecapArtFrameStyle(null)).toBeUndefined();
  });

  it("zooms around the focus point and clips what leaves the box", () => {
    expect(getRecapArtFrameStyle({ x: 1, y: 0, zoom: 2 })).toEqual({
      objectPosition: "100% 0%",
      transform: "scale(2)",
      transformOrigin: "100% 0%",
      clipPath: "inset(0% 0% 50% 50%)",
    });
  });

  it("drags the picture with the pointer, without leaving its area", () => {
    const onChange = vi.fn();
    render(<Pad onChange={onChange} />);
    const pad = screen.getByTestId("pad");
    pad.getBoundingClientRect = () => ({ width: 200, height: 400 }) as DOMRect;

    pointer(pad, "pointerdown", 100, 100);
    pointer(pad, "pointermove", 150, -400);

    expect(onChange).toHaveBeenLastCalledWith({ x: 0.25, y: 1, zoom: 1 });

    pointer(pad, "pointerup", 0, 0);
    onChange.mockClear();
    pointer(pad, "pointermove", 0, 0);
    expect(onChange).not.toHaveBeenCalled();
  });
});
