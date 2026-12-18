export type RedactionStyle = "black" | "blur" | "pixelate";

/** A rectangle in image pixels, with the effect that covers it. */
export type Redaction = {
  x: number;
  y: number;
  width: number;
  height: number;
  style: RedactionStyle;
  /** 1 (light) to 10 (heavy). Ignored for black boxes. */
  strength: number;
};

/**
 * Replaces each pixel along every line with the average of its neighbours within `radius`.
 * `step` is the distance in the array between neighbouring pixels on a line, and `lineStep`
 * the distance between the starts of two lines, so the same loop serves rows and columns.
 */
function blurLines(
  source: Uint8ClampedArray,
  target: Uint8ClampedArray,
  length: number,
  lines: number,
  radius: number,
  step: number,
  lineStep: number,
): void {
  const r = Math.min(radius, length - 1);
  const size = 2 * r + 1;
  const last = length - 1;
  for (let line = 0; line < lines; line++) {
    const start = line * lineStep;
    for (let channel = 0; channel < 4; channel++) {
      const at = start + channel;
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += source[at + Math.min(Math.max(i, 0), last) * step];
      for (let i = 0; i < length; i++) {
        target[at + i * step] = sum / size;
        sum += source[at + Math.min(i + r + 1, last) * step] - source[at + Math.max(i - r, 0) * step];
      }
    }
  }
}

/** One box-blur pass over RGBA pixels, in place. Three passes look like a Gaussian blur. */
export function boxBlur(data: Uint8ClampedArray, width: number, height: number, radius: number): void {
  if (radius < 1 || width < 1 || height < 1) return;
  const scratch = new Uint8ClampedArray(data.length);
  blurLines(data, scratch, width, height, radius, 4, width * 4);
  blurLines(scratch, data, height, width, radius, width * 4, 4);
}

/** Replaces every `block` × `block` square of RGBA pixels with its average colour, in place. */
export function pixelate(data: Uint8ClampedArray, width: number, height: number, block: number): void {
  const size = Math.max(1, Math.floor(block));
  for (let top = 0; top < height; top += size) {
    for (let left = 0; left < width; left += size) {
      const right = Math.min(left + size, width);
      const bottom = Math.min(top + size, height);
      const sum = [0, 0, 0, 0];
      for (let y = top; y < bottom; y++) {
        for (let x = left; x < right; x++) {
          const i = (y * width + x) * 4;
          sum[0] += data[i];
          sum[1] += data[i + 1];
          sum[2] += data[i + 2];
          sum[3] += data[i + 3];
        }
      }
      const count = (right - left) * (bottom - top);
      for (let y = top; y < bottom; y++) {
        for (let x = left; x < right; x++) {
          const i = (y * width + x) * 4;
          data[i] = sum[0] / count;
          data[i + 1] = sum[1] / count;
          data[i + 2] = sum[2] / count;
          data[i + 3] = sum[3] / count;
        }
      }
    }
  }
}

/**
 * Screenshots from high-density displays have two or three image pixels per on-screen pixel,
 * so effects are scaled up with the image to hide text equally well.
 */
export function effectScale(imageWidth: number): number {
  return Math.min(3, Math.max(1, imageWidth / 1280));
}

/** Permanently replaces the pixels inside the rectangle. Nothing of the original is kept. */
export function applyRedaction(context: CanvasRenderingContext2D, box: Redaction, scale: number): void {
  const x = Math.round(box.x);
  const y = Math.round(box.y);
  const width = Math.round(box.width);
  const height = Math.round(box.height);
  if (width < 1 || height < 1) return;

  if (box.style === "black") {
    context.fillStyle = "#000000";
    context.fillRect(x, y, width, height);
    return;
  }

  const image = context.getImageData(x, y, width, height);
  if (box.style === "pixelate") {
    pixelate(image.data, width, height, Math.round((6 + box.strength * 3) * scale));
  } else {
    const radius = Math.round((4 + box.strength * 2.5) * scale);
    for (let pass = 0; pass < 3; pass++) boxBlur(image.data, width, height, radius);
  }
  context.putImageData(image, x, y);
}
