// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import {
  IconAdjustmentsHorizontal,
  IconDeviceGamepad2,
} from "@tabler/icons-react";
import { setupDom } from "@/components/mcp/testUtils";
import { DEFAULT_MANTINE_THEME } from "../../../../../../packages/ui/src/util/theme";
import { LibraryCheckbox } from "../../../../../../packages/ui/src/components/library/primitives/LibraryCheckbox";
import { LibraryCountBadge } from "../../../../../../packages/ui/src/components/library/primitives/LibraryCountBadge";
import { LibraryFilterChip } from "../../../../../../packages/ui/src/components/library/primitives/LibraryFilterChip";
import { LibraryRailItem } from "../../../../../../packages/ui/src/components/library/primitives/LibraryRailItem";
import { LibraryStars } from "../../../../../../packages/ui/src/components/library/primitives/LibraryStars";
import { LibraryStatusDot } from "../../../../../../packages/ui/src/components/library/primitives/LibraryStatusDot";
import { LibraryStatusPill } from "../../../../../../packages/ui/src/components/library/primitives/LibraryStatusPill";
import { LibraryToolbarButton } from "../../../../../../packages/ui/src/components/library/primitives/LibraryToolbarButton";

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: "en", resolvedLanguage: "en" },
  }),
}));

function renderPrimitive(ui: React.ReactNode) {
  return render(
    <MantineProvider theme={DEFAULT_MANTINE_THEME} forceColorScheme="dark">
      {ui}
    </MantineProvider>,
  );
}

beforeEach(() => {
  setupDom();
});

afterEach(() => {
  cleanup();
});

describe("LibraryStatusPill", () => {
  it("renders the translated status label, dot and status data", () => {
    const { container } = renderPrimitive(
      <LibraryStatusPill status="playing" />,
    );

    expect(screen.getByText("library.status.playing")).toBeInTheDocument();
    const pill = container.querySelector('[data-slot="library-status-pill"]');
    expect(pill).toHaveAttribute("data-status", "playing");
    expect(pill?.querySelector("span[aria-hidden]")).toBeTruthy();
    expect(pill?.className).toContain("text-brand");
  });

  it("accepts an explicit label, hides the dot and paints on canvas", () => {
    const { container } = renderPrimitive(
      <LibraryStatusPill
        status="finished"
        label="Feito"
        showDot={false}
        variant="onCanvas"
      />,
    );

    expect(screen.getByText("Feito")).toBeInTheDocument();
    const pill = container.querySelector('[data-slot="library-status-pill"]');
    expect(pill?.querySelector("span[aria-hidden]")).toBeNull();
    expect(pill?.className).toContain("bg-nav-canvas");
    expect(pill?.className).toContain("text-status-success-text");
  });
});

describe("LibraryStatusDot", () => {
  it("uses the status colour and the requested size", () => {
    const { container } = renderPrimitive(
      <LibraryStatusDot status="dropped" size={6} />,
    );

    const dot = container.querySelector('[data-slot="library-status-dot"]');
    expect(dot).toHaveAttribute("data-status", "dropped");
    expect(dot?.className).toContain("bg-status-danger-text");
    expect(dot).toHaveStyle({ width: "6px", height: "6px" });
  });
});

describe("LibraryFilterChip", () => {
  it("renders label and value and calls onRemove from the remove button", () => {
    const onRemove = vi.fn();
    renderPrimitive(
      <LibraryFilterChip
        label="Plataforma"
        value="PC, PS5"
        onRemove={onRemove}
      />,
    );

    expect(screen.getByText("Plataforma:")).toBeInTheDocument();
    expect(screen.getByText("PC, PS5")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "library.chips.remove" }),
    );
    expect(onRemove).toHaveBeenCalledOnce();
  });

  it("omits the colon when the label already has one and can be value-only", () => {
    const { rerender } = renderPrimitive(
      <LibraryFilterChip label="Nota:" value="4 ou mais" />,
    );
    expect(screen.getByText("Nota:")).toBeInTheDocument();
    expect(screen.queryByText("Nota::")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();

    rerender(
      <MantineProvider theme={DEFAULT_MANTINE_THEME} forceColorScheme="dark">
        <LibraryFilterChip value="PC, PS5" />
      </MantineProvider>,
    );
    expect(screen.getByText("PC, PS5")).toBeInTheDocument();
  });
});

describe("LibraryRailItem", () => {
  it("renders the label, icon and count and exposes the active page state", () => {
    const onClick = vi.fn();
    renderPrimitive(
      <LibraryRailItem
        label="Jogando"
        icon={IconDeviceGamepad2}
        count={37}
        countLabel="37 jogos"
        active
        onClick={onClick}
      />,
    );

    const button = screen.getByRole("button", { name: /Jogando/ });
    expect(button).toHaveAttribute("aria-current", "page");
    expect(button).toHaveAttribute("data-active", "true");
    expect(screen.getByText("37")).toHaveAttribute("aria-label", "37 jogos");
    expect(button.className).toContain("bg-nav-raised");

    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("renders an inactive item without aria-current", () => {
    renderPrimitive(<LibraryRailItem label="Favoritos" count={18} />);

    const button = screen.getByRole("button", { name: /Favoritos/ });
    expect(button).not.toHaveAttribute("aria-current");
    expect(button).not.toHaveAttribute("data-active");
  });
});

describe("LibraryToolbarButton", () => {
  it("renders the label, icon, count badge and chevron in the active state", () => {
    const { container } = renderPrimitive(
      <LibraryToolbarButton
        label="Filtros"
        icon={IconAdjustmentsHorizontal}
        count={3}
        chevron
        active
      />,
    );

    const button = screen.getByRole("button", { name: /Filtros/ });
    expect(button).toHaveAttribute("data-active", "true");
    expect(button.className).toContain("bg-nav-raised");
    expect(container.querySelector('[data-variant="brand"]')).toHaveTextContent(
      "3",
    );
    expect(container.querySelectorAll("svg").length).toBe(2);
  });

  it("supports the brand accent of selection mode and icon-only buttons", () => {
    renderPrimitive(
      <LibraryToolbarButton
        icon={IconAdjustmentsHorizontal}
        label="Exibição"
        iconOnly
        accent
      />,
    );

    const button = screen.getByRole("button", { name: "Exibição" });
    expect(button).toHaveAttribute("data-accent", "true");
    expect(button.className).toContain("border-brand");
    expect(button.className).toContain("size-9");
  });
});

describe("LibraryCountBadge", () => {
  it("renders the count in each variant", () => {
    const { rerender } = renderPrimitive(<LibraryCountBadge count={37} />);
    expect(screen.getByText("37").className).toContain("text-dimmed-1");

    rerender(
      <MantineProvider theme={DEFAULT_MANTINE_THEME} forceColorScheme="dark">
        <LibraryCountBadge count={3} variant="brand" />
      </MantineProvider>,
    );
    expect(screen.getByText("3").className).toContain("bg-brand");

    rerender(
      <MantineProvider theme={DEFAULT_MANTINE_THEME} forceColorScheme="dark">
        <LibraryCountBadge count={2} variant="subtle" />
      </MantineProvider>,
    );
    expect(screen.getByText("2").className).toContain("bg-brand/[0.12]");
  });

  it("caps the displayed number when max is given", () => {
    renderPrimitive(<LibraryCountBadge count={120} max={99} variant="brand" />);
    expect(screen.getByText("99+")).toBeInTheDocument();
  });
});

describe("LibraryCheckbox", () => {
  it("renders a checked box and reports changes", () => {
    const onChange = vi.fn();
    renderPrimitive(
      <LibraryCheckbox checked label="Selecionar Hades" onChange={onChange} />,
    );

    const input = screen.getByRole("checkbox", {
      name: "Selecionar Hades",
    }) as HTMLInputElement;
    expect(input.checked).toBe(true);

    fireEvent.click(input);
    expect(onChange).toHaveBeenCalledWith(false);
  });

  it("paints the unchecked box with the canvas background and the strong line border", () => {
    renderPrimitive(<LibraryCheckbox label="Vazio" />);

    const input = screen.getByRole("checkbox", { name: "Vazio" });
    expect(input.className).toContain("bg-nav-canvas");
    expect(input.className).toContain("border-line-strong");
  });

  it("renders the mixed state", () => {
    const { container } = renderPrimitive(
      <LibraryCheckbox indeterminate label="Misto" />,
    );

    const input = screen.getByRole("checkbox", {
      name: "Misto",
    }) as HTMLInputElement;
    expect(input.indeterminate).toBe(true);
    expect(
      container.querySelector('[data-slot="library-checkbox"]'),
    ).toHaveAttribute("data-state", "mixed");
  });
});

describe("LibraryStars", () => {
  it("renders five stars with four filled and one half for 4.5", () => {
    const { container } = renderPrimitive(<LibraryStars rating={4.5} />);

    const stars = container.querySelector(
      '[data-slot="library-stars"]',
    ) as HTMLElement;
    expect(stars).toHaveAttribute("data-rating", "4.5");
    expect(stars.querySelectorAll("svg").length).toBe(5);
    expect(stars.querySelectorAll("svg[data-filled]").length).toBe(4);
    expect(stars.querySelectorAll("svg[data-half]").length).toBe(1);
    expect(
      screen.getByRole("img", { name: "library.cover.rating" }),
    ).toBeInTheDocument();
  });

  it("renders no filled star and the unrated label without a rating", () => {
    const { container } = renderPrimitive(<LibraryStars rating={null} />);

    expect(container.querySelectorAll("svg[data-filled]").length).toBe(0);
    expect(
      screen.getByRole("img", { name: "library.cover.noRating" }),
    ).toBeInTheDocument();
  });
});
