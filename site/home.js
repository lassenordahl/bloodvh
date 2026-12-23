// The steps, the slider and the bars on the front page.
import { send, worker } from "./viewer.js";

const canvas = document.querySelector(".scene canvas");
const list = document.querySelector(".steps");
const steps = [...list.children];
function choose(step) {
  if (step.classList.contains("is-on")) return;
  for (const other of steps) {
    other.classList.toggle("is-on", other === step);
    other.querySelector("button").setAttribute("aria-pressed", other === step);
  }
  send(canvas, { show: Number(step.dataset.show) });
}

// The steps take turns. The line above each one is the timer: CSS fills it, and when it's full,
// the next step starts. Choosing a step stops that, and pointing at the scene pauses it.
list.addEventListener("animationend", (event) => {
  if (event.animationName !== "turn") return;
  choose(steps[(steps.indexOf(event.target) + 1) % steps.length]);
});
for (const step of steps) {
  step.addEventListener("click", () => {
    list.classList.remove("is-playing");
    choose(step);
  });
}
const scene = document.querySelector(".scene");
scene.addEventListener("pointerenter", () => list.classList.add("is-paused"));
scene.addEventListener("pointerleave", () => list.classList.remove("is-paused"));

const slider = document.querySelector(".slider input");
slider.addEventListener("input", () => send(canvas, { boxes: slider.valueAsNumber }));
worker.onmessage = ({ data }) => (document.querySelector(".slider output").textContent = data.boxes);
send(canvas, { boxes: slider.valueAsNumber }); // the browser may remember where it was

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
