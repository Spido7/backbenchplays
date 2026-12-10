const THEME_KEY = "bbp-theme";

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const btn = document.getElementById("btn-theme-toggle");
  if (btn) {
    btn.textContent = theme === "chalkboard" ? "📓 Paper" : "🟩 Chalk";
  }
}

const saved = localStorage.getItem(THEME_KEY) || "notebook";
applyTheme(saved);

document.getElementById("btn-theme-toggle")?.addEventListener("click", () => {
  const next = document.documentElement.getAttribute("data-theme") === "chalkboard" ? "notebook" : "chalkboard";
  localStorage.setItem(THEME_KEY, next);
  applyTheme(next);
});

