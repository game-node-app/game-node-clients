// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { MantineProvider } from "@mantine/core";
import { cleanup, render, screen } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BackToTopButton } from "../../../../../packages/ui/src/components/general/BackToTopButton";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import { setProjectContext } from "../../../../../packages/ui/src/util/projectContext";

const scroll = { x: 0, y: 0 };
const scrollTo = vi.fn();
const viewActive = { current: true };

function Wrapper({ children }: PropsWithChildren) {
  return (
    <MantineProvider>
      <UIProvider
        hooks={{
          useRouter: () => ({
            pathname: "/home",
            back: vi.fn(),
            push: async () => {},
            query: new URLSearchParams(),
          }),
          useScrollPosition: () => [scroll, scrollTo],
          useIsViewActive: () => viewActive.current,
        }}
      >
        {children}
      </UIProvider>
    </MantineProvider>
  );
}

function renderButton() {
  return render(<BackToTopButton />, { wrapper: Wrapper });
}

beforeEach(() => {
  scroll.y = 0;
  viewActive.current = true;
  scrollTo.mockReset();
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  });
  setProjectContext({
    client: "mobile",
    s3BucketUrl: "",
    serverUrl: "",
    searchUrl: "",
  });
});

afterEach(cleanup);

describe("BackToTopButton", () => {
  it("stays hidden until the page is scrolled", () => {
    const { container } = renderButton();

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(
      container.querySelector("[data-slot='back-to-top-button']"),
    ).toBeInTheDocument();
  });

  it("renders inside the page on mobile, so Ionic hides it with the cached page", () => {
    scroll.y = 400;

    const { container } = renderButton();
    const button = screen.getByRole("button");

    // The mobile variant must not escape to `document.body` through Affix's
    // portal: a portaled button outlives the page that rendered it and shows up
    // over every other screen.
    expect(container.contains(button)).toBe(true);
    expect(button.parentElement).toBe(
      container.querySelector("[data-slot='back-to-top-button']"),
    );
  });

  it("stays hidden while the page is cached but no longer on screen", () => {
    scroll.y = 400;
    viewActive.current = false;

    renderButton();

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("scrolls back to the top when pressed", () => {
    scroll.y = 400;

    renderButton();
    screen.getByRole("button").click();

    expect(scrollTo).toHaveBeenCalledWith({ y: 0, duration: 500 });
  });

  it("keeps the floating Affix on the web", () => {
    setProjectContext({
      client: "web",
      s3BucketUrl: "",
      serverUrl: "",
      searchUrl: "",
    });
    scroll.y = 400;

    const { container } = renderButton();

    expect(screen.getByRole("button")).toBeInTheDocument();
    expect(
      container.querySelector("[data-slot='back-to-top-button']"),
    ).toBeNull();
  });
});
