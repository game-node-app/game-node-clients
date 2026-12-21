// @vitest-environment jsdom
import { MantineProvider } from "@mantine/core";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CapturePhotoEditorModal } from "../../../../../packages/ui/src/components/captures/edit/CapturePhotoEditorModal";
import {
  DEFAULT_CAPTURE_EDIT,
  type CaptureEditParams,
} from "../../../../../packages/ui/src/components/captures/util/captureEdit";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import type { ModalComponentProps } from "../../../../../packages/ui/src/util/modal";

vi.mock("@repo/locales", () => {
  const messages: Record<string, string> = {
    "captures.edit.title": "Edit photo",
    "captures.edit.subtitle": "Adjust light, color and detail",
    "captures.edit.edited_badge": "Edited",
    "captures.edit.cancel": "Cancel",
    "captures.edit.undo": "Undo",
    "captures.edit.redo": "Redo",
    "captures.edit.compare": "Hold to compare",
    "captures.edit.comparing": "Original",
    "captures.edit.apply": "Apply edits",
  };

  const translate = (key: string): string => messages[key] ?? key;

  return {
    useI18nContext: () => ({ language: "en" }),
    useTranslation: () => ({ t: translate }),
  };
});

const { loadCaptureImageMock } = vi.hoisted(() => ({
  loadCaptureImageMock: vi.fn(async () => ({
    source: document.createElement("canvas"),
    width: 100,
    height: 100,
    dispose: () => {},
  })),
}));

vi.mock(
  "../../../../../packages/ui/src/components/captures/util/captureClientOptimize",
  () => ({
    loadCaptureImage: loadCaptureImageMock,
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/captures/util/captureEditRenderer",
  () => ({
    CAPTURE_EDIT_PREVIEW_MAX: 1600,
    CaptureEditRenderer: {
      create: vi.fn(() => ({
        render: vi.fn(),
        dispose: vi.fn(),
        toBlob: vi.fn(),
      })),
    },
    exportCaptureEdit: vi.fn(async (file: File) => file),
  }),
);

const modalPropsLog: ModalComponentProps[] = [];

const MockModal = (props: ModalComponentProps) => {
  modalPropsLog.push(props);

  return props.opened ? <div>{props.children}</div> : null;
};

function renderEditor(initialParams?: CaptureEditParams | null) {
  const file = new File(["photo"], "capture.png", { type: "image/png" });

  return render(
    <MantineProvider>
      <UIProvider
        presenters={{ Modal: MockModal }}
        hooks={
          {
            useRouter: () => ({
              pathname: "/captures",
              back: () => {},
              push: async () => {},
              query: new URLSearchParams(),
            }),
          } as never
        }
      >
        <CapturePhotoEditorModal
          opened
          onClose={vi.fn()}
          file={file}
          initialParams={initialParams}
          onApply={vi.fn()}
        />
      </UIProvider>
    </MantineProvider>,
  );
}

beforeEach(() => {
  loadCaptureImageMock.mockClear();
  modalPropsLog.length = 0;
  // jsdom has no PointerEvent, so pointer events would be plain Events that
  // React's pointer handlers ignore.
  vi.stubGlobal("PointerEvent", MouseEvent);
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  });
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("CapturePhotoEditorModal header", () => {
  it("stacks the header on mobile with a dedicated actions row below the title row", async () => {
    const { container } = renderEditor({
      ...DEFAULT_CAPTURE_EDIT,
      exposure: 20,
    });

    await waitFor(() => expect(loadCaptureImageMock).toHaveBeenCalled());

    const header = container.querySelector("header");
    expect(header).not.toBeNull();

    // Mobile stacks into two rows; sm+ restores the single horizontal row.
    expect(header?.className).toContain("flex-col");
    expect(header?.className).toContain("sm:flex-row");

    const heading = screen.getByRole("heading", { name: /Edit photo/ });
    expect(heading).toBeTruthy();
    expect(within(heading).getByText("Edited")).toBeTruthy();

    const compare = screen.getByRole("button", { name: "Hold to compare" });
    const apply = screen.getByRole("button", { name: "Apply edits" });

    const actions = compare.closest('[data-slot="capture-edit-actions"]');
    expect(actions).not.toBeNull();
    expect(apply.closest('[data-slot="capture-edit-actions"]')).toBe(actions);

    // Actions live in their own row, separate from the title row.
    expect(actions?.contains(heading)).toBe(false);
    expect(
      actions?.contains(screen.getByRole("button", { name: "Undo" })),
    ).toBe(false);
    expect(
      actions?.contains(screen.getByRole("button", { name: "Redo" })),
    ).toBe(false);
    expect(
      actions?.contains(screen.getByRole("button", { name: "Cancel" })),
    ).toBe(false);

    // Mantine's label span defaults to nowrap, so the wrapping must target
    // the label itself or small phones clip the Portuguese copy.
    const compareLabel = within(compare).getByText("Hold to compare");
    const applyLabel = within(apply).getByText("Apply edits");
    expect(compareLabel.className).toContain("whitespace-normal");
    expect(applyLabel.className).toContain("whitespace-normal");
    expect(compare.className).toContain("flex-1");
    expect(apply.className).toContain("flex-1");
    expect(compare.className).toContain("sm:flex-none");
    expect(apply.className).toContain("sm:flex-none");

    // Hold-to-compare keeps its touch suppression classes.
    expect(compare.className).toContain("touch-none");
    expect(compare.className).toContain("select-none");
  });

  it("renders above the mobile publish sheet modal", () => {
    renderEditor();

    // The publish sheet is a Mantine modal at z-index 200 and mounts before
    // the editor; the editor needs its own higher layer to stay interactive.
    expect(modalPropsLog.at(-1)?.zIndex).toBeGreaterThan(200);
  });

  it("shows the original while holding the compare button or a key", async () => {
    renderEditor({
      ...DEFAULT_CAPTURE_EDIT,
      exposure: 20,
    });

    const compare = (await screen.findByRole("button", {
      name: "Hold to compare",
    })) as HTMLButtonElement;

    await waitFor(() => expect(compare.disabled).toBe(false));
    expect(screen.queryByText("Original")).toBeNull();

    fireEvent.pointerDown(compare);
    expect(await screen.findByText("Original")).toBeTruthy();
    fireEvent.pointerUp(compare);
    await waitFor(() => expect(screen.queryByText("Original")).toBeNull());

    fireEvent.keyDown(compare, { key: " " });
    expect(await screen.findByText("Original")).toBeTruthy();
    fireEvent.keyUp(compare, { key: " " });
    await waitFor(() => expect(screen.queryByText("Original")).toBeNull());

    fireEvent.keyDown(compare, { key: "Enter" });
    expect(await screen.findByText("Original")).toBeTruthy();
    fireEvent.keyUp(compare, { key: "Enter" });
    await waitFor(() => expect(screen.queryByText("Original")).toBeNull());
  });
});
