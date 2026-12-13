import { useEffect, useEffectEvent, useState } from "react";
import { Button, Loader, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import { IconDownload, IconShare } from "@tabler/icons-react";
import { useSaveFile, useShareFile, useShareText } from "#@/context";
import { createErrorNotification, Modal } from "#@/util";
import { createShareCardImage } from "./shareCardCanvas";
import type { ShareCardImage } from "./shareCardCanvas";
import type { ShareCardModel } from "./shareCardModel";
import classes from "./ShareShelfCardModal.module.css";

export interface ShareShelfCardModalProps {
  opened: boolean;
  onClose: () => void;
  model: ShareCardModel;
  /** Text of the share sheet; already localized and built from real stats. */
  message: string;
}

type CardState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; image: ShareCardImage };

/**
 * Share sheet of the done screen: the PNG card drawn from the shelf, a preview
 * and the share/download/link actions. It is a snapshot: the card is rendered
 * when the modal opens, so later refetches cannot mix two accounts' numbers.
 */
export function ShareShelfCardModal({
  opened,
  onClose,
  model,
  message,
}: ShareShelfCardModalProps) {
  const { t } = useTranslation();
  const shareFile = useShareFile();
  const shareText = useShareText();
  const saveFile = useSaveFile();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<CardState>({ status: "loading" });
  const [sharing, setSharing] = useState(false);
  const [saving, setSaving] = useState(false);

  const renderCard = useEffectEvent(() => createShareCardImage(model));

  useEffect(() => {
    if (!opened) return;

    let cancelled = false;

    renderCard()
      .then((image) => {
        if (!cancelled) setState({ status: "ready", image });
      })
      .catch(() => {
        if (!cancelled) setState({ status: "error" });
      });

    return () => {
      cancelled = true;
      // The next opening (or retry) starts from the loader, not an old card.
      setState({ status: "loading" });
    };
  }, [opened, attempt]);

  const image = state.status === "ready" ? state.image : null;

  const download = async () => {
    if (!image) return;

    setSaving(true);
    try {
      await saveFile(image.file);
      notifications.show({ message: t("onboarding.share.saved") });
    } catch (error) {
      createErrorNotification(error as Error);
    } finally {
      setSaving(false);
    }
  };

  const share = async () => {
    if (!image) return;

    setSharing(true);
    try {
      await shareFile({
        file: image.file,
        title: t("onboarding.share.title"),
        text: message,
        url: model.url,
      });
    } catch {
      // Sharing is unavailable (or refused): the download still delivers it.
      await download();
    } finally {
      setSharing(false);
    }
  };

  const copyLink = async () => {
    if (!model.address) return;

    try {
      await navigator.clipboard.writeText(model.url);
      notifications.show({ message: t("onboarding.share.copied") });
      return;
    } catch {
      // Clipboard may be unavailable; the share sheet can still carry it.
    }

    try {
      await shareText(model.url);
    } catch {
      notifications.show({
        color: "red",
        message: t("onboarding.share.failed"),
      });
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={t("onboarding.share.title")}
      centered
      size="lg"
      radius="lg"
    >
      <div className={classes.body}>
        {state.status === "loading" ? (
          <div className={classes.previewBox} aria-busy="true">
            <Loader color="brand" size="sm" />
            <Text className={classes.hint}>
              {t("onboarding.share.generating")}
            </Text>
          </div>
        ) : state.status === "error" ? (
          <div className={classes.previewBox} role="alert">
            <Text className={classes.hint}>{t("onboarding.share.failed")}</Text>
            <Button
              variant="default"
              size="compact-sm"
              radius="md"
              onClick={() => setAttempt((current) => current + 1)}
            >
              {t("onboarding.errors.retry")}
            </Button>
          </div>
        ) : (
          <img
            className={classes.preview}
            src={state.image.dataUrl}
            alt={t("onboarding.share.previewAlt", {
              username: model.username,
            })}
          />
        )}

        <div className={classes.actions}>
          <Button
            color="brand"
            radius="md"
            size="md"
            loading={sharing}
            disabled={!image}
            leftSection={<IconShare size={16} aria-hidden />}
            onClick={() => void share()}
          >
            {t("onboarding.share.share")}
          </Button>

          <div className={classes.secondaryRow}>
            <Button
              variant="default"
              radius="md"
              size="md"
              className={classes.secondary}
              loading={saving}
              disabled={!image}
              leftSection={<IconDownload size={16} aria-hidden />}
              onClick={() => void download()}
            >
              {t("onboarding.share.download")}
            </Button>

            {model.address ? (
              <Button
                variant="subtle"
                radius="md"
                size="md"
                className={classes.secondary}
                onClick={() => void copyLink()}
              >
                {t("onboarding.share.copyLink")}
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </Modal>
  );
}
