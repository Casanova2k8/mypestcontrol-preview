const root = document.documentElement;
const themeToggle = document.getElementById("theme-toggle");
const deviceDark = matchMedia("(prefers-color-scheme: dark)");

/** Return the theme currently shown: the saved choice, or the device setting. */
function currentTheme() {
  return root.dataset.theme || (deviceDark.matches ? "dark" : "light");
}

/** Label the toggle with the theme it will switch to. */
function updateToggleLabel() {
  themeToggle.textContent = currentTheme() === "dark" ? "Light mode" : "Dark mode";
}

themeToggle.addEventListener("click", () => {
  const next = currentTheme() === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  localStorage.setItem("theme", next);
  updateToggleLabel();
});

deviceDark.addEventListener("change", updateToggleLabel);
updateToggleLabel();
