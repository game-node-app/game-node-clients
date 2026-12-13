import { Center, Loader } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { ProfileService } from "@repo/wrapper/server";
import { useQuery } from "@tanstack/react-query";
import { Redirect, useLocation } from "react-router-dom";
import { AppPage } from "@/components/general/AppPage.tsx";
import { getTabAwareHref } from "@/util/getTabAwareHref";
import NotFoundPage from "./not_found";

interface Props {
  slug: string;
}

/**
 * Shared profiles use `gamenode.app/<slug>`, and Android opens every website
 * link here, so a path no screen claimed is looked up as a profile address
 * before it counts as not found.
 */
const ProfileAddressPage = ({ slug }: Props) => {
  const { t } = useTranslation();
  const { search } = useLocation();
  const profile = useQuery({
    queryKey: ["profile", "address", slug],
    queryFn: () => ProfileService.profileControllerFindOneBySlugV1(slug),
    retry: false,
  });

  if (profile.data) {
    // The query is kept so a shared `?tab=` opens that tab.
    return (
      <Redirect
        to={getTabAwareHref(`/profile/${profile.data.userId}${search}`)}
      />
    );
  }

  if (profile.isPending) {
    return (
      <AppPage title={t("navigation.profile")} withSearch={false}>
        <Center py="xl">
          <Loader />
        </Center>
      </AppPage>
    );
  }

  return <NotFoundPage />;
};

export default ProfileAddressPage;
