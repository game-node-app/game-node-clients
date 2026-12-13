import type { GetServerSidePropsContext } from "next";
import { ProfilePageView } from "@/components/profile/ProfilePageView";
import {
  getProfilePropsBySlug,
  type ProfilePageProps,
} from "@/util/profilePage";

/**
 * Public profile address (`gamenode.app/<slug>`). Static routes, locale
 * prefixes and public files keep their own route ahead of this page; only a
 * real, stored address renders a profile.
 */
export async function getServerSideProps(ctx: GetServerSidePropsContext) {
  return getProfilePropsBySlug(ctx, ctx.query.slug as string | undefined);
}

const ProfileAddressPage = ({ userId, seoProfile }: ProfilePageProps) => (
  <ProfilePageView userId={userId} seoProfile={seoProfile} />
);

export default ProfileAddressPage;
