// Draws preview.mp4, its first frame as preview.png, a close-up as card.png, link.png with the words
// on it, and the icons. Given a second path, also writes link.png as a video there, for posting.
// render.sh runs this.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFileSync, writeFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";

process.chdir(import.meta.dirname);

// The scene from its diagonal, with the ray in it going around once. It plays at half speed.
const SECONDS = (2 * Math.PI) / 0.7;
const FRAMES = 540;
const START = 9.45;
// Half a turn swaps a cell's two halves, and the tree's boxes with them. So over the last frames, the
// picture fades into the one from a loop earlier, which only differs in those boxes.
const FADE = 45;

const { instance } = await WebAssembly.instantiate(readFileSync(process.argv[2]), {});
const blood = instance.exports;
blood.__wasm_call_ctors?.();

// Every size is a multiple of a dot, so that video compression, which halves the colors' resolution,
// never splits one. The first crop is just outside the room, and the card's is well inside it.
const preview = scene({ width: 1200, height: 1000, dot: 4, crop: { x: 60, y: 44, width: 1080, height: 912 } });
await film("preview.mp4", preview, 25);
writeFileSync("preview.png", png(preview.width, preview.height, preview.frame(0)));
const card = scene({ width: 1740, height: 1450, dot: 5, crop: { x: 270, y: 330, width: 1200, height: 630 } });
writeFileSync("card.png", png(card.width, card.height, card.frame(0)));
// What a link on X shows: the scene off to the right, and words.png on the left.
const link = scene({ start: 13.97, width: 1080, height: 900, dot: 4, crop: { x: -396, y: 120, width: 1200, height: 630 } });
await encode("link.png", link, 1, "words.png", ["-pix_fmt", "rgb24", "-update", "1"]);
if (process.argv[3]) await film(process.argv[3], link, 14, "words.png");

function scene({ start = START, width, height, dot, crop = { x: 0, y: 0, width, height } }) {
  const view = blood.view_new(2, 7);
  blood.view_resize(view, width, height, dot);
  blood.view_show(view, 1);
  blood.view_boxes(view, 4);
  blood.view_from(view, 0, 1);
  const size = width * height * 4;
  const pixels = blood.blood_alloc(size, 16) >>> 0;

  function draw(i) {
    blood.view_move(view, start + (i / FRAMES) * SECONDS);
    blood.view_paint(view, pixels, size);
    const all = Buffer.from(blood.memory.buffer, pixels, size);
    // Black wherever the crop is bigger than the picture.
    const out = Buffer.alloc(crop.width * crop.height * 4);
    for (let at = 3; at < out.length; at += 4) out[at] = 255;
    const left = Math.max(crop.x, 0);
    const right = Math.min(crop.x + crop.width, width);
    for (let y = Math.max(crop.y, 0); y < Math.min(crop.y + crop.height, height); y++) {
      all.copy(out, ((y - crop.y) * crop.width + left - crop.x) * 4, (y * width + left) * 4, (y * width + right) * 4);
    }
    return out;
  }

  function frame(i) {
    const out = draw(i);
    const part = (i - (FRAMES - FADE)) / FADE;
    if (part <= 0) return out;
    const before = draw(i - FRAMES);
    for (let at = 0; at < out.length; at++) out[at] += Math.round((before[at] - out[at]) * part);
    return out;
  }
  return { width: crop.width, height: crop.height, frame };
}

async function film(path, scene, quality, words) {
  const { frame } = scene;
  const first = frame(0);
  const last = frame(FRAMES - 1);
  const step = Math.max(changed(first, frame(1)), changed(frame(FRAMES - 2), last));
  const seam = changed(last, first);
  if (seam > step * 1.15) throw new Error(`${path} jumps: ${seam} pixels change where it loops, and ${step} in a normal frame`);

  await encode(path, scene, FRAMES, words, [
    ..."-colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -preset veryslow -profile:v high".split(" "),
    ..."-movflags +faststart -an -f mp4 -crf".split(" "), `${quality}`,
  ], "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p");
}

// Sends frames to ffmpeg, with the picture in `words` on top if there is one.
async function encode(path, { width, height, frame }, count, words, options, filter = "null") {
  const ffmpeg = spawn(process.env.FFMPEG ?? "ffmpeg", [
    ..."-v error -y -f rawvideo -pix_fmt rgba -r 30".split(" "), "-s", `${width}x${height}`, "-i", "-",
    ...(words ? ["-i", words, "-filter_complex", `[0][1]overlay=format=gbrp,${filter}`] : ["-vf", filter]),
    ...options, path,
  ], { stdio: ["pipe", "inherit", "inherit"] });
  for (let i = 0; i < count; i++) if (!ffmpeg.stdin.write(frame(i))) await once(ffmpeg.stdin, "drain");
  ffmpeg.stdin.end();
  const [code] = await once(ffmpeg, "close");
  if (code) throw new Error(`ffmpeg failed: ${code}`);
}

function changed(a, b) {
  let count = 0;
  for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) > 4) count++;
  return count;
}

// Icons: one red blood cell, on a grid of `dots` that are each `wide` pixels.
writeFileSync("icon-16.png", icon(16, 1));
writeFileSync("icon-32.png", icon(32, 1));
// Phones round this one's corners and don't like it see-through.
writeFileSync("apple-touch-icon.png", icon(36, 5, 0.8, [0, 0, 0, 255]));

function icon(dots, wide, fill = 0.96, behind = [0, 0, 0, 0]) {
  const REDS = [[86, 11, 27], [193, 41, 63], [255, 66, 88], [255, 116, 129]];
  const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const LIGHT = [-0.48, 0.38, 0.79];
  // The same shape as in site/viewer/cell.blood, seen from above.
  const height = (x, y) => {
    const square = x * x + y * y;
    return Math.sqrt(1 - square) * (0.207 + 2.003 * square - 1.123 * square * square) * 0.5;
  };
  const SAMPLES = 4;
  const STEP = 0.01;
  const across = dots * wide;
  const out = Buffer.alloc(across * across * 4);
  for (let row = 0; row < dots; row++) {
    for (let column = 0; column < dots; column++) {
      let light = 0;
      let hits = 0;
      for (let i = 0; i < SAMPLES * SAMPLES; i++) {
        const x = (((column + ((i % SAMPLES) + 0.5) / SAMPLES) / dots) * 2 - 1) / fill;
        const y = (1 - ((row + (Math.floor(i / SAMPLES) + 0.5) / SAMPLES) / dots) * 2) / fill;
        if (x * x + y * y >= 1) continue;
        hits++;
        const slope = [(height(x + STEP, y) - height(x - STEP, y)) / (2 * STEP), (height(x, y + STEP) - height(x, y - STEP)) / (2 * STEP)];
        // Right at the edge there's nothing to measure on one side.
        if (Number.isNaN(slope[0] + slope[1])) light += 0.25;
        else light += Math.max(0, LIGHT[2] - slope[0] * LIGHT[0] - slope[1] * LIGHT[1]) / Math.hypot(slope[0], slope[1], 1);
      }
      let color = behind;
      if (hits >= (SAMPLES * SAMPLES) / 2) {
        const bright = Math.min(1, Math.max(0, (light / hits - 0.45) / 0.55));
        const pattern = (DITHER[(row % 4) * 4 + (column % 4)] + 0.5) / 16;
        color = [...REDS[Math.min(REDS.length - 1, Math.floor(bright * (REDS.length - 1) + pattern))], 255];
      }
      for (let y = 0; y < wide; y++) for (let x = 0; x < wide; x++) out.set(color, ((row * wide + y) * across + column * wide + x) * 4);
    }
  }
  return png(across, across, out);
}

function png(width, height, rgba) {
  const rows = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) rgba.copy(rows, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  const chunk = (name, data) => {
    const out = Buffer.alloc(data.length + 12);
    out.writeUInt32BE(data.length);
    out.write(name, 4);
    data.copy(out, 8);
    out.writeUInt32BE(crc32(out.subarray(4, data.length + 8)), data.length + 8);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width);
  head.writeUInt32BE(height, 4);
  head.set([8, 6], 8);
  return Buffer.concat([Buffer.from("\x89PNG\r\n\x1a\n", "latin1"), chunk("IHDR", head), chunk("IDAT", deflateSync(rows, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}
