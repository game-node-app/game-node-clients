import Head from "next/head";
import { Inter, Open_Sans } from "next/font/google";

/**
 * Xbox falls back to Open Sans (then Inter) after Segoe UI (see the generated `--gn-font`). It
 * lives in this lazily loaded module so the default experience never pays for
 * it; `preload: false` keeps it off the critical path even on Xbox pages, where
 * a theme's font stack requests it only when it reaches Inter.
 */
const inter = Inter({
  subsets: ["latin"],
  preload: false,
  display: "swap",
});

const openSans = Open_Sans({
  subsets: ["latin"],
  preload: false,
  display: "swap",
});

/**
 * Font variables must be on `:root` (the element where the generated
 * `--gn-font` resolves); a wrapper div would not reach it.
 */
function XboxThemeFonts() {
  return (
    <Head>
      <style
        dangerouslySetInnerHTML={{
          __html: `:root{--gn-font-inter:${inter.style.fontFamily};--gn-font-open-sans:${openSans.style.fontFamily}}`,
        }}
      />
    </Head>
  );
}

export default XboxThemeFonts;
