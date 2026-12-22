// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import React from "react";
import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/locales";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CaptureGamePickerPopover } from "../../../../../packages/ui/src/components/captures/upload/CaptureGamePickerPopover";
import { setupDom } from "../mcp/testUtils";

vi.mock(
  "../../../../../packages/ui/src/components/game/hooks/useSearchGames",
  () => ({
    useSearchGames: () => ({
      data: { data: { items: [] } },
      isFetching: false,
    }),
  }),
);

const suggestions = [
  { id: 42, name: "Dishonored 2", coverUrl: null },
  { id: 99, name: "Path of Exile 2", coverUrl: null },
];

function renderPicker(
  props: Partial<React.ComponentProps<typeof CaptureGamePickerPopover>> = {},
) {
  const onSelect = vi.fn();
  const utils = render(
    <I18nProvider language="pt-BR">
      <MantineProvider>
        <CaptureGamePickerPopover
          value={null}
          onSelect={onSelect}
          quickSuggestions={suggestions}
          label="Escolher jogo"
          {...props}
        />
      </MantineProvider>
    </I18nProvider>,
  );
  return { ...utils, onSelect };
}

beforeEach(() => {
  setupDom();
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("CaptureGamePickerPopover keyboard support", () => {
  it("moves with arrows, exposes aria-activedescendant and selects with Enter", async () => {
    const view = renderPicker();
    const trigger = screen.getByRole("button", { name: "Escolher jogo" });
    fireEvent.click(trigger);

    const input = await screen.findByRole("combobox");
    expect(input).toHaveAttribute("aria-expanded", "true");

    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(input).toHaveAttribute(
      "aria-activedescendant",
      "capture-game-option-42",
    );
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(input).toHaveAttribute(
      "aria-activedescendant",
      "capture-game-option-99",
    );
    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(input).toHaveAttribute(
      "aria-activedescendant",
      "capture-game-option-42",
    );

    fireEvent.keyDown(input, { key: "Enter" });
    expect(view.onSelect).toHaveBeenCalledWith({
      id: 42,
      name: "Dishonored 2",
      coverUrl: null,
    });
    await waitFor(() =>
      expect(screen.queryByRole("combobox")).toBeNull(),
    );
    expect(trigger).toHaveFocus();
  });

  it("closes with Escape, returns focus to the trigger and does not select", async () => {
    const view = renderPicker();
    const trigger = screen.getByRole("button", { name: "Escolher jogo" });
    fireEvent.click(trigger);
    const input = await screen.findByRole("combobox");
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Escape" });

    expect(view.onSelect).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("combobox")).toBeNull());
    expect(trigger).toHaveFocus();
  });

  it("exposes the combobox, listbox and option pattern with aria-selected", async () => {
    renderPicker({
      value: { id: 42, name: "Dishonored 2", coverUrl: null },
    });
    const trigger = screen.getByRole("button", { name: "Dishonored 2" });
    fireEvent.click(trigger);
    const input = await screen.findByRole("combobox");
    const listbox = screen.getByRole("listbox");
    expect(input).toHaveAttribute("aria-controls", listbox.id);
    expect(input).toHaveAttribute("aria-expanded", "true");
    const options = screen.getAllByRole("option");
    expect(options.map((option) => option.id)).toEqual([
      "capture-game-option-42",
      "capture-game-option-99",
    ]);
    expect(options[0]).toHaveAttribute("aria-selected", "true");
    expect(options[1]).toHaveAttribute("aria-selected", "false");

    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(input).toHaveAttribute(
      "aria-activedescendant",
      "capture-game-option-42",
    );
  });

  it("closes on Escape when focus has left the search input", async () => {
    const view = renderPicker();
    const trigger = screen.getByRole("button", { name: "Escolher jogo" });
    fireEvent.click(trigger);
    const input = await screen.findByRole("combobox");
    await waitFor(() => expect(input).toHaveFocus());
    (document.activeElement as HTMLElement).blur();

    fireEvent.keyDown(document.body, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("combobox")).toBeNull());
    expect(trigger).toHaveFocus();
    expect(view.onSelect).not.toHaveBeenCalled();
  });
});
