// @vitest-environment jsdom
import { MantineProvider } from "@mantine/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CaptureGamePickerPopover } from "../../../../../packages/ui/src/components/captures/upload/CaptureGamePickerPopover";

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.stubGlobal(
  "ResizeObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);

afterEach(cleanup);

describe("CaptureGamePickerPopover", () => {
  it("opens the search inside the enclosing ion-modal so it can take the keyboard", async () => {
    // Only the tag name matters to the picker; no need to register Ionic here.
    const sheet = document.body.appendChild(
      document.createElement("ion-modal"),
    );

    render(
      <MantineProvider>
        <QueryClientProvider client={new QueryClient()}>
          <CaptureGamePickerPopover value={null} onSelect={() => {}} />
        </QueryClientProvider>
      </MantineProvider>,
      { container: sheet },
    );

    fireEvent.click(
      screen.getByRole("button", { name: "captures.upload.chooseGame" }),
    );

    const input = await screen.findByLabelText("game.searchLabel");

    expect(sheet.contains(input)).toBe(true);
  });
});
