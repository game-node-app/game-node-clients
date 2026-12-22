// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { I18nProvider } from "@repo/locales";
import { describe, expect, it, vi } from "vitest";
import { IonModalWrapper, toSheetBreakpoints } from "./IonModalWrapper";

const modalProps = vi.hoisted(() => ({
  current: {} as { backdropDismiss?: boolean },
}));

vi.mock("@ionic/react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@ionic/react")>()),
  IonModal: (props: { backdropDismiss?: boolean }) => {
    modalProps.current = props;
    return null;
  },
}));

describe("IonModalWrapper dismissal", () => {
  // Ionic handles both the backdrop tap and the hardware back button with this
  // one property.
  it.each([
    [undefined, true],
    [false, true],
    [true, false],
  ])("preventDismiss=%s sets backdropDismiss=%s", (preventDismiss, expected) => {
    render(
      <I18nProvider language="pt-BR">
        <IonModalWrapper
          opened
          onClose={() => {}}
          preventDismiss={preventDismiss}
        />
      </I18nProvider>,
    );
    expect(modalProps.current.backdropDismiss).toBe(expected);
  });
});

describe("toSheetBreakpoints", () => {
  it("adds the dismiss breakpoint Ionic requires", () => {
    expect(toSheetBreakpoints([0.9, 1])).toEqual([0, 0.9, 1]);
  });

  it("leaves a missing or already dismissible list untouched", () => {
    expect(toSheetBreakpoints(undefined)).toBeUndefined();

    const breakpoints = [0, 0.5, 1];
    expect(toSheetBreakpoints(breakpoints)).toBe(breakpoints);
  });
});
