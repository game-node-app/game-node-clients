import process from "node:process";
import { BlogPostService, type BlogArticleDto } from "@repo/wrapper/server";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { getServerSideProps as getBlogHomeProps } from "../../../../web/src/pages/blog/index";
import Page, {
  getServerSideProps,
} from "../../../../web/src/pages/blog/post/[postId]/index";
import { english, fallback, portuguese } from "./fixtures";
const selected = vi.hoisted(() => ({
  post: undefined as import("@repo/wrapper/server").BlogArticleDto | undefined,
}));
vi.mock("@mantine/core", () => ({
  Stack: ({ children }: import("react").PropsWithChildren) => (
    <div>{children}</div>
  ),
  Text: ({ children }: import("react").PropsWithChildren) => (
    <span>{children}</span>
  ),
}));
vi.mock("@repo/locales", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock("@repo/ui", async () => ({
  ...(await import("../../../../../packages/ui/src/components/blog/constants")),
  ...(await import(
    "../../../../../packages/ui/src/components/blog/homeSections"
  )),
  ...(await import(
    "../../../../../packages/ui/src/components/blog/hooks/queryOptions"
  )),
  useBlogPost: () => ({ data: selected.post }),
  BlogPostDetailLayout: () => null,
  BlogPostDetailView: () => null,
  BlogPostsLayout: () => null,
}));
vi.mock("next/head", () => ({
  default: ({ children }: import("react").PropsWithChildren) => <>{children}</>,
}));
vi.mock("next/router", () => ({
  useRouter: () => ({
    asPath: "/blog/post/article",
    query: { postId: "article" },
  }),
}));
afterEach(() => {
  vi.restoreAllMocks();
});

it("hydrates the carousel, the news, the reviews and the categories", async () => {
  const tag = { id: "interviews", name: "Entrevistas", articles: [] };
  const data = [{ ...portuguese, tags: [tag] } as BlogArticleDto];
  vi.spyOn(BlogPostService, "blogPostControllerTagsV1").mockResolvedValue([
    tag,
  ]);
  const list = vi
    .spyOn(BlogPostService, "blogPostControllerListV1")
    .mockResolvedValue({
      data,
      pagination: { totalItems: 1, totalPages: 1, hasNextPage: false },
    });
  const { props } = await getBlogHomeProps({
    locale: "pt-BR",
  } as import("next").GetServerSidePropsContext);

  expect(list.mock.calls).toEqual([
    ["pt-BR", undefined, 4, undefined],
    ["pt-BR", undefined, 5, 4],
    ["pt-BR", "review", 6, undefined],
    ["pt-BR", tag.id, 3, undefined],
  ]);
  expect(props.dehydratedState.queries.map(({ queryKey }) => queryKey)).toEqual(
    expect.arrayContaining([
      ["blog", "tags", "pt-BR"],
      ["blog", "posts", "pt-BR", null, 4, null],
      ["blog", "posts", "pt-BR", null, 5, 4],
      ["blog", "posts", "pt-BR", "review", 6, null],
      ["blog", "posts", "pt-BR", tag.id, 3, null],
    ]),
  );
});

it("keeps the posts in SSR when category discovery fails", async () => {
  vi.spyOn(BlogPostService, "blogPostControllerTagsV1").mockRejectedValue({
    status: 503,
  });
  const data = [english as BlogArticleDto];
  vi.spyOn(BlogPostService, "blogPostControllerListV1").mockResolvedValue({
    data,
    pagination: { totalItems: 1, totalPages: 1, hasNextPage: false },
  });
  const { props } = await getBlogHomeProps(
    {} as import("next").GetServerSidePropsContext,
  );
  expect(props.dehydratedState.queries).toMatchObject([
    {
      queryKey: ["blog", "posts", "en", null, 4, null],
      state: { data: { data } },
    },
    { queryKey: ["blog", "posts", "en", null, 5, 4] },
    { queryKey: ["blog", "posts", "en", "review", 6, null] },
  ]);
});

it("prefetches the route locale with published data for hydration", async () => {
  const one = vi
    .spyOn(BlogPostService, "blogPostControllerOneV1")
    .mockResolvedValue(
      portuguese as unknown as import("@repo/wrapper/server").BlogArticleDto,
    );
  const result = await getServerSideProps({
    params: { postId: english.id },
    locale: "pt-BR",
    res: {},
  } as unknown as import("next").GetServerSidePropsContext);
  expect(one).toHaveBeenCalledWith(english.id, "pt-BR");
  expect(result.props?.dehydratedState?.queries[0].state.data).toEqual(
    portuguese,
  );
});
it.each([404, 503])(
  "returns the real HTTP state for API %i",
  async (status) => {
    vi.spyOn(BlogPostService, "blogPostControllerOneV1").mockRejectedValue({
      status,
    });
    const res = { statusCode: 200 };
    const result = await getServerSideProps({
      params: { postId: english.id },
      locale: "en",
      res,
    } as unknown as import("next").GetServerSidePropsContext);
    if (status === 404) expect(result).toEqual({ notFound: true });
    else {
      expect(res.statusCode).toBe(503);
      expect(result).toEqual({ props: { unavailable: true } });
    }
  },
);

it("renders localized metadata and published-only alternates without JavaScript", () => {
  process.env.NEXT_PUBLIC_DOMAIN_WEBSITE = "https://gamenode.app";
  selected.post = portuguese as unknown as NonNullable<typeof selected.post>;
  let html = renderToString(<Page />);
  expect(html).toContain(portuguese.excerpt);
  expect(html).toContain(
    'rel="canonical" href="https://gamenode.app/pt-BR/blog/post/article"',
  );
  expect(html).toContain('hrefLang="pt-BR"');
  selected.post = fallback as unknown as NonNullable<typeof selected.post>;
  html = renderToString(<Page />);
  expect(html).toContain(
    'rel="canonical" href="https://gamenode.app/blog/post/article"',
  );
  expect(html).not.toContain('hrefLang="pt-BR"');
});
