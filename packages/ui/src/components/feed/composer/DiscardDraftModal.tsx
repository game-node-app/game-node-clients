import { Button } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { Modal, type BaseModalProps } from "#@/util";
import { useId } from "react";

export interface DiscardDraftModalProps extends BaseModalProps {
  variant: "post" | "captures";
  captureCount?: number;
  /** The draft holds captures uploaded for it, which stay private. */
  hasUploads?: boolean;
  onConfirm: () => void;
  loading?: boolean;
}

export function DiscardDraftModal({
  opened,
  onClose,
  variant,
  captureCount = 0,
  hasUploads = false,
  onConfirm,
  loading = false,
}: DiscardDraftModalProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const bodyId = useId();

  const title =
    variant === "post"
      ? t("feed.discard.postTitle")
      : captureCount === 1
        ? t("feed.discard.captureOneTitle")
        : t("feed.discard.captureManyTitle", { count: captureCount });
  // Discarding already says the draft is lost; only the kept captures need words.
  const body =
    variant === "post" && captureCount > 0
      ? t(hasUploads ? "feed.discard.postBodyUploads" : "feed.discard.postBody")
      : null;

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      withCloseButton={false}
      padding={0}
      centered
      size={420}
      dialogLabel={title}
      classNames={{
        content: "bg-transparent shadow-none",
        body: "p-0",
      }}
    >
      <div
        role={"alertdialog"}
        aria-modal={"true"}
        aria-labelledby={titleId}
        aria-describedby={body ? bodyId : undefined}
        data-slot={"discard-draft-card"}
        data-variant={variant}
        className={
          "border-line bg-paper-1 flex w-full flex-col gap-2 rounded-2xl border p-6"
        }
      >
        <h2
          id={titleId}
          className={"text-foreground m-0 text-base font-semibold leading-6"}
          data-slot={"discard-draft-title"}
        >
          {title}
        </h2>
        {body ? (
          <p
            id={bodyId}
            className={"text-muted m-0 text-sm leading-5"}
            data-slot={"discard-draft-body"}
          >
            {body}
          </p>
        ) : null}
        <div className={"mt-4 grid grid-cols-2 gap-2"}>
          <Button
            variant={"default"}
            data-slot={"discard-draft-keep"}
            disabled={loading}
            onClick={onClose}
          >
            {t("feed.discard.keep")}
          </Button>
          <Button
            color={"red"}
            variant={"light"}
            data-slot={"discard-draft-confirm"}
            loading={loading}
            onClick={onConfirm}
          >
            {t("feed.discard.confirm")}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
