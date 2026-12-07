import { useState } from "react";
import { Button, Group, Stack, Text, Textarea } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import type { CaptureResponseDto } from "@repo/wrapper/server";
import { ReportCaptureDto } from "@repo/wrapper/server";
import {
  IconAlertTriangle,
  IconDots,
  IconEyeOff,
  IconShield,
  IconUserX,
} from "@tabler/icons-react";
import { Modal, cn, type BaseModalProps } from "#@/util";
import { useReportCaptureMutation } from "../hooks";

export interface CaptureReportModalProps extends BaseModalProps {
  capture: CaptureResponseDto | null;
}

type CaptureReportCategory = ReportCaptureDto.category;

const REPORT_CATEGORIES: Array<{
  value: CaptureReportCategory;
  icon: typeof IconAlertTriangle;
  /** The generated enum values are the canonical category names. */
  fallbackLabel: string;
}> = [
  {
    value: ReportCaptureDto.category.SPAM,
    icon: IconAlertTriangle,
    fallbackLabel: "Spam",
  },
  {
    value: ReportCaptureDto.category.SPOILER,
    icon: IconEyeOff,
    fallbackLabel: "Spoiler",
  },
  {
    value: ReportCaptureDto.category.SENSITIVE,
    icon: IconShield,
    fallbackLabel: "Sensitive",
  },
  {
    value: ReportCaptureDto.category.PERSONAL,
    icon: IconUserX,
    fallbackLabel: "Personal",
  },
  {
    value: ReportCaptureDto.category.OTHER,
    icon: IconDots,
    fallbackLabel: "Other",
  },
];

/**
 * Visitor report modal opened from the viewer's `Report` action. The API
 * accepts an optional reason, so the form stays short and submits in one tap.
 */
export function CaptureReportModal({
  opened,
  onClose,
  capture,
}: CaptureReportModalProps) {
  const { t } = useTranslation();

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={t("captures.viewer.report")}
      size={"md"}
      centered
      padding={"md"}
    >
      {capture && (
        <CaptureReportForm
          key={capture.id}
          capture={capture}
          onClose={onClose}
        />
      )}
    </Modal>
  );
}

interface CaptureReportFormProps {
  capture: CaptureResponseDto;
  onClose: () => void;
}

function CaptureReportForm({ capture, onClose }: CaptureReportFormProps) {
  const { t } = useTranslation();
  const reportMutation = useReportCaptureMutation();
  const [category, setCategory] = useState<CaptureReportCategory>(
    ReportCaptureDto.category.SPAM,
  );
  const [reason, setReason] = useState("");

  const labelFor = (entry: (typeof REPORT_CATEGORIES)[number]) =>
    entry.value === ReportCaptureDto.category.SPOILER
      ? t("captures.viewer.spoilerLabel")
      : entry.fallbackLabel;

  const submit = () => {
    reportMutation.mutate(
      {
        captureId: capture.id,
        report: {
          category,
          reason: reason.trim() || undefined,
        },
      },
      {
        onSuccess: () => {
          notifications.show({
            message: t("captures.viewer.reportSubmitted"),
          });
          onClose();
        },
      },
    );
  };

  return (
    <Stack gap={"md"}>
      <Text size="sm" fw={600}>
        {t("reports.labels.category")}
      </Text>

      <Group
        gap={"xs"}
        role={"radiogroup"}
        aria-label={t("reports.labels.category")}
      >
        {REPORT_CATEGORIES.map((entry) => {
          const Icon = entry.icon;
          const active = category === entry.value;

          return (
            <button
              key={entry.value}
              type={"button"}
              role={"radio"}
              aria-checked={active}
              onClick={() => setCategory(entry.value)}
              className={cn(
                "focus-visible:ring-focus inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2",
                active
                  ? "border-brand bg-brand/10 text-brand-4 font-semibold"
                  : "border-line bg-paper-2 text-muted hover:border-line-strong hover:text-foreground",
              )}
            >
              <Icon size={14} aria-hidden />
              {labelFor(entry)}
            </button>
          );
        })}
      </Group>

      <Textarea
        label={t("reports.labels.reason")}
        description={t("reports.descriptions.reason")}
        value={reason}
        onChange={(event) => setReason(event.currentTarget.value)}
        minRows={3}
        maxRows={6}
        autosize
        maxLength={500}
      />

      <Text size="xs" c="dimmed">
        {t("reports.descriptions.privacy")}
      </Text>

      <Group justify={"flex-end"} gap={"sm"}>
        <Button variant={"default"} onClick={onClose}>
          {t("captures.common.cancel")}
        </Button>
        <Button
          color={"red"}
          onClick={submit}
          loading={reportMutation.isPending}
        >
          {t("reports.buttons.submit")}
        </Button>
      </Group>
    </Stack>
  );
}
