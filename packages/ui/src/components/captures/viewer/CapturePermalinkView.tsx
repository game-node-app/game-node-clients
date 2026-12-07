import { useState } from "react";
import { Button, Center, Loader, Stack, Text, Title } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { useRouter } from "#@/util";
import { useCapture } from "../hooks";
import { CaptureViewerModal } from "./CaptureViewerModal";

export interface CapturePermalinkViewProps {
  captureId: string;
}

/**
 * Single-capture page behind the viewer's Share action (`/captures/:id`).
 *
 * It opens the same viewer the galleries use on the shared capture, so likes,
 * comments, spoiler gates and the owner actions all keep working. Closing the
 * viewer opens the author's captures page.
 */
export function CapturePermalinkView({ captureId }: CapturePermalinkViewProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const captureQuery = useCapture(captureId);
  // Mobile keeps this page mounted after navigating away, so the viewer must
  // close itself instead of staying presented over the next page.
  const [closed, setClosed] = useState(false);

  if (captureQuery.isError) {
    return (
      <Center mih={"60dvh"} px={"md"}>
        <Stack gap={"xs"} align={"center"} maw={420}>
          <Title order={2} size={"h4"} className={"text-center"}>
            {t("captures.permalink.unavailableTitle")}
          </Title>
          <Text c={"dimmed"} className={"text-center"}>
            {t("captures.permalink.unavailableMessage")}
          </Text>
          <Button mt={"sm"} onClick={() => void router.push("/captures")}>
            {t("captures.permalink.backToCaptures")}
          </Button>
        </Stack>
      </Center>
    );
  }

  const capture = captureQuery.data;

  if (!capture) {
    return (
      <Center mih={"60dvh"}>
        <Loader size={"sm"} aria-label={t("captures.common.loading")} />
      </Center>
    );
  }

  return (
    <CaptureViewerModal
      opened={!closed}
      captures={[capture]}
      onClose={() => {
        setClosed(true);
        void router.push(
          `/profile/${encodeURIComponent(
            capture.author?.userId ?? capture.profileUserId,
          )}/captures`,
        );
      }}
    />
  );
}
