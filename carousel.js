/**
 * Photo carousel, used on the home and Businesses pages.
 * Moves to the next photo every 5 seconds, pauses while the mouse is over it
 * or keyboard focus is on its buttons,
 * and pauses for 10 seconds after it is pressed. Never moves on its own for
 * visitors who prefer reduced motion.
 */
const STEP_MS = 5000;
const PRESS_PAUSE_MS = 10000;

const carousel = document.querySelector(".carousel");
const slides = carousel.querySelectorAll(".slide");
const count = carousel.querySelector(".carousel-count");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
let current = 0;
let timer;
let mouseOver = false;
let focusInside = false;
let pausedUntil = 0;

/** Show the photo at the given position, wrapping round at either end. */
function show(index) {
  slides[current].hidden = true;
  current = (index + slides.length) % slides.length;
  slides[current].hidden = false;
  count.textContent = `${current + 1} of ${slides.length}`;
}

/** Move to the next photo after the given delay, then keep going. */
function schedule(delay) {
  clearTimeout(timer);
  if (reducedMotion || mouseOver || focusInside) return;
  timer = setTimeout(() => {
    show(current + 1);
    schedule(STEP_MS);
  }, delay);
}

/** Carry on, waiting out any pause from a recent press. */
function resume() {
  schedule(Math.max(STEP_MS, pausedUntil - Date.now()));
}

carousel.addEventListener("pointerenter", (event) => {
  if (event.pointerType !== "mouse") return;
  mouseOver = true;
  clearTimeout(timer);
});

carousel.addEventListener("pointerleave", (event) => {
  if (event.pointerType !== "mouse") return;
  mouseOver = false;
  resume();
});

carousel.addEventListener("focusin", (event) => {
  if (!event.target.matches(":focus-visible")) return;
  focusInside = true;
  clearTimeout(timer);
});

carousel.addEventListener("focusout", () => {
  if (!focusInside) return;
  focusInside = false;
  resume();
});

carousel.addEventListener("click", () => {
  pausedUntil = Date.now() + PRESS_PAUSE_MS;
  schedule(PRESS_PAUSE_MS);
});

carousel.querySelector(".carousel-prev").addEventListener("click", () => show(current - 1));
carousel.querySelector(".carousel-next").addEventListener("click", () => show(current + 1));

schedule(STEP_MS);
