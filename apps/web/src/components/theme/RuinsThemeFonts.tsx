import Head from "next/head";
import { Share_Tech_Mono, Zen_Kaku_Gothic_New } from "next/font/google";

/**
 * Ruins fonts (see the generated `--gn-font` / `--gn-font-mono`). They live in
 * this lazily loaded module so `gamenode` (the default experience) never pays
 * for them: Zen Kaku Gothic New alone is ~267 KB of render-blocking
 * `@font-face` CSS when it ships in the app entry.
 *
 * `preload: false` keeps both off the critical path: the files are requested
 * only when the Ruins font stack actually reaches them, and `display: "swap"`
 * avoids an invisible-text window while they download.
 */
const zenKakuGothicNew = Zen_Kaku_Gothic_New({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "700"],
  preload: false,
  display: "swap",
});

const shareTechMono = Share_Tech_Mono({
  subsets: ["latin"],
  weight: "400",
  preload: false,
  display: "swap",
});

/**
 * Font variables must be on `:root` (the element where the generated
 * `--gn-font` resolves); a wrapper div would not reach it.
 */
function RuinsThemeFonts() {
  return (
    <Head>
      <style
        dangerouslySetInnerHTML={{
          __html: `:root{--gn-font-zen:${zenKakuGothicNew.style.fontFamily};--gn-font-share-tech-mono:${shareTechMono.style.fontFamily}}`,
        }}
      />
    </Head>
  );
}

export default RuinsThemeFonts;
