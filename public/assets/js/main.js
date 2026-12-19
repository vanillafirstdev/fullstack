// public/assets/js/main.js — entry module. Browsers resolve these imports themselves.
// The layout preloads them: if you change the imports, change its $modules list to match.
import "./components/bookmark-card.js";
import { clearFixedError } from "./lib/validate.js";

// The server adds the error messages; this clears each one once its field is fixed.
// Only the home page has the form, hence the "?.".
document.getElementById("bookmark-form")?.addEventListener("input", (event) => clearFixedError(event.target));

const button = document.getElementById("refresh-count");
const output = document.getElementById("api-count");

button?.addEventListener("click", async () => {
  try {
    // Relative URL: resolves against <base href>, so subfolders work.
    const response = await fetch("api/bookmarks");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const bookmarks = await response.json();
    output.textContent = `${bookmarks.length} bookmarks`;
  } catch (error) {
    output.textContent = `Request failed: ${error.message}`;
  }
});
