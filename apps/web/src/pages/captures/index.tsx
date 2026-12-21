import { Stack, Title } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { BackToTopButton, CapturesFeedPageView } from "@repo/ui";
import { OpenGraph } from "@/components/general/OpenGraph";

const CapturesPage = () => {
  const { t } = useTranslation();

  return (
    <Stack className={"mx-auto w-full max-w-[1400px] gap-0 pt-6 pb-10"}>
      <OpenGraph
        title={t("seo.capturesFeed.title")}
        description={t("seo.capturesFeed.description")}
      />
      <BackToTopButton />
      <Title order={1} className={"sr-only"}>
        {t("captures.feed.title")}
      </Title>
      <CapturesFeedPageView withSidebar inlineComposer />
    </Stack>
  );
};

export default CapturesPage;
