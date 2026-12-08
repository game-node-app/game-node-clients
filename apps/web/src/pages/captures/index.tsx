import { Stack, Title } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { BackToTopButton, CapturesFeedPageView } from "@repo/ui";
import { OpenGraph } from "@/components/general/OpenGraph";

const CapturesPage = () => {
  const { t } = useTranslation();

  return (
    <Stack className={"mx-auto w-full max-w-3xl gap-5 pt-4 pb-10"}>
      <OpenGraph
        title={t("seo.capturesFeed.title")}
        description={t("seo.capturesFeed.description")}
      />
      <BackToTopButton />
      <Title
        order={1}
        className={"text-foreground text-xl font-semibold sm:text-2xl"}
      >
        {t("captures.feed.title")}
      </Title>
      <CapturesFeedPageView />
    </Stack>
  );
};

export default CapturesPage;
