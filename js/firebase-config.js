/**
 * Firebase & ImgBB Configuration Module
 * -------------------------------------
 * Static ES6+ Module using Firebase Modular SDK v11 via official CDN.
 * Compatible with GitHub Pages without any build step or bundler.
 *
 * SETUP INSTRUCTIONS:
 * 1. Replace or verify `firebaseConfig` below with your Firebase Web App credentials
 *    from Firebase Console -> Project Settings -> General -> Your Apps.
 * 2. Replace or verify `IMGBB_API_KEY` below with your ImgBB API key
 *    from https://api.imgbb.com/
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
// Shared UI & Formatting Utilities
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
 * Display a lightweight Glassmorphism toast notification.
 */
export function showToast(message, type = "info") {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    container.className = "toast-container";
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.setAttribute("role", "status");
  toast.textContent = message;
  container.appendChild(toast);

  requestAnimationFrame(() => toast.classList.add("show"));

  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 300);
  }, 3200);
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
 * Initialize and toggle Dark/Light theme persisted in localStorage.
 */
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

/**
 * Map Firebase Auth error codes to clear English messages.
 */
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
    default:
      return error?.message || "An authentication error occurred.";
  }
}
