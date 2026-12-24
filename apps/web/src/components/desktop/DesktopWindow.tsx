import { useDesktopScreens } from "./desktopAssets";
import styles from "./DesktopWindow.module.css";

type Props = {
  alt: string;
  /** Layout width of the window, for the browser to pick a file. */
  sizes: string;
  /** The window is in the first screen of the page. */
  priority?: boolean;
  className?: string;
};

/** The app's window with the library open. The app draws its own title bar. */
export const DesktopWindow = ({ alt, sizes, priority, className }: Props) => {
  const screen = useDesktopScreens();
  const large = screen("library");
  const small = screen("library-1080");

  return (
    <img
      {...large}
      className={[styles.window, className].filter(Boolean).join(" ")}
      srcSet={`${small.src} ${small.width}w, ${large.src} ${large.width}w`}
      sizes={sizes}
      alt={alt}
      loading={priority ? undefined : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
    />
  );
};
