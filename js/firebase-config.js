/**
 * Firebase & ImgBB Configuration + Shared UI Toolkit
 * --------------------------------------------------
 * Static ES6+ Module using Firebase Modular SDK v11 via official CDN.
 * Compatible with GitHub Pages without any build step or bundler.
 *
 * SETUP INSTRUCTIONS:
 * 1. Replace or verify `firebaseConfig` below with your Firebase Web App credentials
 *    from Firebase Console -> Project Settings -> General -> Your Apps.
 * 2. Replace or verify `IMGBB_API_KEY` below with your ImgBB API key
 *    from https://api.imgbb.com/
 *
 * SHARED UI TOOLKIT (new):
 * - showToast()          — iconified, dismissible toast notifications
 * - confirmDialog()      — styled promise-based confirm (replaces window.confirm)
 * - setButtonLoading()   — spinner + label loading state for every button
 * - copyToClipboard()    — clipboard with execCommand fallback
 * - initPasswordToggles()— show/hide password eye buttons
 * - initScrollUX()       — gold scroll-progress bar + back-to-top button
 * - countUp()            — animated number counters for stats
 * - timeAgo()            — "5 min ago" style relative timestamps
 */

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-analytics.js";
import {
  getAuth,
  GoogleAuthProvider
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";

// ============================================================================
// 1. PASTE YOUR FIREBASE CONFIG HERE
// ============================================================================
export const firebaseConfig = {
  apiKey: "AIzaSyATcK5qO49CMKNpR1tBYPZ9OZULi0xHiuU",
  authDomain: "al-daua.firebaseapp.com",
  databaseURL: "https://al-daua-default-rtdb.firebaseio.com",
  projectId: "al-daua",
  storageBucket: "al-daua.firebasestorage.app",
  messagingSenderId: "337832787529",
  appId: "1:337832787529:web:6a751c7182105043648998",
  measurementId: "G-90Q7VTHQCP"
};

// ============================================================================
// 2. PASTE YOUR IMGBB API KEY HERE (Used in Admin Dashboard for image uploads)
//    NOTE: keep this key private — anyone with it can upload images to your
//    ImgBB account. Regenerate it at https://api.imgbb.com/ if it leaks.
// ============================================================================
export const IMGBB_API_KEY = "889a3e0859485f05f72bac1366787b73";

// Initialize Firebase App & Services
export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

// Initialize Analytics safely (may be blocked by privacy browsers/adblockers)
export let analytics = null;
try {
  if (typeof window !== "undefined" && firebaseConfig.measurementId) {
    analytics = getAnalytics(app);
  }
} catch (err) {
  console.warn("Firebase Analytics skipped:", err.message);
}

// ============================================================================
// Default Salafi Knowledge Categories
// ============================================================================
export const DEFAULT_CATEGORIES = [
  {
    id: "salat",
    name: "Salat",
    icon: "🕌",
    order: 1
  },
  {
    id: "zakat",
    name: "Zakat",
    icon: "⚖️",
    order: 2
  },
  {
    id: "hajj-umrah",
    name: "Hajj & Umrah",
    icon: "🕋",
    order: 3
  },
  {
    id: "authentic-duas",
    name: "Authentic Duas",
    icon: "🤲",
    order: 4
  },
  {
    id: "aqeedah-rulings",
    name: "Aqeedah & Rulings",
    icon: "📖",
    order: 5
  }
];

// ============================================================================
// Shared SVG Fragments (icons used inside JS-rendered UI)
// ============================================================================
export const UI_ICONS = {
  check: '<svg class="icon-svg icon-svg-sm" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>',
  x: '<svg class="icon-svg icon-svg-sm" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
  info: '<svg class="icon-svg icon-svg-sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
  alert: '<svg class="icon-svg icon-svg-sm" viewBox="0 0 24 24"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>'
};

// ============================================================================
// Text & Formatting Utilities
// ============================================================================

/**
 * Safely escape HTML to prevent XSS when rendering user-generated content.
 */
export function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Format multiline text into HTML line breaks safely.
 */
export function formatMultilineHtml(str) {
  return escapeHtml(str).replace(/\n/g, "<br>");
}

/**
 * Format Firestore Timestamp or Date into readable English date/time.
 */
export function formatDate(ts) {
  if (!ts) return "Just now";
  const date = typeof ts.toDate === "function" ? ts.toDate() : new Date(ts);
  if (Number.isNaN(date.getTime())) return "";
  try {
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

/**
 * Relative time: "Just now", "5 min ago", "3 h ago", "2 d ago", then the date.
 */
export function timeAgo(ts) {
  if (!ts) return "Just now";
  const date = typeof ts.toDate === "function" ? ts.toDate() : new Date(ts);
  const ms = date.getTime();
  if (Number.isNaN(ms)) return "";
  const diff = Date.now() - ms;
  const min = Math.floor(diff / 60000);
  if (min < 1) return "Just now";
  if (min < 60) return `${min} min ago`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `${hrs} h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days} d ago`;
  return formatDate(ts);
}

/**
 * Animate a numeric counter from its current value to `target`.
 */
export function countUp(el, target, duration = 500) {
  if (!el) return;
  const from = parseInt(el.textContent, 10) || 0;
  const to = parseInt(target, 10) || 0;
  if (from === to) {
    el.textContent = String(to);
    return;
  }
  const start = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = String(Math.round(from + (to - from) * eased));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ============================================================================
// Toast Notifications (iconified & dismissible)
// ============================================================================
export function showToast(message, type = "info") {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    container.className = "toast-container";
    container.setAttribute("aria-live", "polite");
    document.body.appendChild(container);
  }

  // Keep the stack short — oldest toasts are removed beyond 4.
  while (container.children.length >= 4) {
    container.firstElementChild.remove();
  }

  const icons = {
    success: UI_ICONS.check,
    error: UI_ICONS.alert,
    warning: UI_ICONS.alert,
    info: UI_ICONS.info
  };

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.setAttribute("role", "status");
  toast.innerHTML = `
    <span class="toast-icon" aria-hidden="true">${icons[type] || icons.info}</span>
    <span class="toast-message">${escapeHtml(message)}</span>
    <button class="toast-dismiss" type="button" aria-label="Dismiss notification" title="Dismiss">&times;</button>
  `;
  container.appendChild(toast);

  const dismiss = () => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 300);
  };
  toast.querySelector(".toast-dismiss").addEventListener("click", dismiss);

  requestAnimationFrame(() => toast.classList.add("show"));
  setTimeout(dismiss, 3600);
  return toast;
}

// ============================================================================
// Promise-based Confirm Dialog (replaces window.confirm)
// ============================================================================
let confirmBound = false;

export function confirmDialog({
  title = "Are you sure?",
  message = "",
  okText = "Yes, continue",
  cancelText = "Cancel",
  danger = true,
  icon = "⚠️"
} = {}) {
  const backdrop = document.getElementById("confirm-backdrop");
  if (!backdrop) {
    // Fallback for pages without the dialog markup
    return Promise.resolve(window.confirm(message || title));
  }

  const els = {
    iconWrap: document.getElementById("confirm-icon"),
    iconText: backdrop.querySelector("#confirm-icon span"),
    title: document.getElementById("confirm-title"),
    message: document.getElementById("confirm-message"),
    ok: document.getElementById("confirm-ok-btn"),
    cancel: document.getElementById("confirm-cancel-btn")
  };

  els.iconText.textContent = icon;
  els.iconWrap.classList.toggle("confirm-danger", danger);
  els.title.textContent = title;
  els.message.textContent = message;
  els.ok.textContent = okText;
  els.cancel.textContent = cancelText;
  els.ok.className = danger ? "btn btn-danger" : "btn btn-primary";

  backdrop.classList.remove("hidden");

  return new Promise((resolve) => {
    const done = (result) => {
      backdrop.classList.add("hidden");
      cleanup();
      resolve(result);
      // restore focus to wherever the user came from
      if (confirmDialog._lastFocus) {
        try {
          confirmDialog._lastFocus.focus();
        } catch {
          /* ignore */
        }
      }
    };
    const onOk = () => done(true);
    const onCancel = () => done(false);
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        done(false);
      }
    };
    const onBackdrop = (e) => {
      if (e.target === backdrop) done(false);
    };

    function cleanup() {
      els.ok.removeEventListener("click", onOk);
      els.cancel.removeEventListener("click", onCancel);
      backdrop.removeEventListener("click", onBackdrop);
      document.removeEventListener("keydown", onKey, true);
    }

    confirmDialog._lastFocus = document.activeElement;
    els.ok.addEventListener("click", onOk);
    els.cancel.addEventListener("click", onCancel);
    backdrop.addEventListener("click", onBackdrop);
    document.addEventListener("keydown", onKey, true);
    els.cancel.focus();
  });
}

// ============================================================================
// Button Loading State Helper
// ============================================================================
/**
 * Puts a button into a loading state (spinner + text) and restores its exact
 * previous markup afterwards. Usage:
 *   setButtonLoading(btn, true, "Saving…");
 *   ... await work ...
 *   setButtonLoading(btn, false);
 */
export function setButtonLoading(btn, isLoading, loadingText = "Working…") {
  if (!btn) return;
  if (isLoading) {
    if (!btn.dataset.originalHtml) {
      btn.dataset.originalHtml = btn.innerHTML;
      btn.dataset.originalWidth = btn.style.width || "";
    }
    btn.disabled = true;
    btn.setAttribute("aria-busy", "true");
    btn.innerHTML = `<span class="btn-spinner" aria-hidden="true"></span><span>${escapeHtml(loadingText)}</span>`;
  } else {
    if (btn.dataset.originalHtml !== undefined) {
      btn.innerHTML = btn.dataset.originalHtml;
      delete btn.dataset.originalHtml;
    }
    btn.disabled = false;
    btn.removeAttribute("aria-busy");
  }
}

/**
 * Copy text to clipboard with fallback for older browsers.
 */
export async function copyToClipboard(text) {
  if (!text) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    textarea.remove();
    return ok;
  }
}

/**
 * Flash a "copied" state onto a button: swaps its icon to a check for a moment.
 */
export function flashCopied(btn) {
  if (!btn || btn.dataset.flashing) return;
  btn.dataset.flashing = "1";
  const original = btn.innerHTML;
  btn.classList.add("copied");
  btn.innerHTML = `${UI_ICONS.check} <span>Copied!</span>`;
  setTimeout(() => {
    btn.classList.remove("copied");
    btn.innerHTML = original;
    delete btn.dataset.flashing;
  }, 1400);
}

// ============================================================================
// Password Visibility Toggles (eye / eye-off)
// ============================================================================
export function initPasswordToggles() {
  document.querySelectorAll("[data-password-toggle]").forEach((btn) => {
    if (btn.dataset.bound) return;
    btn.dataset.bound = "1";
    btn.addEventListener("click", () => {
      const input = document.getElementById(btn.getAttribute("data-password-toggle"));
      if (!input) return;
      const showing = input.type === "text";
      input.type = showing ? "password" : "text";
      btn.querySelector(".icon-eye")?.classList.toggle("hidden", !showing);
      btn.querySelector(".icon-eye-off")?.classList.toggle("hidden", showing);
      btn.setAttribute("aria-label", showing ? "Show password" : "Hide password");
      input.focus();
    });
  });
}

// ============================================================================
// Scroll UX: gold progress hairline + back-to-top button
// ============================================================================
export function initScrollUX() {
  const progress = document.getElementById("scroll-progress");
  const topBtn = document.getElementById("back-to-top");

  const onScroll = () => {
    const doc = document.documentElement;
    const max = doc.scrollHeight - doc.clientHeight;
    const pct = max > 0 ? Math.min(100, Math.max(0, (doc.scrollTop / max) * 100)) : 0;
    if (progress) progress.style.width = `${pct}%`;
    if (topBtn) topBtn.classList.toggle("visible", doc.scrollTop > 600);
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  topBtn?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

// ============================================================================
// Offline / connection banner
// ============================================================================
export function showOfflineBanner(show) {
  const banner = document.getElementById("offline-banner");
  if (banner) banner.classList.toggle("hidden", !show);
}

export function bindOfflineRetry() {
  const btn = document.getElementById("offline-retry-btn");
  btn?.addEventListener("click", () => window.location.reload());
}

// ============================================================================
// Theme (Light / Dark) with persistence
// ============================================================================
export function initTheme(toggleBtnId = "theme-toggle") {
  const saved = localStorage.getItem("salafi_portal_theme");
  const prefersDark =
    window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const initialTheme = saved || (prefersDark ? "dark" : "light");
  document.documentElement.setAttribute("data-theme", initialTheme);

  const btn = document.getElementById(toggleBtnId);
  const updateIcon = (theme) => {
    if (!btn) return;
    btn.innerHTML =
      theme === "dark"
        ? '<svg class="icon-svg icon-svg-sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg><span class="btn-label">Light</span>'
        : '<svg class="icon-svg icon-svg-sm" viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg><span class="btn-label">Dark</span>';
    btn.title = theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode";
  };

  updateIcon(initialTheme);

  if (btn) {
    btn.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme") || "light";
      const next = current === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem("salafi_portal_theme", next);
      updateIcon(next);
    });
  }
}

// ============================================================================
// Map Firebase Auth error codes to clear English messages.
// ============================================================================
export function getAuthErrorMessage(error) {
  const code = error?.code || "";
  switch (code) {
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/user-disabled":
      return "This account has been disabled.";
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "Incorrect email or password.";
    case "auth/email-already-in-use":
      return "An account with this email already exists.";
    case "auth/weak-password":
      return "Password must be at least 6 characters long.";
    case "auth/popup-closed-by-user":
      return "Google sign-in popup was closed.";
    case "auth/unauthorized-domain":
      return "This domain is not authorized in Firebase Auth. Add it under Authorized Domains.";
    case "auth/network-request-failed":
      return "Network error. Please check your internet connection.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a moment and try again.";
    default:
      return error?.message || "An authentication error occurred.";
  }
}
