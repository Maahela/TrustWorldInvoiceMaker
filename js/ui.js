// Shared DOM helpers: page mounting, toasts, status stamps, icons.

import { esc, statusLabel } from "./utils.js";

export const appEl = () => document.getElementById("app");

/** Replace the page content and move focus to the main region for screen readers. */
export function mount(html, { title, busy = false } = {}) {
  const el = appEl();
  el.className = "page";
  el.setAttribute("aria-busy", busy ? "true" : "false");
  el.innerHTML = html;
  if (title) document.title = title + " | Pro Forma Invoices";
  window.scrollTo(0, 0);
  return el;
}

export function setActiveNav(name) {
  document.querySelectorAll("[data-nav]").forEach((a) => {
    if (a.dataset.nav === name) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
}

export function showHeader(show) {
  document.getElementById("app-header").hidden = !show;
  document.body.classList.toggle("has-header", show);
}

export function toast(message, { tone = "ok", timeout = 3200 } = {}) {
  const region = document.getElementById("toasts");
  while (region.children.length >= 2) region.firstElementChild.remove();
  const t = document.createElement("div");
  t.className = `toast toast--${tone}`;
  t.textContent = message;
  region.appendChild(t);
  setTimeout(() => {
    t.classList.add("toast--out");
    setTimeout(() => t.remove(), 250);
  }, timeout);
}

/** The signature mark: status circled in inspector ink. */
export function stampHTML(status) {
  const s = ["draft", "sent", "accepted", "cancelled"].includes(status) ? status : "draft";
  return `<span class="stamp stamp--${s}"><span class="stamp__ring" aria-hidden="true"></span><span class="stamp__text">${esc(statusLabel(s))}</span></span>`;
}

export function errorBlock(title, detail) {
  return `<div class="notice notice--error" role="alert"><p class="notice__title">${esc(title)}</p>${detail ? `<p>${esc(detail)}</p>` : ""}</div>`;
}

/** Friendly sentence for Firestore errors. */
export function dataErrorMessage(err) {
  const code = err?.code || "";
  if (code === "permission-denied") return "Firebase refused access. Check that firestore.rules has your exact User UID and has been published (README step 6).";
  if (code === "unavailable") return "Cannot reach Firebase right now. Check your internet connection.";
  if (code === "failed-precondition") return "Firestore is not set up yet, or needs an index. See README step 5.";
  if (code === "not-found") return "Firestore database not found. Create it in the Firebase console (README step 5).";
  return err?.message || "Something went wrong.";
}

// Icons: one consistent 1.75 stroke set, 20px box.
const ICONS = {
  plus: '<path d="M10 4v12M4 10h12"/>',
  search: '<circle cx="9" cy="9" r="5.25"/><path d="m13 13 3.5 3.5"/>',
  print: '<path d="M6 7V3.5h8V7M6 14H4.5A1.5 1.5 0 0 1 3 12.5v-4A1.5 1.5 0 0 1 4.5 7h11A1.5 1.5 0 0 1 17 8.5v4a1.5 1.5 0 0 1-1.5 1.5H14"/><path d="M6 11.5h8v5H6z"/>',
  edit: '<path d="M12.5 4.5 15.5 7.5 7 16H4v-3z"/>',
  copy: '<rect x="7" y="7" width="9" height="9"/><path d="M13 7V4H4v9h3"/>',
  open: '<path d="M8 4H4v12h12v-4M11 4h5v5M16 4l-7 7"/>',
  trash: '<path d="M4 6h12M8 6V4h4v2M6 6l1 10h6l1-10"/>',
  back: '<path d="M12 4 6 10l6 6"/>',
  check: '<path d="m4.5 10.5 3.5 3.5 7.5-8"/>',
  upload: '<path d="M10 13V4M6.5 7.5 10 4l3.5 3.5M4 13v3h12v-3"/>',
};

export function icon(name) {
  return `<svg class="icon" viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" aria-hidden="true">${ICONS[name] || ""}</svg>`;
}
