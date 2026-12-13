import {
  getSafeSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import {
  SHARE_CARD_HEIGHT,
  SHARE_CARD_WIDTH,
  type ShareCardCover,
  type ShareCardModel,
} from "./shareCardModel";
import { readShareCardTheme, type ShareCardTheme } from "./shareCardTheme";

/** Cover request size: the card draws each cover at 286x400 CSS pixels. */
const COVER_IMAGE_SIZE = ImageSize.COVER_BIG_2X;
const PADDING = 84;
const COVER_TOP = 600;
const COVER_HEIGHT = 400;
const COVER_GAP = 27;

export interface ShareCardImage {
  /** PNG ready to share or download. */
  file: File;
  /** Data URL of the same pixels, for the modal preview. */
  dataUrl: string;
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  const r = Math.min(radius, width / 2, height / 2);

  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.arcTo(x + width, y, x + width, y + r, r);
  ctx.lineTo(x + width, y + height - r);
  ctx.arcTo(x + width, y + height, x + width - r, y + height, r);
  ctx.lineTo(x + r, y + height);
  ctx.arcTo(x, y + height, x, y + height - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function drawTextFitted(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  options: {
    size: number;
    weight: number | string;
    family: string;
    color: string;
    align?: CanvasRenderingContext2D["textAlign"];
  },
) {
  let size = options.size;
  ctx.textAlign = options.align ?? "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = options.color;

  do {
    ctx.font = `${options.weight} ${size}px ${options.family}`;
    if (ctx.measureText(text).width <= maxWidth || size <= 20) break;
    size -= 2;
  } while (size > 20);

  ctx.fillText(text, x, y);

  return size;
}

function loadCoverImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(null);
      return;
    }

    const image = new Image();
    let settled = false;
    const finish = (value: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(value);
    };
    const timer = window.setTimeout(() => finish(null), 6000);

    image.crossOrigin = "anonymous";
    image.decoding = "async";
    image.onload = () => finish(image.naturalWidth > 0 ? image : null);
    image.onerror = () => finish(null);
    image.src = getSafeSizedImageUrl(url, COVER_IMAGE_SIZE) ?? url;
  });
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement | null,
  cover: ShareCardCover,
  x: number,
  y: number,
  width: number,
  height: number,
  theme: ShareCardTheme,
  primary: boolean,
) {
  ctx.save();
  roundedRectPath(ctx, x, y, width, height, 18);
  ctx.clip();

  if (image) {
    const scale = Math.max(
      width / image.naturalWidth,
      height / image.naturalHeight,
    );
    const drawWidth = image.naturalWidth * scale;
    const drawHeight = image.naturalHeight * scale;
    ctx.drawImage(
      image,
      x + (width - drawWidth) / 2,
      y + (height - drawHeight) / 2,
      drawWidth,
      drawHeight,
    );
  } else {
    // Art that could not be read keeps the slot; no invented artwork.
    ctx.fillStyle = theme.raised;
    ctx.fillRect(x, y, width, height);
    drawTextFitted(ctx, cover.name, x + 20, y + height / 2, width - 40, {
      size: 30,
      weight: 600,
      family: theme.fontFamily,
      color: theme.dimmed,
    });
  }

  ctx.restore();

  roundedRectPath(ctx, x, y, width, height, 18);
  ctx.strokeStyle = primary ? theme.brand : theme.line;
  ctx.lineWidth = primary ? 3 : 2;
  ctx.stroke();
}

/**
 * Draws the 1080x1350 share card on a canvas with the active theme's tokens.
 * Only the values of the model are drawn: no invented figures, and covers that
 * cannot be read keep their slot instead of bringing fake art.
 */
export async function renderShareCard(
  model: ShareCardModel,
  theme: ShareCardTheme = readShareCardTheme(),
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  canvas.width = SHARE_CARD_WIDTH;
  canvas.height = SHARE_CARD_HEIGHT;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available.");

  ctx.fillStyle = theme.background;
  ctx.fillRect(0, 0, SHARE_CARD_WIDTH, SHARE_CARD_HEIGHT);

  const glow = ctx.createLinearGradient(0, 0, 0, 560);
  glow.addColorStop(0, theme.brand);
  glow.addColorStop(1, "transparent");
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, SHARE_CARD_WIDTH, 560);
  ctx.restore();

  const contentWidth = SHARE_CARD_WIDTH - PADDING * 2;

  // Wordmark and tagline.
  ctx.fillStyle = theme.brand;
  ctx.beginPath();
  ctx.arc(PADDING + 11, 112, 11, 0, Math.PI * 2);
  ctx.fill();

  drawTextFitted(ctx, "GameNode", PADDING + 34, 124, contentWidth * 0.55, {
    size: 40,
    weight: 800,
    family: theme.fontFamily,
    color: theme.text,
  });
  drawTextFitted(
    ctx,
    model.tagline,
    SHARE_CARD_WIDTH - PADDING,
    122,
    contentWidth * 0.4,
    {
      size: 24,
      weight: 500,
      family: theme.fontFamily,
      color: theme.dimmed,
      align: "right",
    },
  );

  // Identity: username with the level pill inline, as on the screen.
  const nameSize = drawTextFitted(
    ctx,
    `@${model.username}`,
    PADDING,
    300,
    contentWidth - 240,
    {
      size: 80,
      weight: 800,
      family: theme.fontFamily,
      color: theme.text,
    },
  );

  if (model.levelLabel) {
    ctx.font = `800 ${nameSize}px ${theme.fontFamily}`;
    const nameWidth = ctx.measureText(`@${model.username}`).width;
    ctx.font = `700 26px ${theme.monoFamily}`;
    const pillWidth = ctx.measureText(model.levelLabel).width + 36;
    const pillX = Math.min(
      PADDING + nameWidth + 22,
      SHARE_CARD_WIDTH - PADDING - pillWidth,
    );

    ctx.fillStyle = theme.brand;
    roundedRectPath(ctx, pillX, 268, pillWidth, 44, 22);
    ctx.fill();
    ctx.fillStyle = theme.brandInk;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(model.levelLabel, pillX + 18, 291);
    ctx.textBaseline = "alphabetic";
  }

  if (model.address) {
    drawTextFitted(ctx, model.address, PADDING, 392, contentWidth, {
      size: 26,
      weight: 500,
      family: theme.monoFamily,
      color: theme.dimmed,
    });
  }

  // Stats row.
  const statWidth = contentWidth / Math.max(model.stats.length, 1);
  model.stats.forEach((stat, index) => {
    const x = PADDING + statWidth * index;
    drawTextFitted(ctx, stat.value, x, 500, statWidth - 24, {
      size: 68,
      weight: 800,
      family: theme.fontFamily,
      color: theme.text,
    });
    drawTextFitted(ctx, stat.label, x, 540, statWidth - 24, {
      size: 24,
      weight: 500,
      family: theme.fontFamily,
      color: theme.dimmed,
    });
  });

  // Covers, centred as a shelf.
  if (model.covers.length > 0) {
    const images = await Promise.all(
      model.covers.map((cover) => loadCoverImage(cover.url)),
    );
    const count = model.covers.length;
    const coverWidth = Math.min(
      (contentWidth - COVER_GAP * (count - 1)) / count,
      320,
    );
    const shelfWidth = coverWidth * count + COVER_GAP * (count - 1);
    const startX = PADDING + (contentWidth - shelfWidth) / 2;

    model.covers.forEach((cover, index) => {
      drawCover(
        ctx,
        images[index],
        cover,
        startX + index * (coverWidth + COVER_GAP),
        COVER_TOP,
        coverWidth,
        COVER_HEIGHT,
        theme,
        index === 0,
      );
    });
  }

  // Inaugural milestone.
  if (model.milestoneLabel) {
    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = theme.success;
    roundedRectPath(ctx, PADDING, 1060, contentWidth, 104, 22);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = 0.5;
    roundedRectPath(ctx, PADDING, 1060, contentWidth, 104, 22);
    ctx.strokeStyle = theme.success;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    drawTextFitted(
      ctx,
      model.milestoneLabel,
      PADDING + 28,
      1123,
      contentWidth - (model.xpLabel ? 220 : 56),
      {
        size: 30,
        weight: 600,
        family: theme.fontFamily,
        color: theme.success,
      },
    );

    if (model.xpLabel) {
      drawTextFitted(
        ctx,
        model.xpLabel,
        SHARE_CARD_WIDTH - PADDING - 28,
        1123,
        180,
        {
          size: 28,
          weight: 700,
          family: theme.monoFamily,
          color: theme.success,
          align: "right",
        },
      );
    }
  }

  // Footer.
  drawTextFitted(ctx, model.footer, PADDING, 1268, contentWidth, {
    size: 24,
    weight: 500,
    family: theme.fontFamily,
    color: theme.dimmed,
  });

  return canvas;
}

/**
 * Renders the card once and exports both the PNG file (share/download) and a
 * data URL (preview) from the same pixels.
 */
export async function createShareCardImage(
  model: ShareCardModel,
  theme: ShareCardTheme = readShareCardTheme(),
): Promise<ShareCardImage> {
  const canvas = await renderShareCard(model, theme);
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((value) => resolve(value), "image/png");
  });

  if (!blob) throw new Error("The share card could not be encoded.");

  return {
    file: new File([blob], `gamenode-shelf-${Date.now()}.png`, {
      type: "image/png",
    }),
    dataUrl: canvas.toDataURL("image/png"),
  };
}
