// @vitest-environment jsdom
import { HotkeyManager, useHotkey } from "@tanstack/react-hotkeys";
import { cleanup, fireEvent, render } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setupDom } from "@/components/mcp/testUtils";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import { HOTKEYS } from "../../../../../packages/ui/src/util/hotkeys";
import { IonModalWrapper } from "./IonModalWrapper";

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("@ionic/react", () => ({
  IonModal: ({
    isOpen,
    children,
  }: PropsWithChildren<{ isOpen?: boolean }>) =>
    isOpen ? <div data-testid="ion-modal">{children}</div> : null,
  IonHeader: ({ children }: PropsWithChildren) => <div>{children}</div>,
  IonToolbar: ({ children }: PropsWithChildren) => <div>{children}</div>,
  IonTitle: ({ children }: PropsWithChildren) => <div>{children}</div>,
  IonButtons: ({ children }: PropsWithChildren) => <div>{children}</div>,
  IonButton: ({
    children,
    onClick,
  }: PropsWithChildren<{ onClick?: () => void }>) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
  IonContent: ({ children }: PropsWithChildren) => <div>{children}</div>,
}));

function wrapper(children: React.ReactNode) {
  return (
    <UIProvider
      hooks={{
        useRouter: () => ({
          pathname: "/",
          asPath: "/",
          back: vi.fn(),
          push: vi.fn(async () => {}),
          query: new URLSearchParams(),
        }),
      }}
    >
      {children}
    </UIProvider>
  );
}

function GlobalHotkey({ onFire }: { onFire: () => void }) {
  useHotkey(HOTKEYS.reviewFeed.next, onFire);
  return null;
}

function ModalHotkey({ onFire }: { onFire: () => void }) {
  useHotkey(HOTKEYS.library.quickEdit, onFire);
  return null;
}

function press(key: string) {
  fireEvent.keyDown(document.body, { key });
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

describe("IonModalWrapper hotkey scope", () => {
  it("suspends global hotkeys while open and resumes them on close", () => {
    const globalFire = vi.fn();
    const modalFire = vi.fn();
    const tree = (opened: boolean) =>
      wrapper(
        <>
          <GlobalHotkey onFire={globalFire} />
          <IonModalWrapper opened={opened} onClose={() => {}}>
            <ModalHotkey onFire={modalFire} />
          </IonModalWrapper>
        </>,
      );

    const { rerender } = render(tree(true));

    press("J");
    expect(globalFire).not.toHaveBeenCalled();

    press("E");
    expect(modalFire).toHaveBeenCalledTimes(1);

    rerender(tree(false));

    press("J");
    expect(globalFire).toHaveBeenCalledTimes(1);
  });
});
