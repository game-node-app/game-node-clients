import { useTranslation } from "@repo/locales";
import { useEffect, useRef, useState } from "react";
import styles from "./DesktopNight.module.css";
import { useDesktopScreens } from "./desktopAssets";
import { RollingClock } from "./RollingClock";

/**
 * Chapters of the evening. `time` matches the clock in each screen, `camera`
 * is the part of the window the stage zooms into, and `crop` replaces the
 * stage on narrow screens.
 */
const CHAPTERS = [
  {
    id: "play",
    time: [20, 47],
    window: "night-play",
    crop: "running",
    camera: { transform: "scale(1.75)", transformOrigin: "100% 9%" },
  },
  {
    id: "recap",
    time: [23, 1],
    window: "night-recap",
    crop: "recap",
    camera: { transform: "scale(1.22)", transformOrigin: "50% 50%" },
  },
  {
    id: "diary",
    time: [23, 3],
    window: "night-diary",
    crop: "diary",
    camera: { transform: "scale(1.3)", transformOrigin: "56% 43%" },
  },
  {
    id: "profile",
    time: [23, 4],
    window: "night-home",
    crop: "home-top",
    camera: { transform: "scale(1.2)", transformOrigin: "100% 0%" },
  },
] as const;

/**
 * One evening told by the app itself: the same window stays on the stage and
 * its camera moves as the chapters pass.
 */
export const DesktopNight = () => {
  const { t } = useTranslation();
  const screen = useDesktopScreens();
  const [active, setActive] = useState(0);
  const chapters = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting)
            setActive(chapters.current.indexOf(entry.target as HTMLLIElement));
        }
      },
      // Only the chapter that crosses the middle of the screen.
      { rootMargin: "-50% 0px -50% 0px" },
    );
    for (const chapter of chapters.current)
      if (chapter) observer.observe(chapter);
    return () => observer.disconnect();
  }, []);

  const [hours, minutes] = CHAPTERS[active].time;

  return (
    <section className={styles.night} aria-labelledby="desktop-night">
      <div className={styles.shell}>
        <h2 id="desktop-night" className={styles.title}>
          {t("desktop.night.title")}
        </h2>
        <div className={styles.grid}>
          <ol className={styles.chapters}>
            {CHAPTERS.map(({ id, time, crop }, index) => {
              const label = time
                .map((part) => String(part).padStart(2, "0"))
                .join(":");
              return (
                <li
                  key={id}
                  ref={(node) => {
                    chapters.current[index] = node;
                  }}
                  className={styles.chapter}
                  data-active={index === active || undefined}
                >
                  <time className={styles.time} dateTime={label}>
                    {label}
                  </time>
                  <h3 className={styles.chapterTitle}>
                    {t(`desktop.night.${id}.title`)}
                  </h3>
                  <p className={styles.chapterText}>
                    {t(`desktop.night.${id}.description`)}
                  </p>
                  <img
                    {...screen(crop)}
                    className={styles.crop}
                    alt={t(`desktop.night.${id}.alt`)}
                    loading="lazy"
                    decoding="async"
                  />
                </li>
              );
            })}
          </ol>
          <div className={styles.stageColumn}>
            <div className={styles.stage}>
              <RollingClock
                className={styles.clock}
                minutes={hours * 60 + minutes}
              />
              <div className={styles.window}>
                {CHAPTERS.map(({ id, window, camera }, index) => (
                  <img
                    key={id}
                    {...screen(window)}
                    className={styles.frame}
                    style={index === active ? camera : undefined}
                    data-active={index === active || undefined}
                    alt={index === active ? t(`desktop.night.${id}.alt`) : ""}
                    aria-hidden={index !== active}
                    loading="lazy"
                    decoding="async"
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
