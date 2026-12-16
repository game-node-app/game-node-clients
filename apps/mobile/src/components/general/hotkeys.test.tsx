// @vitest-environment jsdom
import { MantineProvider } from "@mantine/core";
import { HotkeyManager, useHotkey } from "@tanstack/react-hotkeys";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setupDom } from "@/components/mcp/testUtils";
import { MantineModalWrapper } from "../../../../../packages/ui/src/components/general/MantineModalWrapper";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import {
  HOTKEYS,
  isTypingTarget,
} from "../../../../../packages/ui/src/util/hotkeys";

function hotkeysTree(children: React.ReactNode) {
  return (
    <MantineProvider theme={{ respectReducedMotion: true }}>
      <UIProvider
        hooks={{
          useRouter: () => ({
            pathname: "/",
            back: vi.fn(),
            push: vi.fn(async () => {}),
            query: new URLSearchParams(),
          }),
        }}
      >
        {children}
      </UIProvider>
    </MantineProvider>
  );
}

function renderHotkeys(children: React.ReactNode) {
  const result = render(hotkeysTree(children));
  return {
    ...result,
    rerender: (next: React.ReactNode) => result.rerender(hotkeysTree(next)),
  };
}

function press(key: string) {
  const target =
    document.activeElement instanceof HTMLElement &&
    document.activeElement !== document.body
      ? document.activeElement
      : document.body;
  fireEvent.keyDown(target, { key });
}

function GlobalHotkey({ onFire }: { onFire: () => void }) {
  useHotkey(HOTKEYS.reviewFeed.next, onFire);
  return null;
}

function ScopedHotkey({
  hotkey,
  onFire,
}: {
  hotkey: string;
  onFire: () => void;
}) {
  useHotkey(hotkey as Parameters<typeof useHotkey>[0], onFire);
  return null;
}

beforeEach(() => {
  setupDom();
});

afterEach(() => {
  cleanup();
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
  HotkeyManager.resetInstance();
});

describe("global hotkeys", () => {
  it("fires a hotkey registered with useHotkey", () => {
    const onFire = vi.fn();
    renderHotkeys(<GlobalHotkey onFire={onFire} />);

    press("J");

    expect(onFire).toHaveBeenCalledTimes(1);
  });

  it("ignores a keydown another listener already prevented", () => {
    const onFire = vi.fn();
    renderHotkeys(<GlobalHotkey onFire={onFire} />);
    const prevent = (event: KeyboardEvent) => event.preventDefault();
    window.addEventListener("keydown", prevent, { capture: true });

    try {
      press("J");
      expect(onFire).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener("keydown", prevent, { capture: true });
    }

    press("J");
    expect(onFire).toHaveBeenCalledTimes(1);
  });
});

describe("modal exclusive scopes", () => {
  it("suspends global hotkeys while the modal is open and resumes them when closed", () => {
    const globalFire = vi.fn();
    const modalFire = vi.fn();
    const tree = (opened: boolean) => (
      <MantineModalWrapper
        opened={opened}
        onClose={() => {}}
        transitionProps={{ duration: 0 }}
      >
        <ScopedHotkey hotkey={HOTKEYS.library.quickEdit} onFire={modalFire} />
      </MantineModalWrapper>
    );

    const { rerender } = renderHotkeys(
      <>
        <GlobalHotkey onFire={globalFire} />
        {tree(false)}
      </>,
    );
    rerender(
      <>
        <GlobalHotkey onFire={globalFire} />
        {tree(true)}
      </>,
    );

    press("J");
    expect(globalFire).not.toHaveBeenCalled();

    press("E");
    expect(modalFire).toHaveBeenCalledTimes(1);

    rerender(
      <>
        <GlobalHotkey onFire={globalFire} />
        {tree(false)}
      </>,
    );

    press("J");
    expect(globalFire).toHaveBeenCalledTimes(1);
  });

  it("suspends an outer modal scope while a nested modal is open", () => {
    const outerFire = vi.fn();
    const innerFire = vi.fn();
    const tree = (innerOpened: boolean) => (
      <MantineModalWrapper
        opened
        onClose={() => {}}
        transitionProps={{ duration: 0 }}
      >
        <ScopedHotkey hotkey={HOTKEYS.reviewFeed.next} onFire={outerFire} />
        <MantineModalWrapper
          opened={innerOpened}
          onClose={() => {}}
          transitionProps={{ duration: 0 }}
        >
          <ScopedHotkey
            hotkey={HOTKEYS.reviewFeed.previous}
            onFire={innerFire}
          />
        </MantineModalWrapper>
      </MantineModalWrapper>
    );

    const { rerender } = renderHotkeys(tree(true));

    press("J");
    expect(outerFire).not.toHaveBeenCalled();
    press("K");
    expect(innerFire).toHaveBeenCalledTimes(1);

    rerender(tree(false));

    press("J");
    expect(outerFire).toHaveBeenCalledTimes(1);
  });

  it("lets a menu take Escape before the modal scope does", () => {
    const modalEscape = vi.fn();
    renderHotkeys(
      <MantineModalWrapper
        opened
        onClose={() => {}}
        closeOnEscape={false}
        transitionProps={{ duration: 0 }}
      >
        <ScopedHotkey hotkey={HOTKEYS.close} onFire={modalEscape} />
        <div role="menu" data-testid="menu">
          <button type="button" data-testid="menu-item">
            Item
          </button>
        </div>
      </MantineModalWrapper>,
    );

    (
      document.querySelector('[data-testid="menu-item"]') as HTMLElement
    ).focus();
    press("Escape");
    expect(modalEscape).not.toHaveBeenCalled();

    const menu = document.querySelector('[data-testid="menu"]')!;
    menu.remove();
    press("Escape");
    expect(modalEscape).toHaveBeenCalledTimes(1);
  });
});

describe("isTypingTarget", () => {
  it("detects editable controls and their descendants", () => {
    const input = document.createElement("input");
    const readOnlyInput = document.createElement("input");
    readOnlyInput.readOnly = true;
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    const textarea = document.createElement("textarea");
    const readOnlyTextarea = document.createElement("textarea");
    readOnlyTextarea.readOnly = true;
    const select = document.createElement("select");
    const editable = document.createElement("div");
    editable.setAttribute("contenteditable", "true");
    const child = document.createElement("span");
    editable.append(child);
    const textbox = document.createElement("div");
    textbox.setAttribute("role", "textbox");
    const searchbox = document.createElement("div");
    searchbox.setAttribute("role", "searchbox");

    expect(isTypingTarget(input)).toBe(true);
    expect(isTypingTarget(readOnlyInput)).toBe(false);
    expect(isTypingTarget(checkbox)).toBe(false);
    expect(isTypingTarget(textarea)).toBe(true);
    expect(isTypingTarget(readOnlyTextarea)).toBe(false);
    expect(isTypingTarget(select)).toBe(true);
    expect(isTypingTarget(editable)).toBe(true);
    expect(isTypingTarget(child)).toBe(true);
    expect(isTypingTarget(textbox)).toBe(true);
    expect(isTypingTarget(searchbox)).toBe(true);
    expect(isTypingTarget(document.body)).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
  });
});
