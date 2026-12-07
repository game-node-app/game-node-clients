import { GetServerSidePropsContext } from "next";
import { useRouter } from "next/router";
import { useTranslation } from "@repo/locales";
import { CapturePermalinkView } from "@repo/ui";
import { CapturesService } from "@repo/wrapper/server";
import { OpenGraph } from "@/components/general/OpenGraph";
import {
  fetchForSeo,
  plainText,
  storedUploadUrl,
} from "@/util/seo";

type SeoCapture = {
  authorName: string | null;
  gameName: string | null;
  description: string | null;
  imageUrl: string | null;
};

export const getServerSideProps = async ({
  query,
}: GetServerSidePropsContext) => {
  const captureId = query.captureId;
  const capture =
    typeof captureId === "string"
      ? await fetchForSeo(() =>
          CapturesService.capturesControllerFindOneByIdV1(captureId),
        )
      : null;
  let seoCapture: SeoCapture | null = null;
  if (capture) {
    // Spoilers stay out of link previews: the crawler has no session, so the
    // capture's own blur state is the safest signal available.
    const previewable = !capture.isSpoiler && !capture.viewerShouldBlur;
    seoCapture = {
      authorName: capture.author?.username ?? null,
      gameName: capture.game?.name ?? null,
      description: previewable ? plainText(capture.caption) || null : null,
      // Server-made JPEG (≤1200px, ≤300 KB); older captures may not have one yet.
      imageUrl: previewable ? storedUploadUrl(capture.previewImageUrl) : null,
    };
  }
  return { props: { seoCapture } };
};

/**
 * Permalink of a single capture (`/captures/:id`), the URL the viewer's Share
 * action copies. The capture itself is fetched client-side so the viewer's
 * session decides spoiler and like state.
 */
const CapturePermalinkPage = ({
  seoCapture,
}: {
  seoCapture: SeoCapture | null;
}) => {
  const { t } = useTranslation();
  const router = useRouter();
  const captureId = router.query.captureId;
  const authorName = seoCapture?.authorName;
  const gameName = seoCapture?.gameName;
  const title = gameName
    ? t("seo.capturePermalink.titleWithGame", {
        game: gameName,
        username: authorName,
      })
    : t("seo.capturePermalink.title", { username: authorName });
  const description =
    seoCapture?.description ??
    (gameName
      ? t("seo.capturePermalink.descriptionWithGame", {
          game: gameName,
          username: authorName,
        })
      : t("seo.capturePermalink.description", { username: authorName }));

  return (
    <>
      {seoCapture && authorName && (
        <OpenGraph
          title={title}
          description={description}
          imageUrl={seoCapture.imageUrl}
          imageAlt={gameName ?? authorName}
          wideImage
        />
      )}
      {router.isReady && typeof captureId === "string" && (
        <CapturePermalinkView captureId={captureId} />
      )}
    </>
  );
};

export default CapturePermalinkPage;
