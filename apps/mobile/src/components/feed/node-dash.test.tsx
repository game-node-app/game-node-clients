// @vitest-environment jsdom
import { describe, expect, it, vi, afterEach } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { useEffect } from "react";
import { CapturesService, PostsService } from "@repo/wrapper/server";
import { NodeDash } from "../../../../../packages/ui/src/components/feed/nodeDash/NodeDash";
import {
  isNodeDashReady,
  normalizeNodeDashText,
} from "../../../../../packages/ui/src/components/feed/nodeDash/nodeDashModel";
import { useNodeDashState } from "../../../../../packages/ui/src/components/feed/nodeDash/useNodeDashState";
import {
  mockBaseServices,
  renderFeed,
  stubBrowserEnvironment,
} from "./feed-test-helpers";

vi.mock("html-to-image", () => ({
  toBlob: vi.fn(async () => new Blob(["png"], { type: "image/png" })),
  toPng: vi.fn(),
}));
vi.mock(
  "../../../../../packages/ui/src/components/game/hooks/useGame",
  () => ({ useGame: () => ({ data: undefined }) }),
);
const upload = vi.hoisted(() => vi.fn(async () => ({ id: "cap-dash" })));
vi.mock(
  "../../../../../packages/ui/src/components/captures/hooks/useCaptureMutations",
  () => ({ useUploadCaptureMutation: () => ({ mutateAsync: upload }) }),
);

function Panel({ onState }: { onState: (opened: boolean) => void }) {
  const state = useNodeDashState();
  const { opened, open } = state;
  useEffect(() => {
    open();
    // oxlint-disable-next-line react/exhaustive-deps -- open once
  }, []);
  useEffect(() => onState(opened), [opened, onState]);
  return (
    <NodeDash
      state={state}
      layout="web"
      defaultGame={{ id: 7, name: "Outer Wilds" }}
    />
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Node Dash", () => {
  it("needs a game, a score and some text", () => {
    const game = { id: 1, name: "Outer Wilds" };
    const draft = { game, text: "  ", score: 4, criteria: {} };
    expect(isNodeDashReady(draft)).toBe(false);
    expect(isNodeDashReady({ ...draft, text: "Bom" })).toBe(true);
    expect(isNodeDashReady({ ...draft, text: "Bom", score: null })).toBe(false);
    expect(normalizeNodeDashText(" a\n\n b ")).toBe("a b");
  });

  it("posts the card from the feed, without uploading twice on retry", async () => {
    stubBrowserEnvironment();
    mockBaseServices();
    // The autosize textarea re-measures when fonts load; jsdom has no FontFaceSet.
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: { addEventListener: () => {}, removeEventListener: () => {} },
    });
    upload.mockClear();
    vi.spyOn(
      CapturesService,
      "capturesControllerGetProcessingStatusV1",
    ).mockResolvedValue({ processing: [], failed: [] } as never);
    const create = vi
      .spyOn(PostsService, "postsControllerCreateV1")
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue({ id: "post-1" } as never);
    vi.spyOn(console, "error").mockImplementation(() => {});
    const onState = vi.fn();

    renderFeed(<Panel onState={onState} />);

    const publish = () =>
      screen.getByRole("button", { name: "Publicar" }) as HTMLButtonElement;
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(
      document.querySelector('[data-slot="node-dash-card"] [data-slot="brand-logo"]'),
    ).toBeTruthy();
    fireEvent.change(await screen.findByRole("textbox"), {
      target: { value: "Uma viagem inesquecível" },
    });
    expect(publish().disabled).toBe(true);
    // Mantine commits the value from the symbol beside the radio, not from the input.
    const five = document.querySelector('input[type="radio"][value="5"]')!;
    fireEvent.click(five.nextElementSibling!.firstElementChild!);
    await waitFor(() => expect(publish().disabled).toBe(false));

    fireEvent.click(publish());
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(publish().getAttribute("data-loading")).toBeNull());
    expect(onState).toHaveBeenLastCalledWith(true);

    fireEvent.click(publish());
    await waitFor(() => expect(onState).toHaveBeenLastCalledWith(false));
    expect(upload).toHaveBeenCalledTimes(1);
    expect(create.mock.calls[1]?.[0]).toEqual({
      gameId: 7,
      content: "",
      captureIds: ["cap-dash"],
    });
  });
});
