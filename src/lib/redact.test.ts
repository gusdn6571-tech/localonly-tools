import assert from "node:assert/strict";
import { test } from "node:test";
import { boxBlur, effectScale, pixelate } from "./redact.ts";

/** A width × height RGBA image where every channel of a pixel holds `value(x, y)`. */
function image(width: number, height: number, value: (x: number, y: number) => number): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) data.fill(value(x, y), (y * width + x) * 4, (y * width + x) * 4 + 4);
  }
  return data;
}

const red = (data: Uint8ClampedArray, width: number, x: number, y: number) => data[(y * width + x) * 4];

test("blur leaves a flat colour unchanged", () => {
  const data = image(9, 7, () => 120);
  boxBlur(data, 9, 7, 3);
  assert.ok(data.every((v) => v === 120));
});

test("blur spreads a single bright pixel evenly over its neighbourhood", () => {
  const data = image(11, 11, (x, y) => (x === 5 && y === 5 ? 255 : 0));
  boxBlur(data, 11, 11, 1);
  // A 3 × 3 box: the pixel's value is shared between nine cells.
  for (const [x, y] of [[4, 4], [5, 5], [6, 6], [4, 6]]) assert.equal(red(data, 11, x, y), Math.round(255 / 9));
  assert.equal(red(data, 11, 7, 5), 0);
  assert.equal(red(data, 11, 5, 2), 0);
});

test("blur removes a hard edge and copes with a radius larger than the region", () => {
  const data = image(8, 2, (x) => (x < 4 ? 0 : 200));
  boxBlur(data, 8, 2, 50);
  const values = new Set(Array.from({ length: 8 }, (_, x) => red(data, 8, x, 0)));
  assert.ok([...values].every((v) => v > 0 && v < 200), "no original extreme survives");
});

test("pixelate fills each block with its average, including partial blocks at the edges", () => {
  const data = image(5, 2, (x) => x * 10);
  pixelate(data, 5, 2, 2);
  assert.deepEqual(
    Array.from({ length: 5 }, (_, x) => red(data, 5, x, 0)),
    [5, 5, 25, 25, 40],
  );
  assert.equal(red(data, 5, 0, 1), 5);
});

test("effects scale with image width between 1x and 3x", () => {
  assert.equal(effectScale(800), 1);
  assert.equal(effectScale(2560), 2);
  assert.equal(effectScale(9000), 3);
});
