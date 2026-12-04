const markers = document.querySelectorAll(".scan .marker");
const hint = document.getElementById("info-hint");

/** Show the blurb for the pressed red dot, or hide it if it is already open. */
function toggleInfo(pressed) {
  const opening = pressed.getAttribute("aria-expanded") === "false";
  for (const marker of markers) {
    const isPressed = marker === pressed && opening;
    marker.setAttribute("aria-expanded", isPressed);
    document.getElementById(marker.getAttribute("aria-controls")).hidden = !isPressed;
  }
  hint.hidden = opening;
}

for (const marker of markers) {
  marker.addEventListener("click", () => toggleInfo(marker));
}
