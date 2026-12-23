import { IconDeviceGamepad2 } from "@tabler/icons-react";
import type { Ref } from "react";
import { GameNodeLogo } from "#@/components/general/GameNodeLogo";
import { GameNodeStar } from "#@/components/general/GameNodeStar";
import { ThemeScope } from "#@/theme/ThemeScope";
import { NODE_DASH_HEIGHT, NODE_DASH_WIDTH } from "./nodeDashModel";

export interface NodeDashCardProps {
  ref?: Ref<HTMLDivElement>;
  gameName: string;
  /** A data URL, so the export never depends on the image host. */
  cover: string | null;
  username: string;
  /** The author's photo as a data URL; their initial stands in without one. */
  avatar?: string | null;
  text: string;
  /** Shown faded while there is no text; never exported, as publishing needs one. */
  textPlaceholder?: string;
  score: number | null;
  criteria: { label: string; value: number }[];
  /** Image behind the review, as a data URL. */
  backgroundSrc?: string | null;
  /** A clip plays underneath: only the darkening layer is drawn over it. */
  video?: boolean;
}

function Stars({ value, size }: { value: number; size: number }) {
  return (
    <span style={{ display: "flex", gap: size / 10, color: "var(--gn-brand)" }}>
      {[1, 2, 3, 4, 5].map((star) => (
        <GameNodeStar
          key={star}
          size={size}
          fill={
            value >= star ? "full" : value >= star - 0.5 ? "half" : "empty"
          }
        />
      ))}
    </span>
  );
}

/**
 * The review image, laid out at its export size. Always drawn with the GameNode theme, so every
 * viewer of the post gets the same picture.
 */
export function NodeDashCard({
  ref,
  gameName,
  cover,
  username,
  avatar = null,
  text,
  textPlaceholder,
  score,
  criteria,
  backgroundSrc = null,
  video = false,
}: NodeDashCardProps) {
  return (
    <ThemeScope theme={"gamenode"}>
      <div
        ref={ref}
        data-slot={"node-dash-card"}
        style={{
          position: "relative",
          width: NODE_DASH_WIDTH,
          height: NODE_DASH_HEIGHT,
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          gap: 26,
          padding: 64,
          overflow: "hidden",
          background: video ? "transparent" : "var(--gn-body)",
          color: "var(--gn-text)",
          borderTop: "12px solid var(--gn-brand)",
        }}
      >
        {!video && backgroundSrc && (
          <img
            src={backgroundSrc}
            alt={""}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />
        )}
        {(video || backgroundSrc) && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(to bottom, color-mix(in srgb, var(--gn-body) 55%, transparent) 0%, color-mix(in srgb, var(--gn-body) 72%, transparent) 45%, color-mix(in srgb, var(--gn-body) 92%, transparent) 100%)",
            }}
          />
        )}
        <div
          style={{
            position: "relative",
            display: "flex",
            gap: 44,
            alignItems: "flex-end",
          }}
        >
          <div
            style={{
              width: 180,
              height: 240,
              flexShrink: 0,
              background: "var(--gn-surface)",
              // The cut corners shared with the blog covers.
              clipPath:
                "polygon(0 24px, 16px 0, 100% 0, 100% calc(100% - 40px), calc(100% - 40px) 100%, 0 100%)",
            }}
          >
            {cover ? (
              <img
                src={cover}
                alt={""}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            ) : (
              <div
                style={{
                  display: "flex",
                  height: "100%",
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: 0.3,
                }}
              >
                <IconDeviceGamepad2 size={96} />
              </div>
            )}
          </div>
          <div
            style={{
              display: "flex",
              minWidth: 0,
              flex: 1,
              flexDirection: "column",
              gap: 20,
            }}
          >
            <span
              style={{
                fontSize: 52,
                fontWeight: 800,
                lineHeight: 1.15,
                textTransform: "uppercase",
                overflow: "hidden",
                display: "-webkit-box",
                WebkitBoxOrient: "vertical",
                WebkitLineClamp: 2,
              }}
            >
              {gameName}
            </span>
            {username && (
              <span style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <span
                  style={{
                    display: "flex",
                    width: 56,
                    height: 56,
                    flexShrink: 0,
                    alignItems: "center",
                    justifyContent: "center",
                    overflow: "hidden",
                    borderRadius: "50%",
                    background: "var(--gn-surface)",
                    fontSize: 28,
                    fontWeight: 700,
                  }}
                >
                  {avatar ? (
                    <img
                      src={avatar}
                      alt={""}
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                      }}
                    />
                  ) : (
                    username.charAt(0).toUpperCase()
                  )}
                </span>
                <span style={{ fontSize: 32, opacity: 0.85 }}>@{username}</span>
              </span>
            )}
          </div>
        </div>
        <div
          style={{
            position: "relative",
            flex: 1,
            minHeight: 0,
            fontSize: 40,
            lineHeight: 1.35,
            overflow: "hidden",
            overflowWrap: "anywhere",
          }}
        >
          {text || <span style={{ opacity: 0.35 }}>{textPlaceholder}</span>}
        </div>
        {criteria.length > 0 && (
          <div
            style={{
              position: "relative",
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            {criteria.map(({ label, value }) => (
              <div
                key={label}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 24,
                  paddingBottom: 10,
                  borderBottom: "2px solid var(--gn-line)",
                  fontSize: 30,
                  fontWeight: 600,
                }}
              >
                <span>{label}</span>
                <Stars value={value} size={36} />
              </div>
            ))}
          </div>
        )}
        <div
          style={{
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 24,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
            <span style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
              <span
                style={{
                  fontSize: 112,
                  fontWeight: 900,
                  lineHeight: 1,
                  opacity: score == null ? 0.25 : 1,
                }}
              >
                {score ?? "–"}
              </span>
              <span style={{ fontSize: 36, fontWeight: 700, opacity: 0.5 }}>
                /5
              </span>
            </span>
            <Stars value={score ?? 0} size={64} />
          </div>
          <GameNodeLogo
            className={""}
            style={{ width: 150, height: "auto", flexShrink: 0 }}
          />
        </div>
      </div>
    </ThemeScope>
  );
}
