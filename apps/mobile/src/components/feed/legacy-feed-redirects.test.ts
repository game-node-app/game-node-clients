import { describe, expect, it } from "vitest";
import { getServerSideProps as getCapturesRedirect } from "../../../../web/src/pages/captures/index";
import { getServerSideProps as getPostsRedirect } from "../../../../web/src/pages/posts/index";
import { getExploreLegacyRedirectDestination } from "../../../../web/src/components/explore/utils";

const POST_ID = "11111111-1111-4111-8111-111111111111";

function redirectOf(result: Awaited<ReturnType<typeof getCapturesRedirect>>) {
  expect("redirect" in result).toBe(true);
  if (!("redirect" in result)) throw new Error("expected a redirect");
  return result.redirect as { destination: string; permanent: boolean };
}

describe("legacy feed redirects (/captures and /posts)", () => {
  it.each([
    ["captures", getCapturesRedirect, "/explore"],
    ["posts", getPostsRedirect, "/explore"],
  ] as const)(
    "redirects /%s temporarily to /explore keeping postId",
    async (_name, getServerSideProps, base) => {
      const redirect = redirectOf(
        await getServerSideProps({
          query: { postId: POST_ID },
          locale: "en",
          resolvedUrl: `/x?postId=${POST_ID}`,
        } as never),
      );

      expect(redirect).toEqual({
        destination: `${base}?postId=${POST_ID}`,
        permanent: false,
      });
    },
  );

  it.each([
    ["captures", getCapturesRedirect],
    ["posts", getPostsRedirect],
  ] as const)(
    "keeps only postId and the locale for /%s",
    async (_name, getServerSideProps) => {
      const redirect = redirectOf(
        await getServerSideProps({
          query: {
            postId: POST_ID,
            utm_source: "share",
            tab: "following",
          },
          locale: "pt-BR",
          resolvedUrl: `/pt-BR/x?postId=${POST_ID}&utm_source=share&tab=following`,
        } as never),
      );

      expect(redirect).toEqual({
        destination: `/pt-BR/explore?postId=${POST_ID}`,
        permanent: false,
      });
    },
  );

  it.each([
    ["captures", getCapturesRedirect],
    ["posts", getPostsRedirect],
  ] as const)(
    "redirects /%s without postId to /explore without a query",
    async (_name, getServerSideProps) => {
      const redirect = redirectOf(
        await getServerSideProps({
          query: { utm_source: "share" },
          locale: "en",
          resolvedUrl: "/x?utm_source=share",
        } as never),
      );

      expect(redirect.destination).toBe("/explore");
      expect(redirect.permanent).toBe(false);
    },
  );

  it("does not redirect /explore?postId= back to /explore/games (no loop)", async () => {
    const destination = "/explore?postId=" + POST_ID;
    const { pathname, searchParams } = new URL(destination, "https://gamenode.app");
    const query = Object.fromEntries(searchParams);

    expect(pathname).toBe("/explore");
    expect(query).toEqual({ postId: POST_ID });
    expect(getExploreLegacyRedirectDestination(query, { locale: "en" })).toBeNull();
    expect(
      getExploreLegacyRedirectDestination(query, { locale: "pt-BR" }),
    ).toBeNull();
  });

  it("keeps sending legacy filter queries to /explore/games with the locale", () => {
    expect(
      getExploreLegacyRedirectDestination(
        { genres: "4,5", period: "week" },
        { locale: "pt-BR", resolvedUrl: "/explore?genres=4,5&period=week" },
      ),
    ).toBe("/pt-BR/explore/games?genres=4,5&period=week");
    expect(
      getExploreLegacyRedirectDestination(
        { view: "ranking" },
        { locale: "en", resolvedUrl: "/explore?view=ranking" },
      ),
    ).toBe("/explore/games?view=ranking");
  });
});
