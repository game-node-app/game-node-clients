import type { GetStaticProps } from "next";
import { DESKTOP_GITHUB_URL } from "./desktopAssets";

/** Page of the newest stable release, with every file and its SHA-256. */
export const DESKTOP_RELEASE_URL = `${DESKTOP_GITHUB_URL}/releases/latest`;

const LATEST_RELEASE_API =
  "https://api.github.com/repos/game-node-app/game-node-desktop/releases/latest";

/** The name of the AppImage has no version, so this address never changes. */
const LINUX_URL = `${DESKTOP_RELEASE_URL}/download/GameNode-Desktop-x86_64.AppImage`;

const REVALIDATE_SECONDS = 60 * 60;
const RETRY_SECONDS = 5 * 60;

export type DesktopRelease = {
  /** Without the "v"; null while GitHub does not answer. */
  version: string | null;
  windowsUrl: string;
  linuxUrl: string;
};

export type DesktopReleaseProps = { release: DesktopRelease };

/** Without an answer from GitHub, Windows visitors choose the file there. */
const FALLBACK: DesktopRelease = {
  version: null,
  windowsUrl: DESKTOP_RELEASE_URL,
  linuxUrl: LINUX_URL,
};

type GithubRelease = {
  tag_name: string;
  assets: { name: string; browser_download_url: string }[];
};

async function fetchLatestRelease(): Promise<DesktopRelease> {
  const response = await fetch(LATEST_RELEASE_API, {
    headers: { Accept: "application/vnd.github+json" },
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`GitHub answered ${response.status}`);

  const { tag_name, assets } = (await response.json()) as GithubRelease;
  const setup = assets.find(({ name }) =>
    /^GameNode-Desktop-Setup-.+\.exe$/.test(name),
  );

  return {
    version: tag_name.replace(/^v/, ""),
    windowsUrl: setup?.browser_download_url ?? DESKTOP_RELEASE_URL,
    linuxUrl: LINUX_URL,
  };
}

/** The Windows file has the version in its name, so pages ask GitHub for it. */
export const getDesktopReleaseProps: GetStaticProps<
  DesktopReleaseProps
> = async () => {
  try {
    return {
      props: { release: await fetchLatestRelease() },
      revalidate: REVALIDATE_SECONDS,
    };
  } catch (error) {
    console.error("Could not read the latest desktop release", error);
    return { props: { release: FALLBACK }, revalidate: RETRY_SECONDS };
  }
};
