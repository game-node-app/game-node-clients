import { useEffect, useRef, useState } from "react";
import { VisuallyHidden } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import { IconCheck, IconCopy, IconLink } from "@tabler/icons-react";
import { useShareText } from "#@/context";
import { cn } from "#@/util";
import { formatProfileAddress } from "./doneModel";
import classes from "./CopyableAddress.module.css";

export interface CopyableAddressProps {
  url: string;
  className?: string;
}

/**
 * The public profile address as a copy action. The clipboard is the fast path;
 * when it is denied the system share sheet gets the link instead, and the
 * result is announced because the button gives no other feedback.
 */
export function CopyableAddress({ url, className }: CopyableAddressProps) {
  const { t } = useTranslation();
  const shareText = useShareText();
  const [copied, setCopied] = useState(false);
  const timer = useRef<number>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const reportCopied = () => {
    window.clearTimeout(timer.current);
    setCopied(true);
    timer.current = window.setTimeout(() => setCopied(false), 2200);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      reportCopied();
      notifications.show({ message: t("onboarding.share.copied") });
      return;
    } catch {
      // Clipboard may be unavailable; the share sheet still carries the link.
    }

    try {
      await shareText(url);
    } catch {
      notifications.show({
        color: "red",
        message: t("onboarding.share.failed"),
      });
    }
  };

  return (
    <>
      <button
        type="button"
        className={cn(classes.address, className)}
        aria-label={t("onboarding.done.copyAddress")}
        onClick={() => void copy()}
      >
        <IconLink size={15} aria-hidden />
        <span className={classes.text}>{formatProfileAddress(url)}</span>
        <span className={classes.action} aria-hidden="true">
          {copied ? (
            <IconCheck size={14} stroke={2.4} />
          ) : (
            <IconCopy size={14} />
          )}
          {copied
            ? t("onboarding.share.copied")
            : t("onboarding.share.copyLink")}
        </span>
      </button>

      <VisuallyHidden>
        <span role="status" aria-live="polite">
          {copied ? t("onboarding.share.copied") : ""}
        </span>
      </VisuallyHidden>
    </>
  );
}
