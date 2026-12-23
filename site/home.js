// The steps, the slider and the bars on the front page.
import { send, worker } from "./viewer.js";

const canvas = document.querySelector(".scene canvas");
const steps = [...document.querySelectorAll(".steps > li")];
function choose(step) {
  if (step.classList.contains("is-on")) return;
  for (const other of steps) {
    other.classList.toggle("is-on", other === step);
    other.querySelector("button").setAttribute("aria-pressed", other === step);
  }
  send(canvas, { show: Number(step.dataset.show) });
}
for (const step of steps) step.addEventListener("click", () => choose(step));

const slider = document.querySelector(".scene input");
slider.addEventListener("input", () => send(canvas, { boxes: slider.valueAsNumber }));
worker.onmessage = ({ data }) => (document.querySelector(".scene output").textContent = data.boxes);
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

// The bars fill the first time they're seen.
const filling = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) if (isIntersecting) target.classList.add("is-full");
});
for (const bars of document.querySelectorAll(".bars")) filling.observe(bars);
