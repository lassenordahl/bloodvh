// Everything on the canvas is drawn by site/viewer, in Blood. This file passes it the pointer and
// the settings, and copies the picture out.
const canvas = document.querySelector("canvas");
const panel = document.querySelector(".ld-panel");
const show = (name, text) => (panel.querySelector(`[data-val=${name}]`).textContent = text);
const pen = canvas.getContext("2d");

const source = await fetch(new URL("viewer.wasm", import.meta.url));
const { instance } = await WebAssembly.instantiate(await source.arrayBuffer(), {});
const blood = instance.exports;
blood.__wasm_call_ctors?.();

const timed = (work) => {
  const start = performance.now();
  work();
  return performance.now() - start;
};

let view;
show("build", `${timed(() => (view = blood.view_new(300, 40))).toFixed(1)} ms`);

let picture, pixels, size;
let block = 4; // draft pixel size, tuned to keep dragging smooth
let every = false;
let wobble = false;
let stale = true; // the camera or mesh changed since the last picture
let busy = true; // the picture isn't finished yet
let repaint = false;
let spent = 0;
let cast = 0;

function resize() {
  const scale = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(canvas.clientWidth * scale);
  canvas.height = Math.round(canvas.clientHeight * scale);
  if (pixels) blood.blood_free(pixels, size);
  size = canvas.width * canvas.height * 4;
  pixels = blood.blood_alloc(size, 16) >>> 0;
  picture = pen.createImageData(canvas.width, canvas.height);
  blood.view_resize(view, canvas.width, canvas.height);
  stale = true;
}

function count(work) {
  const before = blood.view_rays(view);
  spent += timed(work);
  cast += blood.view_rays(view) - before;
}

function paint() {
  blood.view_paint(view, pixels, size);
  picture.data.set(new Uint8Array(blood.memory.buffer, pixels, size));
  pen.putImageData(picture, 0, 0);
}

function frame(now) {
  if (wobble) {
    show("refit", `${timed(() => blood.view_move(view, now / 500)).toFixed(1)} ms`);
    stale = true;
  }
  if (stale && !every) {
    const took = timed(() => count(() => blood.view_draft(view, block)));
    if (took > 24 && block < 10) block += 1;
    if (took < 9 && block > 2) block -= 1;
  }
  const drawing = stale || busy;
  if (stale) busy = true;
  if (busy && (every || !stale)) {
    const step = every ? 20 : 2000;
    const end = performance.now() + 12;
    count(() => {
      while (busy && performance.now() < end) busy = blood.view_refine(view, step) === 1;
    });
  }
  stale = false;
  if (spent > 250) {
    show("rays", Math.round((cast / spent) * 1000).toLocaleString("en"));
    spent = cast = 0;
  }
  if (drawing || repaint) paint();
  repaint = false;
  requestAnimationFrame(frame);
}

function point(event) {
  const box = canvas.getBoundingClientRect();
  const x = ((event.clientX - box.left) / box.width) * 2 - 1;
  const y = 1 - ((event.clientY - box.top) / box.height) * 2;
  const triangle = blood.view_point(view, x, y);
  show("hit", triangle < 0 ? "none" : `#${triangle}, ${blood.view_distance(view).toFixed(2)} away`);
  repaint = true;
}

let held;
canvas.addEventListener("pointerdown", (event) => {
  held = [event.clientX, event.clientY];
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener("pointermove", (event) => {
  if (held) {
    blood.view_orbit(view, (held[0] - event.clientX) * 0.008, (event.clientY - held[1]) * 0.008);
    held = [event.clientX, event.clientY];
    stale = true;
  }
  point(event);
});
for (const end of ["pointerup", "pointercancel"]) canvas.addEventListener(end, () => (held = undefined));
canvas.addEventListener("keydown", (event) => {
  const turn = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[event.key];
  if (!turn) return;
  event.preventDefault();
  blood.view_orbit(view, ...turn);
  stale = true;
});

panel.querySelector("input").addEventListener("input", (event) => {
  blood.view_boxes(view, Number(event.target.value));
  show("boxes", event.target.value);
  repaint = true;
});

const chips = document.querySelectorAll(".ld-chip");
function press(name) {
  if (name === "wobble") wobble = !wobble;
  else every = name === "every";
  blood.view_every(view, every ? 1 : 0);
  for (const chip of chips) {
    const on = { tree: !every, every, wobble }[chip.dataset.do];
    chip.classList.toggle("is-on", on);
    chip.setAttribute("aria-pressed", on);
  }
  spent = cast = 0;
  stale = true;
}
for (const chip of chips) chip.addEventListener("click", () => press(chip.dataset.do));

new ResizeObserver(resize).observe(canvas);
resize();
requestAnimationFrame(frame);
