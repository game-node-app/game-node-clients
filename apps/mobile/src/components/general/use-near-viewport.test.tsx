// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useNearViewport } from "../../../../../packages/ui/src/components/general/hooks/useNearViewport";

class FakeIntersectionObserver {
  static instances: FakeIntersectionObserver[] = [];

  readonly observed: Element[] = [];
  disconnected = false;

  constructor(
    private callback: (
      entries: { isIntersecting: boolean }[],
      observer: unknown,
    ) => void,
    readonly options?: { rootMargin?: string },
  ) {
    FakeIntersectionObserver.instances.push(this);
  }

  observe(target: Element) {
    this.observed.push(target);
  }

  unobserve() {}

  disconnect() {
    this.disconnected = true;
  }

  takeRecords(): unknown[] {
    return [];
  }

  trigger(isIntersecting: boolean) {
    this.callback([{ isIntersecting }], this);
  }
}

function Probe({ enabled = true }: { enabled?: boolean }) {
  const { ref, isNearViewport } = useNearViewport<HTMLDivElement>({
    enabled,
    rootMargin: "400px",
  });

  return <div ref={ref} data-near={String(isNearViewport)} />;
}

function probeElement() {
  return document.querySelector<HTMLElement>("[data-near]")!;
}

afterEach(() => {
  cleanup();
  FakeIntersectionObserver.instances = [];
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("useNearViewport", () => {
  it("reports near immediately when the environment has no IntersectionObserver", () => {
    vi.stubGlobal("IntersectionObserver", undefined);

    render(<Probe />);

    expect(probeElement().dataset.near).toBe("true");
  });

  it("reports near immediately when disabled, without observing", () => {
    vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);

    render(<Probe enabled={false} />);

    expect(probeElement().dataset.near).toBe("true");
    expect(FakeIntersectionObserver.instances).toHaveLength(0);
  });

  it("waits for the element to approach and latches on the first intersection", () => {
    vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
    render(<Probe />);

    const [observer] = FakeIntersectionObserver.instances;
    expect(probeElement().dataset.near).toBe("false");
    expect(observer.observed).toEqual([probeElement()]);
    expect(observer.options?.rootMargin).toBe("400px");

    // An entry that is still away does not trigger anything.
    act(() => observer.trigger(false));
    expect(probeElement().dataset.near).toBe("false");

    act(() => observer.trigger(true));
    expect(probeElement().dataset.near).toBe("true");
    expect(observer.disconnected).toBe(true);
  });
});
