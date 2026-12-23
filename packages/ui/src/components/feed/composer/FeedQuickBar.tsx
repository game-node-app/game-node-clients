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
  /** Keeps the collapsed bar under the feed tabs, hiding it while scrolling down. */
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

function FeedQuickBarContent({ layout }: FeedQuickBarProps) {
  const { t } = useTranslation();
  const { mode, openPost, openCapture, openNodeDash, requestClose } =
   
    useFeedComposer();
  const internal = useFeedComposerController();

  if (layout === "web" && (mode === "post" || mode === "capture")) {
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

  if (internal.nodeDash.opened && mode === "closed") {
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
        "border-line bg-paper-2 focus-within:border-line-strong flex w-full items-center gap-2 rounded-xl border px-2.5 py-1.5"
      }
      data-slot={"feed-quickbar"}
      data-layout={layout}
    >
      <QuickBarAvatar size={32} />
      <button
        type={"button"}
        className={
          "text-muted hover:text-foreground focus-visible:ring-focus h-9 min-w-0 flex-1 cursor-text truncate rounded-lg text-left text-sm focus-visible:outline-none focus-visible:ring-2"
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
  const { nodeDash } = useFeedComposerController();

  let view = "bar";
  if (layout === "web" && (mode === "post" || mode === "capture")) {
    view = mode;
  } else if (nodeDash.opened && mode === "closed") {
    view = "node-dash";
  }
  const ref = useViewTransition<HTMLDivElement>(view);
  const scrolledDown = useHideOnScrollDown(ref);
  // Only the one-line bar stays put: an open composer is taller than the screen allows.
  const sticky = pinned && view === "bar";

  return (
    <div
      ref={ref}
      className={cn(
        "flex w-full flex-col",
        sticky &&
          "bg-body sticky top-[calc(var(--app-shell-header-offset,0px)+56px)] z-[80] -my-2 py-2 transition-[translate,opacity] duration-200 motion-reduce:transition-none xl:top-14",
        sticky &&
          scrolledDown &&
          "pointer-events-none -translate-y-full opacity-0 focus-within:pointer-events-auto focus-within:translate-y-0 focus-within:opacity-100",
        className,
      )}
    >
      <FeedQuickBarContent layout={layout} />
    </div>
  );
}
