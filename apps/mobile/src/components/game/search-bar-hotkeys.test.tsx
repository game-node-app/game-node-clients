// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/locales";
import { HotkeyManager } from "@tanstack/react-hotkeys";
import { setupDom } from "@/components/mcp/testUtils";
import { DEFAULT_MANTINE_THEME } from "../../../../../packages/ui/src/util/theme";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import { GameSearchBar } from "../../../../../packages/ui/src/components/game/search/search-bar/GameSearchBar";

function createWrapper() {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <I18nProvider language="pt-BR">
        <MantineProvider theme={DEFAULT_MANTINE_THEME} forceColorScheme="dark">
          <UIProvider
            hooks={{
              useRouter: () => ({
                pathname: "/",
                asPath: "/",
                query: new URLSearchParams(),
                back: vi.fn(),
                push: vi.fn(async () => {}),
              }),
            }}
          >
            {children}
          </UIProvider>
        </MantineProvider>
      </I18nProvider>
    );
  };
}

beforeEach(() => {
  setupDom();
});

afterEach(() => {
  cleanup();
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
  vi.restoreAllMocks();
  HotkeyManager.resetInstance();
});

it("focuses the game search input with / from the page", () => {
  render(<GameSearchBar onChange={vi.fn()} />, { wrapper: createWrapper() });
  const input = screen.getByRole("searchbox");
  expect(input).not.toHaveFocus();

  fireEvent.keyDown(document.body, { key: "/", code: "Slash" });

  expect(input).toHaveFocus();
});

it("leaves / alone while another text field is focused", () => {
  render(<GameSearchBar onChange={vi.fn()} />, { wrapper: createWrapper() });
  const input = screen.getByRole("searchbox");
  const otherInput = document.createElement("input");
  otherInput.type = "text";
  document.body.append(otherInput);

  try {
    otherInput.focus();
    fireEvent.keyDown(otherInput, { key: "/", code: "Slash" });

    expect(otherInput).toHaveFocus();
    expect(input).not.toHaveFocus();
  } finally {
    otherInput.remove();
  }
});
