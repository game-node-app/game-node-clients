import { ActionIcon, Text } from "@mantine/core";
import { IconMessageCircle, IconX } from "@tabler/icons-react";
import { useI18nContext, useTranslation } from "@repo/locales";
import {
  FindTranslationsRequestDto,
  type CaptureResponseDto,
} from "@repo/wrapper/server";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { useContentTranslation } from "#@/components/translation/hooks/useContentTranslation";
import {
  ContentTranslationSwap,
  ContentTranslationToggle,
} from "#@/components/translation/view/ContentTranslationToggle";
import { Modal } from "#@/util";
import { getCaptureImageUrl } from "../util/captureConstants";
import { formatViewerRelativeTime } from "./captureViewerUtils";
import {
  CaptureCommentComposer,
  CaptureCommentThread,
} from "./CaptureViewerComments";

export interface CaptureCommentsSheetProps {
  opened: boolean;
  onClose: () => void;
  capture: CaptureResponseDto;
  viewerId?: string | null;
  onReportComment?: (commentId: string) => void;
}

function CaptionRow({ capture }: { capture: CaptureResponseDto }) {
  const { language } = useI18nContext();
  const translation = useContentTranslation({
    sourceType: FindTranslationsRequestDto.sourceType.CAPTURE_CAPTION,
    sourceId: capture.id,
    content: capture.caption,
    authorId: capture.profileUserId,
  });

  return (
    <div className={"flex items-start gap-3"}>
      <UserAvatar
        userId={capture.author?.userId ?? capture.profileUserId}
        src={getCaptureImageUrl(capture.author?.avatarUrl)}
        radius={"xl"}
        size={32}
        className={"shrink-0"}
      >
        {capture.author?.username?.charAt(0).toUpperCase()}
      </UserAvatar>
      <div className={"min-w-0 flex-1"}>
        <ContentTranslationSwap translation={translation}>
          <Text
            size="sm"
            className={"whitespace-pre-wrap break-words leading-snug"}
          >
            <span className={"mr-1.5 font-semibold"}>
              {capture.author?.username}
            </span>
            {translation.content}
          </Text>
        </ContentTranslationSwap>
        <Text size="xs" c="dimmed" mt={4}>
          {formatViewerRelativeTime(capture.createdAt, language)}
        </Text>
        <ContentTranslationToggle
          translation={translation}
          className={"mt-0.5"}
        />
      </div>
    </div>
  );
}

/**
 * Comments card that slides up from the bottom (Instagram mobile style). On
 * mobile the injected `Modal` renders it as an `ion-modal` sheet with
 * breakpoints; on web it is a bottom-aligned Mantine modal. The list scrolls
 * and the composer stays pinned at the bottom.
 */
export function CaptureCommentsSheet({
  opened,
  onClose,
  capture,
  viewerId,
  onReportComment,
}: CaptureCommentsSheetProps) {
  const { t } = useTranslation();

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      dialogLabel={t("captures.viewer.commentsHeading")}
      withCloseButton={false}
      breakpoints={[0, 0.7, 1]}
      initialBreakpoint={0.7}
      expandToScroll={false}
      transitionProps={{ transition: "slide-up" }}
      radius={"xl"}
      padding={0}
      styles={{
        inner: { alignItems: "flex-end", padding: 0 },
        content: {
          maxWidth: "100%",
          width: "100%",
          borderBottomLeftRadius: 0,
          borderBottomRightRadius: 0,
        },
        body: { padding: 0 },
      }}
    >
      <div className={"flex h-[70dvh] min-h-0 flex-col"}>
        <div className={"relative shrink-0 px-4 pb-3 pt-2.5"}>
          <span
            aria-hidden
            className={"bg-line-strong mx-auto mb-2.5 block h-1 w-9 rounded-full"}
          />
          <Text
            component={"h2"}
            size="sm"
            fw={600}
            ta={"center"}
            className={"m-0"}
          >
            {t("captures.viewer.commentsHeading")}
          </Text>
          <ActionIcon
            variant={"subtle"}
            color={"gray"}
            radius={"xl"}
            size={"lg"}
            aria-label={t("actions.close")}
            onClick={onClose}
            className={"absolute right-3 top-2.5"}
          >
            <IconX size={18} aria-hidden />
          </ActionIcon>
        </div>

        <div className={"min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-1"}>
          <CaptureCommentThread
            key={capture.id}
            captureId={capture.id}
            commentsCount={capture.commentsCount}
            viewerId={viewerId}
            onReportComment={onReportComment}
            header={
              capture.caption ? <CaptionRow capture={capture} /> : undefined
            }
            emptyState={
              <div
                className={
                  "flex flex-1 flex-col items-center justify-center gap-1 px-6 py-12 text-center"
                }
              >
                <span
                  className={
                    "mb-2 grid h-12 w-12 place-items-center rounded-full bg-paper-3 text-muted"
                  }
                >
                  <IconMessageCircle size={22} aria-hidden />
                </span>
                <Text size="sm" fw={600}>
                  {t("captures.viewer.noCommentsTitle")}
                </Text>
                <Text size="sm" c="dimmed">
                  {t("captures.viewer.noCommentsHint")}
                </Text>
              </div>
            }
          />
        </div>

        <div
          className={
            "shrink-0 border-t border-line pb-[env(safe-area-inset-bottom)]"
          }
        >
          <CaptureCommentComposer
            key={capture.id}
            captureId={capture.id}
            viewerId={viewerId}
            variant={"pill"}
          />
        </div>
      </div>
    </Modal>
  );
}
