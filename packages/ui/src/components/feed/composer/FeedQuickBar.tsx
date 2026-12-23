import { ActionIcon, Tooltip } from "@mantine/core";
import { IconPhoto, IconStar, IconUser } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { CaptureDraftComposer } from "#@/components/captures/upload/CaptureUploadModal";
import { NodeDash } from "#@/components/feed/nodeDash/NodeDash";
import { cn, useRouter } from "#@/util";
import { useFeedComposer } from "./FeedComposerContext";
import { useFeedComposerController } from "./FeedComposerProvider";
import { PostComposer, PostComposerHeader } from "./PostComposer";
import styles from "./PostComposer.module.css";
import { useHideOnScrollDown } from "./useHideOnScrollDown";
import { useViewTransition } from "./useViewTransition";

export interface FeedQuickBarProps {
  layout: "web" | "mobile";
  /**
   * Keeps the collapsed bar under the feed tabs. While scrolling down it turns
   * minimal on the website and hides in the app.
   */
  pinned?: boolean;
  className?: string;
}

function QuickBarAvatar({ size }: { size: number }) {
  const userId = useUserId();
  if (userId) {
    return (
      <UserAvatar userId={userId} size={size} radius={"xl"} />
    );
  }
  return (
    <span
      className={
        "bg-paper-3 text-muted grid shrink-0 place-items-center rounded-full"
      }
      style={{ width: size, height: size }}
      aria-hidden
    >
      <IconUser size={Math.round(size * 0.5)} />
    </span>
  );
}

function CaptureDraftPanel() {
  const router = useRouter();
  const userId = useUserId();
  const internal = useFeedComposerController();
  const { requestClose } = useFeedComposer();

  return (
    <CaptureDraftComposer
      onClose={requestClose}
      onDraftContentChange={internal.setCaptureDraftHasContent}
      onDraftCountChange={internal.setCaptureDraftCount}
      onPublished={internal.handleCaptureDraftPublished}
      onNavigateManageCaptures={() => {
        void router.push(userId ? `/profile/${userId}/captures` : "/explore");
      }}
      onNavigateSupporter={() => {
        void router.push("/preferences/supporter");
      }}
    />
  );
}

function FeedQuickBarContent({
  layout,
  collapsed = false,
}: Pick<FeedQuickBarProps, "layout"> & {
  /** The open composer is elsewhere: keep showing the one-line bar. */
  collapsed?: boolean;
}) {
  const { t } = useTranslation();
  const { mode, openPost, openCapture, openNodeDash, requestClose } =
   
    useFeedComposer();
  const internal = useFeedComposerController();

  if (!collapsed && layout === "web" && (mode === "post" || mode === "capture")) {
    return (
      <div className={"contents"}>
        {mode === "post" ? (
          <PostComposer
            layout="web"
            controller={internal.postDraft}
            mode="post"
            gameFixed={!!internal.fixedGame}
            placeholder={internal.placeholder}
            onModeChange={internal.fixedGame ? undefined : internal.setMode}
            onRequestClose={requestClose}
            onOpenCapturePicker={internal.openCapturePicker}
            active
            focusRequest={internal.focusRequest}
          />
        ) : null}
        <section
          className={mode === "capture" ? styles.card : undefined}
          hidden={mode !== "capture"}
          data-slot={"feed-composer-panel"}
          data-layout={"web"}
          data-mode={"capture"}
        >
          {mode === "capture" ? (
            <PostComposerHeader
              key={"capture-header"}
              mode={"capture"}
              onModeChange={internal.setMode}
              onRequestClose={requestClose}
            />
          ) : null}
          {internal.captureMounted ? (
            <CaptureDraftPanel key={"capture-draft-panel"} />
          ) : null}
        </section>
      </div>
    );
  }

  if (!collapsed && internal.nodeDash.opened && mode === "closed") {
    return (
      <NodeDash
        state={internal.nodeDash}
        layout={layout}
        defaultGame={internal.fixedGame}
      />
    );
  }

  return (
    <div
      className={
        "border-line bg-paper-2 focus-within:border-line-strong flex w-full items-center gap-2 rounded-xl border px-2.5 py-1.5 transition-[padding,background-color,border-color] duration-300 group-data-[compact]/quickbar:rounded-full group-data-[compact]/quickbar:border-transparent group-data-[compact]/quickbar:py-0.5 motion-reduce:transition-none"
      }
      data-slot={"feed-quickbar"}
      data-layout={layout}
    >
      <span
        className={
          "flex shrink-0 transition-transform duration-300 group-data-[compact]/quickbar:scale-85 motion-reduce:transition-none"
        }
      >
        <QuickBarAvatar size={32} />
      </span>
      <button
        type={"button"}
        className={
          "text-muted hover:text-foreground focus-visible:ring-focus h-9 min-w-0 flex-1 cursor-text truncate rounded-lg text-left text-sm transition-[height] duration-300 focus-visible:outline-none focus-visible:ring-2 group-data-[compact]/quickbar:h-8 motion-reduce:transition-none"
        }
        data-slot={"feed-quickbar-field"}
        onClick={() => openPost()}
      >
        {internal.placeholder}
      </button>
      <div className={"flex shrink-0 items-center"}>
        {!internal.fixedGame && (
          <Tooltip label={t("feed.composer.capture")}>
            <ActionIcon
              variant={"subtle"}
              color={"gray"}
              radius={"xl"}
              size={32}
              className={"group-data-[compact]/quickbar:scale-85"}
              aria-label={t("feed.composer.capture")}
              data-slot={"feed-quickbar-capture"}
              onClick={() => openCapture()}
            >
              <IconPhoto size={18} aria-hidden />
            </ActionIcon>
          </Tooltip>
        )}
        <Tooltip label={t("feed.composer.nodeDash")}>
          <ActionIcon
            variant={"subtle"}
            color={"gray"}
            radius={"xl"}
            size={32}
            className={"group-data-[compact]/quickbar:scale-85"}
            aria-label={t("feed.composer.nodeDash")}
            data-slot={"feed-quickbar-node-dash"}
            onClick={openNodeDash}
          >
            <IconStar size={18} aria-hidden />
          </ActionIcon>
        </Tooltip>
      </div>
    </div>
  );
}

/** The composer entry of the feed; expands in place on the website. */
export function FeedQuickBar({
  layout,
  pinned = false,
  className,
}: FeedQuickBarProps) {
  const { mode } = useFeedComposer();
  const { nodeDash, openedAway } = useFeedComposerController();

  let view = "bar";
  if (layout === "web" && (mode === "post" || mode === "capture")) {
    view = mode;
  } else if (nodeDash.opened && mode === "closed") {
    view = "node-dash";
  }
  // Its place in the feed is off screen, so the card opens under the feed tabs.
  const floating = pinned && openedAway && view !== "bar";
  const ref = useViewTransition<HTMLDivElement>(floating ? "bar" : view);
  const scrolledDown = useHideOnScrollDown(ref);
  // Only the one-line bar stays put: an open composer is taller than the screen allows.
  const sticky = pinned && (view === "bar" || floating);
  const minimal = sticky && scrolledDown && layout === "web";
  const hidden = sticky && scrolledDown && layout === "mobile";

  return (
    <div
      ref={ref}
      data-compact={minimal || undefined}
      className={cn(
        "group/quickbar flex w-full flex-col",
        sticky &&
          "bg-body sticky top-[calc(var(--app-shell-header-offset,0px)+56px)] z-[80] -my-2 py-2 transition-[translate,opacity,padding,margin] duration-300 motion-reduce:transition-none xl:top-[var(--feed-tabs-height,3.5rem)]",
        // The height it loses comes back as margin, so the posts do not jump.
        // Posts fade out under it instead of meeting a second divider.
        minimal &&
          "after:from-body mb-2 py-1.5 after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-4 after:bg-linear-to-b after:to-transparent",
        hidden &&
          "pointer-events-none -translate-y-full opacity-0 focus-within:pointer-events-auto focus-within:translate-y-0 focus-within:opacity-100",
        className,
      )}
    >
      {floating ? (
        <>
          {/* Holds the bar's height, so opening the card moves no post. */}
          <div className={"invisible"} inert>
            <FeedQuickBarContent layout={layout} collapsed />
          </div>
          <div
            className={cn(
              "absolute inset-x-0 top-2 max-h-[calc(100dvh-var(--feed-tabs-height,3.5rem)-1.5rem)] overflow-y-auto rounded-xl shadow-2xl",
              "transition-[opacity,translate] duration-300 starting:-translate-y-2 starting:opacity-0 motion-reduce:transition-none",
              className,
            )}
            data-slot={"feed-composer-floating"}
          >
            <FeedQuickBarContent layout={layout} />
          </div>
        </>
      ) : (
        <FeedQuickBarContent layout={layout} />
      )}
    </div>
  );
}
