import { AppPage } from "@/components/general/AppPage";
import { useTranslation } from "@repo/locales";
import { BlogPostsLayout, BlogPostsListView, useRouter, TitleBlogIcon } from "@repo/ui";

const BlogPostsArchivePage = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const tag = router.query?.get("tag");

  return (
    <AppPage titleIcon={TitleBlogIcon} title={t("navigation.blog")}>
      <BlogPostsLayout>
        <BlogPostsListView
          tag={tag ?? undefined}
          onTagDeselect={() => {
            router.push("/blog/archive", { replace: true });
          }}
          stackProps={{
            className: "w-full !h-full min-h-dvh mb-8",
          }}
        />
      </BlogPostsLayout>
    </AppPage>
  );
};

export { BlogPostsArchivePage };
