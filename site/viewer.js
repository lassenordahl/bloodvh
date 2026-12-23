// Passes the pointer, the chosen step and each canvas's size to site/worker.js, which draws.
const worker = new Worker(new URL("worker.js", import.meta.url), { type: "module" });
const still = matchMedia("(prefers-reduced-motion: reduce)");
const canvases = [...document.querySelectorAll("canvas")];
const send = (canvas, message) => worker.postMessage({ id: canvases.indexOf(canvas), ...message });

const sizes = new ResizeObserver((entries) => {
  for (const { target, contentRect: box } of entries) send(target, { size: [Math.round(box.width), Math.round(box.height)] });
});
const seen = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) send(target, { visible: isIntersecting });
});

for (const canvas of canvases) {
  const { arteries, cells, show = 0 } = canvas.dataset;
  const picture = canvas.transferControlToOffscreen();
  const start = { canvas: picture, arteries: Number(arteries), cells: Number(cells), show: Number(show), still: still.matches };
  worker.postMessage({ id: canvases.indexOf(canvas), start }, [picture]);
  sizes.observe(canvas);
  seen.observe(canvas);

  let held;
  canvas.addEventListener("pointerdown", (event) => {
    held = [event.clientX, event.clientY];
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    const box = canvas.getBoundingClientRect();
    send(canvas, { point: [((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2] });
    if (!held) return;
    send(canvas, { orbit: [(held[0] - event.clientX) * 0.008, (event.clientY - held[1]) * 0.008] });
    held = [event.clientX, event.clientY];
  });
  for (const end of ["pointerup", "pointercancel"]) canvas.addEventListener(end, () => (held = undefined));
  canvas.addEventListener("pointerleave", () => send(canvas, { point: [2, 2] }));
  canvas.addEventListener("keydown", (event) => {
    const orbit = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[event.key];
    if (!orbit) return;
    event.preventDefault();
    send(canvas, { orbit });
  });
}
still.addEventListener("change", () => canvases.forEach((canvas) => send(canvas, { still: still.matches })));

const steps = [...document.querySelectorAll(".steps > li")];
function choose(step) {
  if (step.classList.contains("is-on")) return;
  for (const other of steps) {
    other.classList.toggle("is-on", other === step);
    other.querySelector("button").setAttribute("aria-pressed", other === step);
  }
  send(canvases[0], { show: steps.indexOf(step) });
}
for (const step of steps) step.addEventListener("click", () => choose(step));

const slider = document.querySelector(".scene input");
slider.addEventListener("input", () => send(canvases[0], { boxes: slider.valueAsNumber }));
worker.onmessage = ({ data }) => (document.querySelector(".scene output").textContent = data.boxes);
send(canvases[0], { boxes: slider.valueAsNumber }); // the browser may remember where it was

// On a phone the scene stays put while the steps scroll under it, so scrolling picks the step.
const narrow = matchMedia("(max-width: 900px)");
const passing = new IntersectionObserver(
  (entries) => {
    const step = entries.find((entry) => entry.isIntersecting);
    if (step && narrow.matches) choose(step.target);
  },
  { rootMargin: "-70% 0px -29% 0px" },
);
for (const step of steps) passing.observe(step);

// The bars fill the first time they're seen.
const filling = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) if (isIntersecting) target.classList.add("is-full");
});
for (const bars of document.querySelectorAll(".bars")) filling.observe(bars);
