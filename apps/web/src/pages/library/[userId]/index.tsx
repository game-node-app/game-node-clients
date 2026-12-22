import { Box } from "@mantine/core";
import { LibraryScreen, useUserProfile } from "@repo/ui";
import { useRouter } from "next/router";
import { useTranslation } from "@repo/locales";
import { ProfileOpenGraph } from "@/components/general/ProfileOpenGraph";
import { getSeoProfileProps, SeoProfileProps } from "@/util/seo";
import { PageSkeleton } from "@repo/ui";

export const getServerSideProps = getSeoProfileProps();

const Index = ({ seoProfile }: SeoProfileProps) => {
  const { t } = useTranslation();
  const router = useRouter();
  const { userId } = router.query;
  useUserProfile(userId as string);

  if (!userId) return <PageSkeleton />;

  return (
    <Box className="w-full min-w-0">
      <ProfileOpenGraph
        profile={seoProfile}
        title={t("seo.library.title", { username: seoProfile?.username })}
        description={t("seo.library.description", {
          username: seoProfile?.username,
        })}
      />
      <LibraryScreen ownerId={userId as string} />
    </Box>
  );
};

export default Index;
