// assets/js/client.js — entry module for the /client page.
//
// Compare it with the Frontend Kit's main.js. The component and validate.js are
// the same files; store.js (localStorage) became lib/api.js (fetch), and every
// change now waits for the server before the list changes.
import "./components/bookmark-card.js";
import { getBookmarks, addBookmark, removeBookmark, ApiError } from "./lib/api.js";
import { validateBookmark, showErrors, clearFixedError } from "./lib/validate.js";

const form = document.getElementById("bookmark-form");
const list = document.getElementById("bookmark-list");
const listHeading = document.getElementById("list-heading");
const count = document.getElementById("bookmark-count");
const status = document.getElementById("app-status");
const saveButton = form.querySelector('button[type="submit"]');

let bookmarks = [];

function render() {
  const cards = bookmarks.map((bookmark) => {
    const card = document.createElement("bookmark-card");
    card.setAttribute("bookmark-id", String(bookmark.id));
    card.setAttribute("label", bookmark.title);
    card.setAttribute("url", bookmark.url);
    card.setAttribute("note", bookmark.note || "");
    card.setAttribute("removable", "");
    return card;
  });

  if (cards.length === 0) {
    const empty = document.createElement("p");
    empty.className = "muted";
    empty.textContent = "No bookmarks yet. Add one above.";
    cards.push(empty);
  }

  list.replaceChildren(...cards);
  count.textContent = `(${bookmarks.length})`;
}

// render() replaces every card, so the Remove button that was just pressed is gone
// and focus with it. Without this, keyboard users are sent back to the top of the page.
function focusAfterRemove(index) {
  const buttons = list.querySelectorAll('bookmark-card button[aria-label^="Remove "]');
  // The next card has moved into the removed one's place. If the last card was
  // removed, use the new last one. If none are left, use the list's heading.
  const target = buttons[index] ?? buttons[buttons.length - 1] ?? listHeading;
  target.focus();
}

// Says what just happened, on screen and to screen readers. The list itself isn't a
// live region, because render() replaces every card and all of them could be read out.
let sayTimer;
function say(message) {
  // The short wait keeps it from colliding with the screen reader announcing moved
  // focus. It also means "Saving…" only appears when saving is slow enough to notice.
  clearTimeout(sayTimer);
  sayTimer = setTimeout(() => { status.textContent = message; }, 150);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  // Check in the browser first: instant feedback, no round trip.
  const errors = validateBookmark(form);
  showErrors(form, errors);
  if (Object.keys(errors).length > 0) return;

  // Stop double submissions while the request is in flight.
  saveButton.disabled = true;
  say("Saving…");
  try {
    const created = await addBookmark({
      title: form.elements.title.value,
      url: form.elements.url.value,
      note: form.elements.note.value,
    });
    // It's safe on the server now, so clear the form straight away.
    form.reset();
    form.elements.title.focus();

    // If the list is still loading, let it finish, or it would replace what we add
    // here. The server may have included the new bookmark in it: don't show it twice.
    await loading;
    bookmarks = [created, ...bookmarks.filter((bookmark) => bookmark.id !== created.id)];
    render();
    say(`Bookmark saved. ${bookmarks.length} in the list.`);
  } catch (error) {
    // 422: the server's rules said no. Its messages go beside the same fields.
    if (error instanceof ApiError && error.status === 422) {
      showErrors(form, error.fields);
      say(error.message);
    } else {
      say(`Not saved: ${error.message}`);
    }
  } finally {
    saveButton.disabled = false;
  }
});

// Typing in any field bubbles up to the form, so one listener covers them all.
form.addEventListener("input", (event) => clearFixedError(event.target));

// One listener for every card's Remove button (event delegation).
list.addEventListener("bookmark-remove", async (event) => {
  const id = event.detail.id;
  try {
    await removeBookmark(id);
    const index = bookmarks.findIndex((bookmark) => String(bookmark.id) === id);
    // The visitor may have moved on while the server answered. Don't pull them back.
    const focusInList = list.contains(document.activeElement);
    bookmarks = bookmarks.filter((bookmark) => String(bookmark.id) !== id);
    render();
    if (focusInList) focusAfterRemove(index);
    say(`Bookmark removed. ${bookmarks.length} in the list.`);
  } catch (error) {
    say(`Not removed: ${error.message}`);
  }
});

// Holding Enter clicks a button repeatedly. Focus now lands on the next Remove
// button, so without this one long press could delete several bookmarks.
list.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && event.repeat) event.preventDefault();
});

async function loadBookmarks() {
  try {
    bookmarks = await getBookmarks();
    render();
  } catch (error) {
    const message = document.createElement("p");
    message.className = "notice";
    message.setAttribute("role", "alert");
    message.textContent = `Couldn't load bookmarks: ${error.message}`;
    list.replaceChildren(message);
  }
}

// A promise that finishes when loading does, even if it failed. Saving waits for it.
const loading = loadBookmarks();
