// @vitest-environment jsdom
import { MantineProvider } from "@mantine/core";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ShelfRail } from "../../../../../packages/ui/src/components/explore/shelf/ShelfRail";
import { setupDom } from "../mcp/testUtils";

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

beforeEach(() => setupDom());
afterEach(cleanup);

const renderRail = () => {
  const { container } = render(
    <MantineProvider>
      <ShelfRail>
        <div>cover</div>
      </ShelfRail>
    </MantineProvider>,
  );
  const rail = container.querySelector(
    '[data-slot="shelf-rail"]',
  ) as HTMLElement;
  // jsdom has no layout, so give the rail a scrollable size and let the
  // scroll handler update the edge state.
  Object.defineProperty(rail, "scrollWidth", {
    configurable: true,
    value: 1000,
  });
  Object.defineProperty(rail, "clientWidth", {
    configurable: true,
    value: 500,
  });
  const scrollBy = vi.fn();
  Object.defineProperty(rail, "scrollBy", {
    configurable: true,
    value: scrollBy,
  });
  fireEvent.scroll(rail);

  return { rail, scrollBy };
};

it("scrolls the rail from the controls", () => {
  const { scrollBy } = renderRail();

  fireEvent.click(
    screen.getByRole("button", { name: "explore.sections.scrollNext" }),
  );

  expect(scrollBy).toHaveBeenCalledWith({ left: 400, behavior: "smooth" });
});

it("keeps the centering transform off the pressed button", () => {
  renderRail();

  const button = screen.getByRole("button", {
    name: "explore.sections.scrollNext",
  });
  const wrapper = button.parentElement!;

  // Mantine's pressed state sets `transform: translateY(1px)` on the button,
  // replacing a `-translate-y-1/2` there and dropping it from under the cursor.
  expect(wrapper.className).toContain("top-1/2");
  expect(wrapper.className).toContain("-translate-y-1/2");
  expect(button.className).not.toContain("-translate-y-1/2");
});
