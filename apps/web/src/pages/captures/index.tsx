import { Stack, Title } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { useMediaQuery } from "@mantine/hooks";
import { BackToTopButton, CapturesFeedPageView, useUserId } from "@repo/ui";
import { OpenGraph } from "@/components/general/OpenGraph";

const CapturesPage = () => {
  const { t } = useTranslation();
  const userId = useUserId();
  // Signed-in small screens use this corner for the upload button.
  const isSmall = useMediaQuery("(max-width: 47.99em)");

  return (
    <Stack className={"mx-auto w-full max-w-[1400px] gap-0 pb-10 xl:pt-6"}>
      <OpenGraph
        title={t("seo.capturesFeed.title")}
        description={t("seo.capturesFeed.description")}
      />
      {!(isSmall && userId) && <BackToTopButton />}
      <Title order={1} className={"sr-only"}>
        {t("captures.feed.title")}
      </Title>
      <CapturesFeedPageView withSidebar inlineComposer />
    </Stack>
  );
};

export default CapturesPage;
