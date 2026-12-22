import { IconPhoto, IconUser } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { CaptureDraftComposer } from "#@/components/captures/upload/CaptureUploadModal";
import { useRouter } from "#@/util";
import { useFeedComposer } from "./FeedComposerContext";
import { useFeedComposerController } from "./FeedComposerProvider";
import { PostComposer, PostComposerHeader } from "./PostComposer";
import styles from "./PostComposer.module.css";

export interface FeedQuickBarProps {
  layout: "web" | "mobile";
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

/** The composer entry of the feed; expands in place on the website. */
export function FeedQuickBar({ layout }: FeedQuickBarProps) {
  const { t } = useTranslation();
  const { mode, openPost, openCapture, requestClose } = useFeedComposer();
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

  if (layout === "mobile") {
    return (
      <div
        className={
          "border-line bg-paper-2 flex h-[60px] w-full items-center gap-2 rounded-xl border px-2"
        }
        data-slot={"feed-quickbar"}
        data-layout={"mobile"}
      >
        <QuickBarAvatar size={36} />
        <button
          type={"button"}
          className={
            "bg-nav-canvas text-muted focus-visible:ring-focus h-11 min-w-0 flex-1 truncate rounded-lg px-3.5 text-left text-sm focus-visible:outline-none focus-visible:ring-2"
          }
          data-slot={"feed-quickbar-field"}
          onClick={() => openPost()}
        >
          {internal.placeholder}
        </button>
        {!internal.fixedGame && (
          <button
            type={"button"}
            className={
              "bg-brand-tint text-[var(--gn-brand-light-text)] focus-visible:ring-focus grid h-11 w-11 shrink-0 place-items-center rounded-lg focus-visible:outline-none focus-visible:ring-2"
            }
            aria-label={t("feed.composer.capture")}
            data-slot={"feed-quickbar-capture"}
            onClick={() => openCapture()}
          >
            <IconPhoto size={20} aria-hidden />
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className={
        "border-line bg-paper-2 flex h-[68px] w-full items-center gap-2.5 rounded-xl border px-4"
      }
      data-slot={"feed-quickbar"}
      data-layout={"web"}
    >
      <QuickBarAvatar size={36} />
      <button
        type={"button"}
        className={
          "bg-nav-canvas text-muted focus-visible:ring-focus h-10 min-w-0 flex-1 truncate rounded-lg px-3.5 text-left text-sm focus-visible:outline-none focus-visible:ring-2"
        }
        data-slot={"feed-quickbar-field"}
        onClick={() => openPost()}
      >
        {internal.placeholder}
      </button>
      {!internal.fixedGame && (
        <button
          type={"button"}
          className={
            "bg-brand-tint text-[var(--gn-brand-light-text)] focus-visible:ring-focus inline-flex h-10 shrink-0 items-center gap-2 rounded-lg px-3.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2"
          }
          data-slot={"feed-quickbar-capture"}
          onClick={() => openCapture()}
        >
          <IconPhoto size={16} aria-hidden />
          {t("feed.composer.capture")}
        </button>
      )}
    </div>
  );
}
