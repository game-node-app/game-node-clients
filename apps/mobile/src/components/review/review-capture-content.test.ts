import { afterEach, describe, expect, it, vi } from "vitest";
import {
  chunkReviewCaptureIds,
  containsReviewCaptureMarker,
  countReviewCaptureIds,
  createReviewCaptureMarker,
  createReviewCaptureMarkers,
  extractReviewCaptureIds,
  getReviewCaptureIds,
  hasReviewCaptureMarker,
  parseReviewCaptureBlocks,
  parseReviewCaptureSegments,
  stripFailedReviewCaptureMarkers,
  stripReviewCaptureMarkers,
} from "../../../../../packages/ui/src/components/review/captures/reviewCaptureContentModel";
import {
  getProcessingReviewCaptureSignature,
  getReviewCaptureRefetchInterval,
  REVIEW_CAPTURE_MAX_POLL_UPDATES,
  REVIEW_CAPTURE_POLL_INTERVAL_MS,
} from "../../../../../packages/ui/src/components/review/captures/reviewCapturePolling";

const marker = (ids: string | string[]) =>
  `<div data-review-captures="${Array.isArray(ids) ? ids.join(",") : ids}"></div>`;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("review capture content helpers", () => {
  it("parses canonical marker blocks and IDs in content order", () => {
    const html = `<p>Antes</p>${marker("c1,c2")}<p>Meio</p>${marker(
      "c3",
    )}<p>Depois</p>`;

    const blocks = parseReviewCaptureBlocks(html);
    expect(blocks).toHaveLength(2);
    expect(blocks.map((block) => block.ids)).toEqual([["c1", "c2"], ["c3"]]);
    expect(blocks.map((block) => block.raw)).toEqual([
      marker("c1,c2"),
      marker("c3"),
    ]);

    expect(extractReviewCaptureIds(html)).toEqual(["c1", "c2", "c3"]);
    expect(getReviewCaptureIds(html)).toEqual(["c1", "c2", "c3"]);
    expect(countReviewCaptureIds(html)).toBe(3);
    expect(hasReviewCaptureMarker(html)).toBe(true);
    expect(containsReviewCaptureMarker(html)).toBe(true);
  });

  it("returns ordered text and capture segments without empty text chunks", () => {
    const html = `${marker("c1")}<p>Um</p>${marker(
      "c2",
    )}<p>Dois</p>${marker("c3")}`;

    const segments = parseReviewCaptureSegments(html);
    expect(segments).toEqual([
      { type: "capture", ids: ["c1"], raw: marker("c1") },
      { type: "text", html: "<p>Um</p>" },
      { type: "capture", ids: ["c2"], raw: marker("c2") },
      { type: "text", html: "<p>Dois</p>" },
      { type: "capture", ids: ["c3"], raw: marker("c3") },
    ]);
    expect(
      segments.filter((segment) => segment.type === "text").map((s) => s.html),
    ).toEqual(["<p>Um</p>", "<p>Dois</p>"]);
  });

  it("drops whitespace-only and empty text around markers", () => {
    const html = `  \n ${marker("c1")} <p> </p> ${marker(
      "c2",
    )} <p>&nbsp;</p> ${marker("c3")}  `;
    const segments = parseReviewCaptureSegments(html);
    expect(segments).toEqual([
      { type: "capture", ids: ["c1"], raw: marker("c1") },
      { type: "capture", ids: ["c2"], raw: marker("c2") },
      { type: "capture", ids: ["c3"], raw: marker("c3") },
    ]);
  });

  it("tolerates unknown attrs, attribute order, quotes, case and self-closing markers", () => {
    const html = [
      `<div class="note" data-review-captures=' c1 , c2 ' data-unknown="1"></div>`,
      `<DIV data-other="x" DATA-REVIEW-CAPTURES="c3"></DIV>`,
      `<div data-review-captures=c4 />`,
      `<div data-review-captures="c5,c6,c7,c8"></div>`,
      `<div data-review-captures=""></div>`,
      `<div data-review-captures="c9">`,
      `<p>Texto final</p>`,
    ].join("");

    const blocks = parseReviewCaptureBlocks(html);
    expect(blocks.map((block) => block.ids)).toEqual([
      ["c1", "c2"],
      ["c3"],
      ["c4"],
      ["c5", "c6", "c7"],
      [],
      ["c9"],
    ]);

    const segments = parseReviewCaptureSegments(html);
    expect(segments[segments.length - 1]).toEqual({
      type: "text",
      html: "<p>Texto final</p>",
    });
    expect(
      segments.filter((segment) => segment.type === "capture"),
    ).toHaveLength(6);
    expect(extractReviewCaptureIds(html)).toEqual([
      "c1",
      "c2",
      "c3",
      "c4",
      "c5",
      "c6",
      "c7",
      "c9",
    ]);
  });

  it("strips marker HTML while keeping the surrounding text", () => {
    const html = `<p>Antes</p>${marker("c1")}<p>Depois</p>${marker("c2,c3")}`;
    expect(stripReviewCaptureMarkers(html)).toBe("<p>Antes</p><p>Depois</p>");
    expect(stripReviewCaptureMarkers(`${marker("c1")}`)).toBe("");
    expect(stripReviewCaptureMarkers(null)).toBe("");
    expect(stripReviewCaptureMarkers(undefined)).toBe("");

    const failedContent = `<p>Oi</p>${marker("c1")}${marker(
      "c2,c3",
    )}<p>Fim</p>`;
    expect(
      stripFailedReviewCaptureMarkers(failedContent, (id) => id !== "c2"),
    ).toBe(`<p>Oi</p>${marker("c1")}<p>Fim</p>`);
  });

  it("still detects and strips malformed marker tags with missing attributes or values", () => {
    const html = `<p>Oi</p><div data-review-captures class="x"></div><div data-other="1">Nota</div><p>Fim</p>`;
    expect(hasReviewCaptureMarker(html)).toBe(false);
    expect(parseReviewCaptureSegments(html)).toEqual([
      {
        type: "text",
        html: `<p>Oi</p><div data-review-captures class="x"></div><div data-other="1">Nota</div><p>Fim</p>`,
      },
    ]);
    expect(hasReviewCaptureMarker("<p>Sem marcador</p>")).toBe(false);
    expect(parseReviewCaptureBlocks("<p>Sem marcador</p>")).toEqual([]);
  });

  it("chunks IDs into blocks of at most three", () => {
    expect(chunkReviewCaptureIds([])).toEqual([]);
    expect(chunkReviewCaptureIds(["c1", "c2", "c3"])).toEqual([
      ["c1", "c2", "c3"],
    ]);
    expect(chunkReviewCaptureIds(["c1", "c2", "c3", "c4"])).toEqual([
      ["c1", "c2", "c3"],
      ["c4"],
    ]);
    expect(
      chunkReviewCaptureIds(["c1", "c2", "c3", "c4", "c5", "c6", "c7"]),
    ).toEqual([["c1", "c2", "c3"], ["c4", "c5", "c6"], ["c7"]]);
    expect(chunkReviewCaptureIds(["c1", "c2", "c3", "c4"], 2)).toEqual([
      ["c1", "c2"],
      ["c3", "c4"],
    ]);
    expect(chunkReviewCaptureIds(["c1", "c2", "c3", "c4"], 9)).toEqual([
      ["c1", "c2", "c3"],
      ["c4"],
    ]);
  });

  it("builds canonical marker HTML", () => {
    expect(createReviewCaptureMarker(["c1"])).toBe(marker("c1"));
    expect(createReviewCaptureMarker(["c1", "c2"])).toBe(marker("c1,c2"));
    expect(createReviewCaptureMarker([])).toBe("");
    expect(createReviewCaptureMarkers(["c1", "c2", "c3", "c4"])).toBe(
      `${marker("c1,c2,c3")}${marker("c4")}`,
    );
  });

  it("is SSR-safe without DOM parsers", () => {
    vi.stubGlobal("DOMParser", undefined);
    vi.stubGlobal("DOMMatrix", undefined);
    const html = `<p>SSR</p>${marker("c1,c2")}<p>ok</p>`;
    expect(parseReviewCaptureSegments(html)).toHaveLength(3);
    expect(extractReviewCaptureIds(html)).toEqual(["c1", "c2"]);
    expect(stripReviewCaptureMarkers(html)).toBe("<p>SSR</p><p>ok</p>");
    expect(hasReviewCaptureMarker(html)).toBe(true);
  });
});

describe("review capture polling", () => {
  it("signs only processing capture ids in a stable order", () => {
    const entries = [
      {
        captureStatuses: [
          { id: "b", processingStatus: "processing" },
          { id: "failed", processingStatus: "failed" },
        ],
      },
      {
        captureStatuses: [
          { id: "a", processingStatus: "processing" },
          { id: "a", processingStatus: "processing" },
        ],
      },
      { captureStatuses: [] },
      null,
    ];
    expect(getProcessingReviewCaptureSignature(entries)).toBe("a,b");
    expect(getProcessingReviewCaptureSignature(undefined)).toBe("");
    expect(
      getProcessingReviewCaptureSignature([
        {
          captureStatuses: [{ id: "x", processingStatus: "failed" }],
        },
      ]),
    ).toBe("");
  });

  it("polls while processing and stops when ready/failed or the update cap is reached", () => {
    const query = {
      state: { dataUpdateCount: 1, errorUpdateCount: 0 },
    };
    const processing = [
      { captureStatuses: [{ id: "p1", processingStatus: "processing" }] },
    ];

    expect(getReviewCaptureRefetchInterval(query, processing)).toBe(
      REVIEW_CAPTURE_POLL_INTERVAL_MS,
    );
    expect(getReviewCaptureRefetchInterval(query, processing)).toBe(
      REVIEW_CAPTURE_POLL_INTERVAL_MS,
    );

    query.state.dataUpdateCount = 1 + REVIEW_CAPTURE_MAX_POLL_UPDATES - 1;
    expect(getReviewCaptureRefetchInterval(query, processing)).toBe(
      REVIEW_CAPTURE_POLL_INTERVAL_MS,
    );
    query.state.errorUpdateCount = 1;
    expect(getReviewCaptureRefetchInterval(query, processing)).toBe(false);

    // A new processing set gets a fresh bounded window.
    const changed = [
      { captureStatuses: [{ id: "p2", processingStatus: "processing" }] },
    ];
    expect(getReviewCaptureRefetchInterval(query, changed)).toBe(
      REVIEW_CAPTURE_POLL_INTERVAL_MS,
    );

    expect(
      getReviewCaptureRefetchInterval(query, [
        { captureStatuses: [{ id: "p2", processingStatus: "failed" }] },
      ]),
    ).toBe(false);
    expect(getReviewCaptureRefetchInterval(query, undefined)).toBe(false);
    expect(getReviewCaptureRefetchInterval(query, changed)).toBe(
      REVIEW_CAPTURE_POLL_INTERVAL_MS,
    );
  });
});
