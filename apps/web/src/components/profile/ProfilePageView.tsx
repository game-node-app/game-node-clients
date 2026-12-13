import { Box } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { ProfileViewContent } from "@repo/ui";
import { OpenGraph } from "@/components/general/OpenGraph";
import { profileCanonicalPath, type SeoProfile } from "@/util/seo";

interface Props {
  userId: string;
  seoProfile: SeoProfile | null;
}

/**
 * Body of both profile routes: the public address (`/:slug`) and
 * `/profile/:id` render the same view and the same metadata. The page links to
 * its single canonical URL, which is the public address when the profile has
 * one.
 */
export function ProfilePageView({ userId, seoProfile }: Props) {
  const { t } = useTranslation();

  return (
    <Box className={"w-full h-full mt-3 mb-8"}>
      {seoProfile && (
        <OpenGraph
          type="profile"
          title={t("seo.profile.title", { username: seoProfile.username })}
          description={
            seoProfile.bio ||
            t("seo.profile.description", { username: seoProfile.username })
          }
          imageUrl={seoProfile.imageUrl}
          imageAlt={seoProfile.username}
          wideImage={seoProfile.wideImage}
          canonicalPath={profileCanonicalPath(seoProfile)}
          jsonLd={{
            "@context": "https://schema.org",
            "@type": "ProfilePage",
            mainEntity: {
              "@type": "Person",
              name: seoProfile.username,
              identifier: seoProfile.userId,
              ...(seoProfile.bio ? { description: seoProfile.bio } : {}),
              ...(seoProfile.imageUrl ? { image: seoProfile.imageUrl } : {}),
            },
          }}
        />
      )}
      <ProfileViewContent key={userId} userId={userId} />
    </Box>
  );
}
