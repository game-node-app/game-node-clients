import {
  canvasToBlob,
  getWebpFilename,
  loadCaptureImage,
} from "./captureClientOptimize";
import { isCaptureEditIdentity, type CaptureEditParams } from "./captureEdit";

/** Longest side of the live preview texture; keeps sliders at 60 fps on phones. */
export const CAPTURE_EDIT_PREVIEW_MAX = 1600;
/** Longest side of an exported edit (same cap as the client optimizer). */
const EXPORT_MAX_DIMENSION = 3840;
const EXPORT_MAX_BYTES = 24 * 1024 * 1024;
const EXPORT_QUALITY_STEPS = [0.92, 0.84, 0.74] as const;

const VERTEX_SHADER = `
attribute vec2 aPosition;
uniform float uFlipV;
varying vec2 vUv;
void main() {
  vec2 uv = aPosition * 0.5 + 0.5;
  vUv = vec2(uv.x, mix(uv.y, 1.0 - uv.y, uFlipV));
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

/**
 * One pass over the photo, all adjustments normalized to −1…1 on the CPU side.
 * Tone masks are luminance based, so shadows/highlights/whites/blacks only move
 * their own part of the histogram.
 */
const FRAGMENT_SHADER = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTexture;
uniform vec2 uTexel;
uniform float uExposure;
uniform float uContrast;
uniform float uHighlights;
uniform float uShadows;
uniform float uWhites;
uniform float uBlacks;
uniform float uTemperature;
uniform float uTint;
uniform float uVibrance;
uniform float uSaturation;
uniform float uSharpen;
uniform float uVignette;

float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

void main() {
  vec3 c = texture2D(uTexture, vUv).rgb;

  if (uSharpen > 0.0) {
    vec3 blur = (
      texture2D(uTexture, vUv + vec2(uTexel.x, 0.0)).rgb +
      texture2D(uTexture, vUv - vec2(uTexel.x, 0.0)).rgb +
      texture2D(uTexture, vUv + vec2(0.0, uTexel.y)).rgb +
      texture2D(uTexture, vUv - vec2(0.0, uTexel.y)).rgb
    ) * 0.25;
    c += (c - blur) * uSharpen * 2.0;
  }

  c *= pow(2.0, uExposure * 2.0);

  c.r *= 1.0 + uTemperature * 0.28;
  c.b *= 1.0 - uTemperature * 0.28;
  c.g *= 1.0 - uTint * 0.16;
  c.r *= 1.0 + uTint * 0.05;
  c.b *= 1.0 + uTint * 0.05;

  float l = luma(c);
  float shadowMask = 1.0 - smoothstep(0.0, 0.55, l);
  float highlightMask = smoothstep(0.45, 1.0, l);
  c += uShadows * 0.28 * shadowMask;
  c += uHighlights * 0.28 * highlightMask;
  c += uWhites * 0.22 * smoothstep(0.7, 1.0, l);
  c += uBlacks * 0.22 * (1.0 - smoothstep(0.0, 0.32, l));

  c = (c - 0.5) * (1.0 + uContrast * 0.85) + 0.5;

  float gray = luma(c);
  float sat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
  float vibranceAmount = uVibrance * (1.0 - clamp(sat * 1.6, 0.0, 1.0));
  c = mix(vec3(gray), c, 1.0 + uSaturation + vibranceAmount);

  float d = distance(vUv, vec2(0.5)) * 1.4142;
  float v = smoothstep(0.32, 1.0, d);
  if (uVignette < 0.0) {
    c *= 1.0 + uVignette * 0.9 * v;
  } else {
    c = mix(c, vec3(1.0), uVignette * 0.55 * v);
  }

  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

type Uniforms = Record<string, WebGLUniformLocation | null>;

function compile(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Could not create a shader.");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(log ?? "Could not compile the editor shader.");
  }

  return shader;
}

/** GPU renderer for one photo; call `render` whenever the params change. */
export class CaptureEditRenderer {
  private readonly gl: WebGLRenderingContext;
  private readonly program: WebGLProgram;
  private readonly texture: WebGLTexture;
  private readonly buffer: WebGLBuffer;
  private readonly uniforms: Uniforms = {};
  readonly width: number;
  readonly height: number;

  private constructor(
    private readonly canvas: HTMLCanvasElement,
    gl: WebGLRenderingContext,
    source: TexImageSource,
    width: number,
    height: number,
    flipY: boolean,
  ) {
    this.gl = gl;
    this.width = width;
    this.height = height;

    const program = gl.createProgram();
    if (!program) throw new Error("Could not create the editor program.");
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) ?? "Link failed.");
    }
    this.program = program;
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    if (!buffer) throw new Error("Could not create the editor buffer.");
    this.buffer = buffer;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const position = gl.getAttribLocation(program, "aPosition");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const texture = gl.createTexture();
    if (!texture) throw new Error("Could not create the editor texture.");
    this.texture = texture;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    // WebGL ignores UNPACK_FLIP_Y for ImageBitmap, which is already top-down.
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, flipY);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);

    for (const name of [
      "uTexture",
      "uTexel",
      "uFlipV",
      "uExposure",
      "uContrast",
      "uHighlights",
      "uShadows",
      "uWhites",
      "uBlacks",
      "uTemperature",
      "uTint",
      "uVibrance",
      "uSaturation",
      "uSharpen",
      "uVignette",
    ]) {
      this.uniforms[name] = gl.getUniformLocation(program, name);
    }
    gl.uniform1i(this.uniforms.uTexture, 0);
    // ImageBitmap ignores UNPACK_FLIP_Y, so flip the lookup instead.
    gl.uniform1f(this.uniforms.uFlipV, flipY ? 0 : 1);
    gl.uniform2f(this.uniforms.uTexel, 1 / width, 1 / height);
  }

  /** `null` when WebGL is unavailable or the photo can't be uploaded. */
  static create(
    canvas: HTMLCanvasElement,
    source: TexImageSource,
    sourceWidth: number,
    sourceHeight: number,
    maxSide: number,
  ): CaptureEditRenderer | null {
    const gl = canvas.getContext("webgl", {
      premultipliedAlpha: false,
      preserveDrawingBuffer: true,
      antialias: false,
    });
    if (!gl) return null;

    const limit = Math.min(
      maxSide,
      Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) || maxSide,
    );
    const scale = Math.min(1, limit / Math.max(sourceWidth, sourceHeight));
    const width = Math.max(1, Math.round(sourceWidth * scale));
    const height = Math.max(1, Math.round(sourceHeight * scale));

    let texSource: TexImageSource = source;
    let flipY = !(
      typeof ImageBitmap !== "undefined" && source instanceof ImageBitmap
    );
    if (scale < 1) {
      const scaled = document.createElement("canvas");
      scaled.width = width;
      scaled.height = height;
      const context = scaled.getContext("2d");
      if (!context) return null;
      context.imageSmoothingQuality = "high";
      context.drawImage(source as CanvasImageSource, 0, 0, width, height);
      texSource = scaled;
      flipY = true;
    }

    canvas.width = width;
    canvas.height = height;
    try {
      return new CaptureEditRenderer(
        canvas,
        gl,
        texSource,
        width,
        height,
        flipY,
      );
    } catch {
      return null;
    }
  }

  render(params: CaptureEditParams) {
    const { gl, uniforms } = this;
    const n = (key: keyof CaptureEditParams) => params[key] / 100;

    gl.viewport(0, 0, this.width, this.height);
    gl.uniform1f(uniforms.uExposure, n("exposure"));
    gl.uniform1f(uniforms.uContrast, n("contrast"));
    gl.uniform1f(uniforms.uHighlights, n("highlights"));
    gl.uniform1f(uniforms.uShadows, n("shadows"));
    gl.uniform1f(uniforms.uWhites, n("whites"));
    gl.uniform1f(uniforms.uBlacks, n("blacks"));
    gl.uniform1f(uniforms.uTemperature, n("temperature"));
    gl.uniform1f(uniforms.uTint, n("tint"));
    gl.uniform1f(uniforms.uVibrance, n("vibrance"));
    gl.uniform1f(uniforms.uSaturation, n("saturation"));
    gl.uniform1f(uniforms.uSharpen, n("sharpen"));
    gl.uniform1f(uniforms.uVignette, n("vignette"));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  toBlob(type: string, quality: number) {
    return canvasToBlob(this.canvas, type, quality);
  }

  dispose() {
    const { gl } = this;
    gl.deleteTexture(this.texture);
    gl.deleteBuffer(this.buffer);
    gl.deleteProgram(this.program);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}

let captureEditSupport: boolean | undefined;

/** True when this device can run the editor. Probed once per session. */
export function isCaptureEditSupported(): boolean {
  if (typeof document === "undefined") return false;
  if (captureEditSupport !== undefined) return captureEditSupport;

  try {
    const gl = document.createElement("canvas").getContext("webgl");
    captureEditSupport = gl != null;
    // Browsers cap live WebGL contexts, so release the probe right away.
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    captureEditSupport = false;
  }

  return captureEditSupport;
}

/**
 * Renders `params` over the full-size photo and encodes it as WebP (smaller
 * than the original PNG captures, so edited photos rarely hit the 25 MB limit).
 * The name keeps its base so filename-based game detection still matches.
 */
export async function exportCaptureEdit(
  file: File,
  params: CaptureEditParams,
): Promise<File> {
  if (isCaptureEditIdentity(params)) return file;

  const image = await loadCaptureImage(file);
  const canvas = document.createElement("canvas");
  let renderer: CaptureEditRenderer | null = null;

  try {
    renderer = CaptureEditRenderer.create(
      canvas,
      image.source,
      image.width,
      image.height,
      EXPORT_MAX_DIMENSION,
    );
    if (!renderer) throw new Error("WebGL is unavailable.");
    renderer.render(params);

    let blob: Blob | null = null;
    for (const quality of EXPORT_QUALITY_STEPS) {
      blob = await renderer.toBlob("image/webp", quality);
      if (blob && blob.size <= EXPORT_MAX_BYTES) break;
    }
    if (!blob) throw new Error("The browser could not encode the edit.");

    const isWebp = blob.type === "image/webp";
    const name = isWebp
      ? getWebpFilename(file.name)
      : file.name.replace(/\.[^./\\]+$/, "") + ".png";

    return new File([blob], name, {
      type: blob.type,
      lastModified: file.lastModified,
    });
  } finally {
    renderer?.dispose();
    image.dispose();
  }
}
