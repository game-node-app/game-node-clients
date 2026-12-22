import { useRef, useState } from "react";
import {
  Button,
  Divider,
  Flex,
  Group,
  NumberInput,
  SegmentedControl,
  Stack,
  Switch,
  Text,
  Textarea,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import type {
  CaptureResponseDto,
  UpdateCaptureDto,
} from "@repo/wrapper/server";
import { Modal, type BaseModalProps } from "#@/util";
import { CaptureMomentChip } from "../primitives";
import { useUpdateCaptureMutation } from "../hooks";
import { CaptureUsageWarningModal } from "../warnings";
import {
  CAPTURE_MAX_CAPTION_LENGTH,
  CAPTURE_MOMENTS,
  type CaptureMomentValue,
  type CaptureVisibilityValue,
} from "../util/captureConstants";

export interface CaptureEditModalProps extends BaseModalProps {
  capture: CaptureResponseDto | null;
}

/**
 * Owner edit surface for one capture. Keeps the same metadata as the upload
 * flow: caption, moments, spoiler rules and visibility. The crop/cover actions
 * stay in the viewer highlight panel.
 */
export function CaptureEditModal({
  opened,
  onClose,
  capture,
}: CaptureEditModalProps) {
  const { t } = useTranslation();

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={t("captures.common.edit")}
      size={"lg"}
      centered
      padding={"md"}
    >
      {capture && (
        <CaptureEditForm
          key={`${capture.id}-${capture.updatedAt}`}
          capture={capture}
          onClose={onClose}
        />
      )}
    </Modal>
  );
}

interface CaptureEditFormProps {
  capture: CaptureResponseDto;
  onClose: () => void;
}

function CaptureEditForm({ capture, onClose }: CaptureEditFormProps) {
  const { t } = useTranslation();
  const updateCaptureMutation = useUpdateCaptureMutation();
  const [caption, setCaption] = useState(capture.caption ?? "");
  const [moments, setMoments] = useState<CaptureMomentValue[]>([
    ...capture.moments,
  ]);
  const [isSpoiler, setIsSpoiler] = useState(capture.isSpoiler);
  const [thresholdHours, setThresholdHours] = useState<number | string>(
    capture.spoilerThresholdMinutes != null
      ? Math.round((capture.spoilerThresholdMinutes / 60) * 10) / 10
      : "",
  );
  const [visibility, setVisibility] = useState<CaptureVisibilityValue>(
    capture.visibility as CaptureVisibilityValue,
  );
  const [pendingWarningUpdate, setPendingWarningUpdate] =
    useState<UpdateCaptureDto | null>(null);
  const warningConfirmRef = useRef(false);

  const toggleMoment = (moment: CaptureMomentValue) => {
    setMoments((previous) =>
      previous.includes(moment)
        ? previous.filter((entry) => entry !== moment)
        : [...previous, moment],
    );
  };

  const buildUpdate = (): UpdateCaptureDto => {
    const numericThreshold =
      typeof thresholdHours === "number"
        ? thresholdHours
        : Number(thresholdHours);
    const spoilerThresholdMinutes =
      isSpoiler && Number.isFinite(numericThreshold) && numericThreshold > 0
        ? Math.round(numericThreshold * 60)
        : null;

    return {
      caption: caption.trim() || null,
      moments,
      isSpoiler,
      spoilerThresholdMinutes,
      visibility: visibility as UpdateCaptureDto.visibility,
    };
  };

  const submitUpdate = (
    update: UpdateCaptureDto,
    options?: { onSettled?: () => void },
  ) => {
    updateCaptureMutation.mutate(
      { captureId: capture.id, update },
      {
        onSuccess: () => {
          notifications.show({
            message: t("captures.common.saved"),
          });
          onClose();
        },
        onSettled: options?.onSettled,
      },
    );
  };

  const save = () => {
    const update = buildUpdate();
    const targetVisibility = update.visibility;
    const hasUsage =
      (capture.reviewUsages?.length ?? 0) > 0 ||
      (capture.postUsages?.length ?? 0) > 0;

    if (
      hasUsage &&
      (targetVisibility === "private" || targetVisibility === "followers")
    ) {
      setPendingWarningUpdate(update);
      return;
    }

    submitUpdate(update);
  };

  const confirmWarning = () => {
    if (warningConfirmRef.current || updateCaptureMutation.isPending) return;
    const update = pendingWarningUpdate;
    if (!update) return;

    warningConfirmRef.current = true;
    setPendingWarningUpdate(null);
    submitUpdate(update, {
      onSettled: () => {
        warningConfirmRef.current = false;
      },
    });
  };

  return (
    <Stack gap={"md"}>
      <div>
        <Textarea
          value={caption}
          onChange={(event) => setCaption(event.currentTarget.value)}
          placeholder={t("captures.upload.captionPlaceholder")}
          aria-label={t("captures.upload.captionPlaceholder")}
          maxLength={CAPTURE_MAX_CAPTION_LENGTH}
          autosize
          minRows={3}
          maxRows={6}
        />
        <Text size="xs" c="dimmed" ta={"end"} mt={4}>
          {caption.length} / {CAPTURE_MAX_CAPTION_LENGTH}
        </Text>
      </div>

      <div>
        <Text size="sm" fw={600} mb={"xs"}>
          {t("captures.viewer.momentsSection")}
        </Text>
        <Flex gap={"xs"} wrap={"wrap"}>
          {CAPTURE_MOMENTS.map((moment) => (
            <CaptureMomentChip
              key={moment}
              moment={moment}
              active={moments.includes(moment)}
              size={"xs"}
              onClick={() => toggleMoment(moment)}
            />
          ))}
        </Flex>
      </div>

      <Divider />

      <Stack gap={"sm"}>
        <Switch
          checked={isSpoiler}
          onChange={(event) => setIsSpoiler(event.currentTarget.checked)}
          label={t("captures.upload.containsSpoiler")}
          description={t("captures.upload.spoilerDescription", {
            hours:
              typeof thresholdHours === "number"
                ? thresholdHours
                : Number(thresholdHours) || 0,
          })}
        />

        {isSpoiler && (
          <NumberInput
            label={t("captures.upload.spoilerThresholdHours")}
            value={thresholdHours}
            onChange={setThresholdHours}
            min={0}
            max={999}
            step={1}
            suffix={" h"}
            decimalScale={1}
          />
        )}
      </Stack>

      <div>
        <Text size="sm" fw={600} mb={"xs"}>
          {t("captures.visibility.label")}
        </Text>
        <SegmentedControl
          fullWidth
          value={visibility}
          onChange={(value) => setVisibility(value as CaptureVisibilityValue)}
          data={[
            {
              value: "public",
              label: t("captures.visibility.public"),
            },
            {
              value: "followers",
              label: t("captures.visibility.followers"),
            },
            {
              value: "private",
              label: t("captures.visibility.private"),
            },
          ]}
        />
      </div>

      <Group justify={"flex-end"} gap={"sm"} mt={"xs"}>
        <Button variant={"default"} onClick={onClose}>
          {t("captures.common.cancel")}
        </Button>
        <Button
          color={"brand"}
          onClick={save}
          loading={updateCaptureMutation.isPending}
        >
          {t("captures.common.save")}
        </Button>
      </Group>

      <CaptureUsageWarningModal
        opened={pendingWarningUpdate !== null}
        onClose={() => setPendingWarningUpdate(null)}
        action={
          pendingWarningUpdate?.visibility === "followers"
            ? "followers"
            : "private"
        }
        gameName={
          capture.reviewUsages?.[0]?.gameName ??
          capture.postUsages?.[0]?.gameName
        }
        captures={[capture]}
        onConfirm={confirmWarning}
        loading={updateCaptureMutation.isPending}
      />
    </Stack>
  );
}
