import {
  auth,
  db,
  googleProvider,
  DEFAULT_CATEGORIES,
  escapeHtml,
  formatMultilineHtml,
  formatDate,
  timeAgo,
  showToast,
  copyToClipboard,
  flashCopied,
  confirmDialog,
  setButtonLoading,
  initTheme,
  initPasswordToggles,
  initScrollUX,
  bindOfflineRetry,
  showOfflineBanner,
  countUp,
  getAuthErrorMessage
} from "./firebase-config.js";

import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
  signInWithPopup,
  signOut
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js";

import {
  collection,
  doc,
  addDoc,
  setDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";

// ============================================================================
// Crisp SVG Icons Helper
// ============================================================================
const ICONS = {
  copy: '<svg class="icon-svg icon-svg-sm" viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
  expand: '<svg class="icon-svg icon-svg-sm" viewBox="0 0 24 24"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>',
  like: '<svg class="icon-svg icon-svg-sm" viewBox="0 0 24 24"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/></svg>',
  dislike: '<svg class="icon-svg icon-svg-sm" viewBox="0 0 24 24"><path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17"/></svg>',
  comment: '<svg class="icon-svg icon-svg-sm" viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
  share: '<svg class="icon-svg icon-svg-sm" viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>',
  link: '<svg class="icon-svg icon-svg-sm" viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
  book: '<svg class="icon-svg icon-svg-sm" viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
  whatsapp: '<svg class="icon-fill icon-fill-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.297-.497.1-.198.05-.371-.025-.52-.074-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>',
  facebook: '<svg class="icon-fill icon-fill-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 22.954 24 17.99 24 12.073z"/></svg>'
};

// ============================================================================
// Application State
// ============================================================================
const state = {
  user: null,
  categories: [...DEFAULT_CATEGORIES],
  posts: [],
  votesByPost: new Map(),
  commentsByPost: new Map(),
  activeCategory: "all",
  searchQuery: "",
  sortBy: "newest",
  openCommentPanels: new Set(),
  highlightPostId: new URLSearchParams(window.location.search).get("post") || null,
  unsubscribers: [],
  searchDebounceTimer: null,
  authResolved: false,
  reader: { list: [], index: -1 }
};

// ============================================================================
// DOM Elements
// ============================================================================
const el = {
  authLoading: document.getElementById("auth-loading"),
  authGate: document.getElementById("auth-gate"),
  userPortal: document.getElementById("user-portal"),
  mobileBottomBar: document.getElementById("mobile-bottom-bar"),

  userChip: document.getElementById("user-chip"),
  userAvatar: document.getElementById("user-avatar"),
  userDisplayName: document.getElementById("user-display-name"),
  logoutBtn: document.getElementById("logout-btn"),
  mobileUserInfo: document.getElementById("mobile-user-info"),
  mobileUserName: document.getElementById("mobile-user-name"),
  mobileUserEmail: document.getElementById("mobile-user-email"),
  mobileLogoutBtn: document.getElementById("mobile-logout-btn"),

  tabLogin: document.getElementById("tab-login"),
  tabRegister: document.getElementById("tab-register"),
  loginForm: document.getElementById("login-form"),
  registerForm: document.getElementById("register-form"),
  authAlert: document.getElementById("auth-alert"),
  loginEmail: document.getElementById("login-email"),
  loginPassword: document.getElementById("login-password"),
  loginSubmitBtn: document.getElementById("login-submit-btn"),
  forgotPasswordBtn: document.getElementById("forgot-password-btn"),
  registerName: document.getElementById("register-name"),
  registerEmail: document.getElementById("register-email"),
  registerPassword: document.getElementById("register-password"),
  registerSubmitBtn: document.getElementById("register-submit-btn"),
  googleSigninBtn: document.getElementById("google-signin-btn"),

  statTotalPosts: document.getElementById("stat-total-posts"),
  statVisiblePosts: document.getElementById("stat-visible-posts"),
  statCategoriesCount: document.getElementById("stat-categories-count"),

  searchInput: document.getElementById("search-input"),
  searchClear: document.getElementById("search-clear"),
  sortSelect: document.getElementById("sort-select"),
  arFontDec: document.getElementById("ar-font-dec"),
  arFontReset: document.getElementById("ar-font-reset"),
  arFontInc: document.getElementById("ar-font-inc"),
  categoryPills: document.getElementById("category-pills"),
  mobileCategoryList: document.getElementById("mobile-category-list"),
  postsGrid: document.getElementById("posts-grid"),

  readerModalBackdrop: document.getElementById("reader-modal-backdrop"),
  readerModalClose: document.getElementById("reader-modal-close"),
  readerModalCat: document.getElementById("reader-modal-cat"),
  readerModalTitle: document.getElementById("reader-modal-title"),
  readerModalBody: document.getElementById("reader-modal-body"),
  readerPrevBtn: document.getElementById("reader-prev-btn"),
  readerNextBtn: document.getElementById("reader-next-btn"),
  readerPositionLabel: document.getElementById("reader-position-label"),

  mobileMenuOpen: document.getElementById("mobile-menu-open"),
  mobileMenuClose: document.getElementById("mobile-menu-close"),
  mobileDrawer: document.getElementById("mobile-drawer"),
  mobileDrawerBackdrop: document.getElementById("mobile-drawer-backdrop"),
  bottomSearchFocus: document.getElementById("bottom-search-focus")
};

// ---------------------------------------------------------------------------
// Global UI initialization
// ---------------------------------------------------------------------------
initTheme("theme-toggle");
initPasswordToggles();
initScrollUX();
bindOfflineRetry();

// ============================================================================
// Arabic Font Scale (persisted)
// ============================================================================
const SCALE_KEY = "salafi_ar_font_scale";
let arScale = parseFloat(localStorage.getItem(SCALE_KEY) || "1");
if (Number.isNaN(arScale) || arScale < 0.8 || arScale > 1.5) arScale = 1;
document.documentElement.style.setProperty("--ar-scale", String(arScale));

function updateArabicScale(next) {
  arScale = Math.min(1.45, Math.max(0.85, Number(next.toFixed(2))));
  document.documentElement.style.setProperty("--ar-scale", String(arScale));
  localStorage.setItem(SCALE_KEY, String(arScale));
  showToast(`Arabic text size: ${Math.round(arScale * 100)}%`, "info");
}

el.arFontDec?.addEventListener("click", () => updateArabicScale(arScale - 0.1));
el.arFontReset?.addEventListener("click", () => updateArabicScale(1));
el.arFontInc?.addEventListener("click", () => updateArabicScale(arScale + 0.1));

// ============================================================================
// Focus Reader Modal — with Previous / Next navigation
// ============================================================================
function setReaderContent(post) {
  const cat = getCategoryInfo(post.category);
  el.readerModalCat.textContent = `${cat.icon} ${cat.name}`;
  el.readerModalTitle.textContent = post.title;
  el.readerModalBody.innerHTML = buildPostSectionsHtml(post);
  const label = el.readerPositionLabel;
  if (label) {
    label.textContent =
      state.reader.index >= 0
        ? `${state.reader.index + 1} of ${state.reader.list.length}`
        : "";
  }
  const modal = el.readerModalBackdrop?.querySelector(".reader-modal");
  if (modal) modal.scrollTop = 0;
}

function openReaderModal(post) {
  // Build the navigation list from what the user is currently viewing.
  let list = getFilteredAndSortedPosts();
  if (!list.some((p) => p.id === post.id)) {
    list = [...state.posts];
  }
  state.reader = { list, index: list.findIndex((p) => p.id === post.id) };
  setReaderContent(post);
  el.readerModalBackdrop.classList.remove("hidden");
  document.body.style.overflow = "hidden";
  el.readerModalClose?.focus();
}

function stepReader(delta) {
  const { list, index } = state.reader;
  if (!list.length || index < 0) return;
  const next = Math.min(list.length - 1, Math.max(0, index + delta));
  if (next === index) {
    showToast(delta > 0 ? "You reached the last post." : "You are at the first post.", "info");
    return;
  }
  state.reader.index = next;
  setReaderContent(list[next]);
}

function closeReaderModal() {
  el.readerModalBackdrop.classList.add("hidden");
  document.body.style.overflow = "";
  state.reader = { list: [], index: -1 };
}

el.readerModalClose?.addEventListener("click", closeReaderModal);
el.readerPrevBtn?.addEventListener("click", () => stepReader(-1));
el.readerNextBtn?.addEventListener("click", () => stepReader(1));
el.readerModalBackdrop?.addEventListener("click", (e) => {
  if (e.target === el.readerModalBackdrop) closeReaderModal();
});

el.readerModalBody?.addEventListener("click", async (e) => {
  const copyBtn = e.target.closest('[data-action="copy-arabic"]');
  if (!copyBtn) return;
  const postId = copyBtn.getAttribute("data-post-id");
  const post = state.posts.find((p) => p.id === postId);
  if (!post) return;
  const ok = await copyToClipboard(post.arabicText);
  if (ok) flashCopied(copyBtn);
  showToast(ok ? "Arabic text copied." : "Failed to copy.", ok ? "success" : "error");
});

// ============================================================================
// Mobile Drawer & Navigation Controls
// ============================================================================
function setDrawerOpen(isOpen) {
  el.mobileDrawer.classList.toggle("open", isOpen);
  el.mobileDrawerBackdrop.classList.toggle("open", isOpen);
  el.mobileMenuOpen?.setAttribute("aria-expanded", String(isOpen));
}

el.mobileMenuOpen?.addEventListener("click", () => setDrawerOpen(true));
el.mobileMenuClose?.addEventListener("click", () => setDrawerOpen(false));
el.mobileDrawerBackdrop?.addEventListener("click", () => setDrawerOpen(false));

document.querySelectorAll("[data-bottom-cat]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const cat = btn.getAttribute("data-bottom-cat");
    selectCategory(cat);
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
});

el.bottomSearchFocus?.addEventListener("click", () => {
  el.searchInput?.scrollIntoView({ behavior: "smooth", block: "center" });
  setTimeout(() => el.searchInput?.focus(), 300);
});

// Global keyboard shortcuts: "/" or Ctrl+K → search, Esc → close overlays
document.addEventListener("keydown", (e) => {
  const typing =
    e.target instanceof HTMLElement &&
    (e.target.tagName === "INPUT" ||
      e.target.tagName === "TEXTAREA" ||
      e.target.tagName === "SELECT" ||
      e.target.isContentEditable);

  if ((e.key === "/" && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")) {
    e.preventDefault();
    el.searchInput?.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => el.searchInput?.focus(), 150);
    return;
  }

  if (e.key === "Escape") {
    if (!el.mobileDrawer.classList.contains("open")) return;
    setDrawerOpen(false);
  }
});

// ============================================================================
// Auth UI & Handlers — every submit button shows a real loading spinner
// ============================================================================
function showAuthAlert(msg, type = "error") {
  el.authAlert.innerHTML = `
    <span class="alert-icon" aria-hidden="true">${type === "success" ? "✓" : "⚠️"}</span>
    <span>${escapeHtml(msg)}</span>
  `;
  el.authAlert.className = `alert-box ${type === "success" ? "alert-success" : "alert-error"}`;
  el.authAlert.classList.remove("hidden");
}

function clearAuthAlert() {
  el.authAlert.classList.add("hidden");
  el.authAlert.innerHTML = "";
}

function switchAuthTab(mode) {
  clearAuthAlert();
  const isLogin = mode === "login";
  el.tabLogin.classList.toggle("active", isLogin);
  el.tabRegister.classList.toggle("active", !isLogin);
  el.tabLogin.setAttribute("aria-selected", String(isLogin));
  el.tabRegister.setAttribute("aria-selected", String(!isLogin));
  el.loginForm.classList.toggle("hidden", !isLogin);
  el.registerForm.classList.toggle("hidden", isLogin);
}

el.tabLogin?.addEventListener("click", () => switchAuthTab("login"));
el.tabRegister?.addEventListener("click", () => switchAuthTab("register"));

el.loginForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearAuthAlert();

  if (!el.loginEmail.value.trim() || !el.loginPassword.value) {
    showAuthAlert("Please enter both your email address and password.", "error");
    return;
  }

  setButtonLoading(el.loginSubmitBtn, true, "Signing in…");
  try {
    await signInWithEmailAndPassword(
      auth,
      el.loginEmail.value.trim(),
      el.loginPassword.value
    );
    showToast("Signed in successfully. Welcome!", "success");
  } catch (err) {
    showAuthAlert(getAuthErrorMessage(err), "error");
  } finally {
    setButtonLoading(el.loginSubmitBtn, false);
  }
});

el.registerForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearAuthAlert();
  const name = el.registerName.value.trim();
  const email = el.registerEmail.value.trim();
  const password = el.registerPassword.value;

  if (!name) {
    showAuthAlert("Please enter your full name.", "error");
    el.registerName.focus();
    return;
  }
  if (password.length < 6) {
    showAuthAlert("Password must be at least 6 characters long.", "error");
    el.registerPassword.focus();
    return;
  }

  setButtonLoading(el.registerSubmitBtn, true, "Creating account…");
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: name });
    updateUserHeader(cred.user);
    showToast("Account created successfully. Welcome!", "success");
  } catch (err) {
    showAuthAlert(getAuthErrorMessage(err), "error");
  } finally {
    setButtonLoading(el.registerSubmitBtn, false);
  }
});

el.forgotPasswordBtn?.addEventListener("click", async (e) => {
  const email = el.loginEmail.value.trim();
  if (!email) {
    showAuthAlert("Please enter your email address first to reset your password.", "error");
    el.loginEmail.focus();
    return;
  }
  const btn = e.currentTarget;
  setButtonLoading(btn, true, "Sending…");
  try {
    await sendPasswordResetEmail(auth, email);
    showAuthAlert("Password reset link sent to your email. Check your inbox.", "success");
  } catch (err) {
    showAuthAlert(getAuthErrorMessage(err), "error");
  } finally {
    setButtonLoading(btn, false);
  }
});

el.googleSigninBtn?.addEventListener("click", async (e) => {
  clearAuthAlert();
  const btn = e.currentTarget;
  setButtonLoading(btn, true, "Opening Google…");
  try {
    await signInWithPopup(auth, googleProvider);
    showToast("Signed in with Google. Welcome!", "success");
  } catch (err) {
    showAuthAlert(getAuthErrorMessage(err), "error");
  } finally {
    setButtonLoading(btn, false);
  }
});

async function handleSignOut() {
  setButtonLoading(el.logoutBtn, true, "…");
  try {
    await signOut(auth);
    showToast("Signed out successfully.", "info");
  } catch {
    showToast("Failed to sign out.", "error");
  } finally {
    setButtonLoading(el.logoutBtn, false);
  }
}

el.logoutBtn?.addEventListener("click", handleSignOut);
el.mobileLogoutBtn?.addEventListener("click", () => {
  setDrawerOpen(false);
  handleSignOut();
});

function updateUserHeader(user) {
  if (!user) return;
  const displayName = user.displayName || user.email?.split("@")[0] || "User";
  el.userDisplayName.textContent = displayName;
  el.userChip.title = displayName;
  el.mobileUserName.textContent = displayName;
  el.mobileUserEmail.textContent = user.email || "";

  if (user.photoURL) {
    el.userAvatar.innerHTML = `<img src="${escapeHtml(user.photoURL)}" alt="${escapeHtml(displayName)}" />`;
  } else {
    el.userAvatar.textContent = displayName.charAt(0).toUpperCase();
  }
}

// ============================================================================
// Firebase Auth State Observer & Real-Time Listeners
// ============================================================================
function cleanupListeners() {
  state.unsubscribers.forEach((unsub) => {
    try {
      unsub();
    } catch {
      // ignore
    }
  });
  state.unsubscribers = [];
}

// If Firebase never answers (offline / blocked), surface a retry banner
// instead of leaving the user stuck on the spinner forever.
setTimeout(() => {
  if (!state.authResolved) {
    el.authLoading?.classList.add("hidden");
    el.authGate?.classList.remove("hidden");
    showOfflineBanner(true);
  }
}, 10000);

onAuthStateChanged(auth, (user) => {
  state.user = user;
  state.authResolved = true;
  showOfflineBanner(false);
  el.authLoading.classList.add("hidden");

  if (!user) {
    cleanupListeners();
    state.posts = [];
    state.votesByPost.clear();
    state.commentsByPost.clear();

    el.authGate.classList.remove("hidden");
    el.userPortal.classList.add("hidden");
    el.mobileBottomBar.classList.add("hidden");
    el.userChip.classList.add("hidden");
    el.logoutBtn.classList.add("hidden");
    el.mobileUserInfo.classList.add("hidden");
    el.mobileLogoutBtn.classList.add("hidden");
    return;
  }

  updateUserHeader(user);
  el.authGate.classList.add("hidden");
  el.userPortal.classList.remove("hidden");
  el.mobileBottomBar.classList.remove("hidden");
  el.userChip.classList.remove("hidden");
  el.logoutBtn.classList.remove("hidden");
  el.mobileUserInfo.classList.remove("hidden");
  el.mobileLogoutBtn.classList.remove("hidden");

  startRealtimeListeners();
});

function startRealtimeListeners() {
  cleanupListeners();

  const unsubCats = onSnapshot(
    collection(db, "categories"),
    (snapshot) => {
      const merged = new Map();
      DEFAULT_CATEGORIES.forEach((cat) => merged.set(cat.id, { ...cat }));
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        merged.set(docSnap.id, {
          id: docSnap.id,
          name: data.name || data.nameEn || data.nameBn || docSnap.id,
          icon: data.icon || "📚",
          order: typeof data.order === "number" ? data.order : 99
        });
      });
      state.categories = Array.from(merged.values()).sort((a, b) => a.order - b.order);
      renderCategories();
      renderPosts();
    },
    () => renderCategories()
  );

  const unsubPosts = onSnapshot(
    collection(db, "posts"),
    (snapshot) => {
      const list = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() });
      });
      state.posts = list;
      renderCategories();
      renderPosts();

      if (state.highlightPostId) {
        const target = document.querySelector(`[data-post-id="${CSS.escape(state.highlightPostId)}"]`);
        if (target) {
          target.scrollIntoView({ behavior: "smooth", block: "center" });
          target.classList.add("card-highlight");
          state.highlightPostId = null;
        }
      }
    },
    (err) => {
      el.postsGrid.innerHTML = `
        <div class="glass-card empty-state">
          <div class="empty-icon">⚠️</div>
          <h3>Failed to load content</h3>
          <p style="color:var(--text-muted);margin-top:0.4rem;">${escapeHtml(err.message)}</p>
          <button class="btn" type="button" data-action="reload-page" title="Reload and try again">
            ↻ Retry
          </button>
        </div>
      `;
    }
  );

  const unsubVotes = onSnapshot(collection(db, "votes"), (snapshot) => {
    const map = new Map();
    snapshot.forEach((docSnap) => {
      const v = docSnap.data();
      if (!v.postId) return;
      if (!map.has(v.postId)) {
        map.set(v.postId, { likes: 0, dislikes: 0, userVote: null });
      }
      const entry = map.get(v.postId);
      if (v.type === "like") entry.likes += 1;
      if (v.type === "dislike") entry.dislikes += 1;
      if (state.user && v.uid === state.user.uid) {
        entry.userVote = v.type;
      }
    });
    state.votesByPost = map;
    updateAllVoteUI();
  });

  const unsubComments = onSnapshot(collection(db, "comments"), (snapshot) => {
    const map = new Map();
    snapshot.forEach((docSnap) => {
      const c = { id: docSnap.id, ...docSnap.data() };
      if (!c.postId) return;
      if (!map.has(c.postId)) map.set(c.postId, []);
      map.get(c.postId).push(c);
    });
    map.forEach((arr) => {
      arr.sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
    });
    state.commentsByPost = map;
    updateAllCommentsUI();
  });

  state.unsubscribers.push(unsubCats, unsubPosts, unsubVotes, unsubComments);
}

function getMillis(ts) {
  if (!ts) return Date.now();
  if (typeof ts.toMillis === "function") return ts.toMillis();
  const d = new Date(ts).getTime();
  return Number.isNaN(d) ? 0 : d;
}

// ============================================================================
// Category Filtering & Search
// ============================================================================
function getCategoryInfo(catId) {
  return (
    state.categories.find((c) => c.id === catId) || {
      id: catId || "other",
      name: catId || "Other",
      icon: "📖"
    }
  );
}

function getPostPronunciation(post) {
  return post.pronunciation || post.pronunciationBn || "";
}

function getPostMeaning(post) {
  return post.meaning || post.meaningBn || "";
}

function selectCategory(catId) {
  state.activeCategory = catId;
  renderCategories();
  renderPosts();

  document.querySelectorAll("[data-bottom-cat]").forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-bottom-cat") === catId);
  });
}

function renderCategories() {
  const counts = new Map();
  state.posts.forEach((p) => {
    const cid = p.category || "other";
    counts.set(cid, (counts.get(cid) || 0) + 1);
  });

  countUp(el.statTotalPosts, state.posts.length);
  countUp(el.statCategoriesCount, state.categories.length);

  const pillsHtml = [
    `<button class="cat-pill ${state.activeCategory === "all" ? "active" : ""}" data-cat="all" type="button" title="Show posts from every category">
       <span>All Topics</span>
       <span class="cat-count">${state.posts.length}</span>
     </button>`,
    ...state.categories.map((cat) => {
      const count = counts.get(cat.id) || 0;
      const active = state.activeCategory === cat.id ? "active" : "";
      return `
        <button class="cat-pill ${active}" data-cat="${escapeHtml(cat.id)}" type="button" title="Show only ${escapeHtml(cat.name)} posts">
          <span>${escapeHtml(cat.icon)} ${escapeHtml(cat.name)}</span>
          <span class="cat-count">${count}</span>
        </button>
      `;
    })
  ].join("");

  el.categoryPills.innerHTML = pillsHtml;
  el.categoryPills.querySelectorAll("[data-cat]").forEach((btn) => {
    btn.addEventListener("click", () => selectCategory(btn.getAttribute("data-cat")));
  });

  if (el.mobileCategoryList) {
    el.mobileCategoryList.innerHTML = pillsHtml;
    el.mobileCategoryList.querySelectorAll("[data-cat]").forEach((btn) => {
      btn.style.justifyContent = "space-between";
      btn.addEventListener("click", () => {
        selectCategory(btn.getAttribute("data-cat"));
        setDrawerOpen(false);
      });
    });
  }
}

// Debounced live search — 200ms after the last keystroke
el.searchInput?.addEventListener("input", (e) => {
  clearTimeout(state.searchDebounceTimer);
  state.searchDebounceTimer = setTimeout(() => {
    state.searchQuery = e.target.value.trim().toLowerCase();
    el.searchClear.classList.toggle("hidden", !state.searchQuery);
    renderPosts();
  }, 200);
});

el.searchClear?.addEventListener("click", () => {
  el.searchInput.value = "";
  state.searchQuery = "";
  el.searchClear.classList.add("hidden");
  renderPosts();
  el.searchInput.focus();
});

el.sortSelect?.addEventListener("change", (e) => {
  state.sortBy = e.target.value;
  renderPosts();
});

// ============================================================================
// Posts Rendering (Strict 3-Part Structure + Explanation & Reference)
// ============================================================================
function getFilteredAndSortedPosts() {
  const q = state.searchQuery;
  const filtered = state.posts.filter((post) => {
    if (state.activeCategory !== "all" && post.category !== state.activeCategory) {
      return false;
    }
    if (!q) return true;
    const cat = getCategoryInfo(post.category);
    const haystack = [
      post.title,
      post.arabicText,
      getPostPronunciation(post),
      getPostMeaning(post),
      post.explanation,
      post.reference,
      cat.name
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });

  filtered.sort((a, b) => {
    if (state.sortBy === "popular") {
      const likesA = state.votesByPost.get(a.id)?.likes || 0;
      const likesB = state.votesByPost.get(b.id)?.likes || 0;
      if (likesB !== likesA) return likesB - likesA;
    }
    if (state.sortBy === "oldest") {
      return getMillis(a.createdAt) - getMillis(b.createdAt);
    }
    return getMillis(b.createdAt) - getMillis(a.createdAt);
  });

  return filtered;
}

function renderPosts() {
  const posts = getFilteredAndSortedPosts();
  countUp(el.statVisiblePosts, posts.length);

  if (posts.length === 0) {
    const noContent = state.posts.length === 0;
    el.postsGrid.innerHTML = `
      <div class="glass-card empty-state">
        <svg class="mosque-art" width="88" height="72" viewBox="0 0 88 72" fill="none" aria-hidden="true">
          <path d="M44 4c-9 8-13 14-13 21 0 4 3 8 6 10H51c3-2 6-6 6-10 0-7-4-13-13-21z" stroke="currentColor" stroke-width="2"/>
          <path d="M20 52c0-10 5-16 10-17v-6h28v6c5 1 10 7 10 17v14H20V52z" stroke="currentColor" stroke-width="2"/>
          <path d="M8 66h72" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <circle cx="44" cy="30" r="4" stroke="currentColor" stroke-width="2"/>
          <path d="M62 14l3-3m0 0l3 3m-3-3v6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </svg>
        <h3>No Duas or articles found</h3>
        <p>
          ${
            noContent
              ? "Posts published from the Admin Dashboard will appear here in real time. Please check back soon, in shaa Allah."
              : "No post matches your current search and category. Try another keyword or reset the filters."
          }
        </p>
        ${
          noContent
            ? ""
            : `<button class="btn" type="button" data-action="reset-filters" title="Clear search and show all topics">
                 ↺ Reset Filters
               </button>`
        }
      </div>
    `;
    return;
  }

  el.postsGrid.innerHTML = posts.map((post) => buildPostCardHtml(post)).join("");
}

function buildPostSectionsHtml(post) {
  const pronunciation = getPostPronunciation(post);
  const meaning = getPostMeaning(post);

  const imageHtml = post.imageUrl
    ? `<div class="card-image-wrap">
         <img src="${escapeHtml(post.imageUrl)}" alt="${escapeHtml(post.title)}" loading="lazy" />
       </div>`
    : "";

  const arabicBoxHtml = post.arabicText
    ? `<div class="arabic-box">
         <div class="arabic-box-top">
           <span class="section-tag">✦ Arabic Text (العربية)</span>
           <button
             class="btn btn-sm"
             type="button"
             data-action="copy-arabic"
             data-post-id="${escapeHtml(post.id)}"
             title="Copy the Arabic text to your clipboard"
             aria-label="Copy Arabic text"
           >
             ${ICONS.copy} <span>Copy Arabic</span>
           </button>
         </div>
         <div class="arabic-text" dir="rtl" lang="ar">${formatMultilineHtml(post.arabicText)}</div>
       </div>`
    : "";

  const pronunciationHtml = pronunciation
    ? `<div class="pronunciation-box">
         <div class="box-label">Pronunciation / Transliteration</div>
         <div class="pronunciation-text"><strong>Transliteration:</strong> ${formatMultilineHtml(pronunciation)}</div>
       </div>`
    : "";

  const meaningHtml = meaning
    ? `<div class="meaning-box">
         <div class="box-label">Translation / Meaning</div>
         <div class="meaning-text"><strong>Meaning:</strong> ${formatMultilineHtml(meaning)}</div>
       </div>`
    : "";

  const explanationHtml =
    post.explanation || post.reference
      ? `<div class="explanation-box">
           ${
             post.explanation
               ? `<div class="box-label">${ICONS.book} <span>Explanation &amp; Rulings</span></div>
                  <div class="explanation-text">${formatMultilineHtml(post.explanation)}</div>`
               : ""
           }
           ${
             post.reference
               ? `<div class="reference-badge">${ICONS.book} <span>Authentic Source: ${escapeHtml(post.reference)}</span></div>`
               : ""
           }
         </div>`
      : "";

  return `${imageHtml}${arabicBoxHtml}${pronunciationHtml}${meaningHtml}${explanationHtml}`;
}

function buildPostCardHtml(post) {
  const cat = getCategoryInfo(post.category);
  const voteInfo = state.votesByPost.get(post.id) || { likes: 0, dislikes: 0, userVote: null };
  const comments = state.commentsByPost.get(post.id) || [];
  const isCommentsOpen = state.openCommentPanels.has(post.id);
  const fullDate = formatDate(post.createdAt);

  return `
    <article class="glass-card dua-card" data-post-id="${escapeHtml(post.id)}">
      <div class="card-header">
        <div class="card-meta">
          <span class="category-badge">${escapeHtml(cat.icon)} ${escapeHtml(cat.name)}</span>
          <span class="card-date" title="Published: ${escapeHtml(fullDate)}">${escapeHtml(timeAgo(post.createdAt))}</span>
        </div>
        <button
          class="btn btn-sm"
          type="button"
          data-action="open-reader"
          data-post-id="${escapeHtml(post.id)}"
          title="Open this post in a distraction-free focus reader"
        >
          ${ICONS.expand} <span>Focus View</span>
        </button>
      </div>

      <h2 class="card-title">${escapeHtml(post.title)}</h2>

      ${buildPostSectionsHtml(post)}

      <div class="card-actions">
        <div class="vote-group">
          <button
            class="action-btn ${voteInfo.userVote === "like" ? "active-like" : ""}"
            type="button"
            data-action="vote"
            data-vote-type="like"
            data-post-id="${escapeHtml(post.id)}"
            title="${voteInfo.userVote === "like" ? "Remove your like" : "Like this Dua"}"
            aria-label="Like this post"
          >
            ${ICONS.like} <span class="like-count">${voteInfo.likes}</span>
          </button>
          <button
            class="action-btn ${voteInfo.userVote === "dislike" ? "active-dislike" : ""}"
            type="button"
            data-action="vote"
            data-vote-type="dislike"
            data-post-id="${escapeHtml(post.id)}"
            title="${voteInfo.userVote === "dislike" ? "Remove your dislike" : "Dislike this post"}"
            aria-label="Dislike this post"
          >
            ${ICONS.dislike} <span class="dislike-count">${voteInfo.dislikes}</span>
          </button>
          <button
            class="action-btn"
            type="button"
            data-action="toggle-comments"
            data-post-id="${escapeHtml(post.id)}"
            title="Show or hide the comment section"
            aria-expanded="${isCommentsOpen}"
          >
            ${ICONS.comment} <span>Comments (<span class="comment-count">${comments.length}</span>)</span>
          </button>
        </div>

        <div class="share-group">
          <button
            class="action-btn"
            type="button"
            data-action="copy-full"
            data-post-id="${escapeHtml(post.id)}"
            title="Copy the full Dua — Arabic, transliteration, meaning and reference"
          >
            ${ICONS.copy} <span>Copy Dua</span>
          </button>
          <button
            class="action-btn"
            type="button"
            data-action="share-native"
            data-post-id="${escapeHtml(post.id)}"
            title="Share using your device's share menu"
          >
            ${ICONS.share} <span>Share</span>
          </button>
          <button
            class="action-btn share-whatsapp"
            type="button"
            data-action="share-whatsapp"
            data-post-id="${escapeHtml(post.id)}"
            title="Share on WhatsApp"
            aria-label="Share on WhatsApp"
          >
            ${ICONS.whatsapp} <span>WhatsApp</span>
          </button>
          <button
            class="action-btn share-facebook"
            type="button"
            data-action="share-facebook"
            data-post-id="${escapeHtml(post.id)}"
            title="Share on Facebook"
            aria-label="Share on Facebook"
          >
            ${ICONS.facebook} <span>Facebook</span>
          </button>
          <button
            class="action-btn"
            type="button"
            data-action="copy-link"
            data-post-id="${escapeHtml(post.id)}"
            title="Copy a direct link to this post"
          >
            ${ICONS.link} <span>Link</span>
          </button>
        </div>
      </div>

      <div class="comments-section ${isCommentsOpen ? "" : "hidden"}" data-comments-panel="${escapeHtml(post.id)}">
        <form class="comment-form" data-comment-form="${escapeHtml(post.id)}">
          <div class="comment-input-wrap">
            <input
              class="comment-input"
              type="text"
              maxlength="1000"
              placeholder="Write a respectful comment…"
              required
              aria-label="Write a comment"
            />
            <span class="comment-counter" aria-hidden="true">0/1000</span>
          </div>
          <button class="btn btn-primary btn-sm" type="submit" title="Post your comment">
            Post
          </button>
        </form>
        <div class="comment-list" data-comment-list="${escapeHtml(post.id)}">
          ${buildCommentsListHtml(comments)}
        </div>
      </div>
    </article>
  `;
}

function buildCommentsListHtml(comments) {
  if (!comments || comments.length === 0) {
    return `<p style="font-size:0.84rem;color:var(--text-muted);text-align:center;padding:0.4rem 0;">
      No comments yet. Be the first to share a benefit.
    </p>`;
  }

  return comments
    .map((c) => {
      const isOwner = state.user && c.uid === state.user.uid;
      return `
        <div class="comment-item">
          <div class="comment-top">
            <span class="comment-author">${escapeHtml(c.authorName || "User")}</span>
            <div style="display:flex;align-items:center;gap:0.5rem;">
              <span class="comment-time" title="${escapeHtml(formatDate(c.createdAt))}">${escapeHtml(timeAgo(c.createdAt))}</span>
              ${
                isOwner
                  ? `<button
                       class="comment-delete-btn"
                       type="button"
                       data-action="delete-comment"
                       data-comment-id="${escapeHtml(c.id)}"
                       title="Delete your comment"
                     >Delete</button>`
                  : ""
              }
            </div>
          </div>
          <div class="comment-body">${formatMultilineHtml(c.text)}</div>
        </div>
      `;
    })
    .join("");
}

function updateAllVoteUI() {
  document.querySelectorAll(".dua-card[data-post-id]").forEach((card) => {
    const postId = card.getAttribute("data-post-id");
    const info = state.votesByPost.get(postId) || { likes: 0, dislikes: 0, userVote: null };

    const likeBtn = card.querySelector('[data-vote-type="like"]');
    const dislikeBtn = card.querySelector('[data-vote-type="dislike"]');
    if (likeBtn) {
      likeBtn.classList.toggle("active-like", info.userVote === "like");
      likeBtn.title = info.userVote === "like" ? "Remove your like" : "Like this Dua";
      const countEl = likeBtn.querySelector(".like-count");
      if (countEl) countEl.textContent = String(info.likes);
    }
    if (dislikeBtn) {
      dislikeBtn.classList.toggle("active-dislike", info.userVote === "dislike");
      dislikeBtn.title = info.userVote === "dislike" ? "Remove your dislike" : "Dislike this post";
      const countEl = dislikeBtn.querySelector(".dislike-count");
      if (countEl) countEl.textContent = String(info.dislikes);
    }
  });
}

function updateAllCommentsUI() {
  document.querySelectorAll(".dua-card[data-post-id]").forEach((card) => {
    const postId = card.getAttribute("data-post-id");
    const comments = state.commentsByPost.get(postId) || [];
    const countEl = card.querySelector(".comment-count");
    if (countEl) countEl.textContent = String(comments.length);

    const listEl = card.querySelector(`[data-comment-list="${CSS.escape(postId)}"]`);
    if (listEl) {
      listEl.innerHTML = buildCommentsListHtml(comments);
    }
  });
}

// ============================================================================
// Card Actions (Event Delegation)
// ============================================================================
function getPostShareUrl(postId) {
  const url = new URL(window.location.href);
  url.searchParams.set("post", postId);
  return url.toString();
}

function buildFormattedDuaText(post) {
  const pronunciation = getPostPronunciation(post);
  const meaning = getPostMeaning(post);
  const lines = [`${post.title}`];
  if (post.arabicText) lines.push(`\n${post.arabicText}`);
  if (pronunciation) lines.push(`\nTransliteration: ${pronunciation}`);
  if (meaning) lines.push(`\nMeaning: ${meaning}`);
  if (post.reference) lines.push(`\nReference: ${post.reference}`);
  lines.push(`\n${getPostShareUrl(post.id)}`);
  return lines.join("\n");
}

el.postsGrid?.addEventListener("input", (e) => {
  // Live character counter inside every comment field
  const counter = e.target.closest(".comment-input")?.parentElement?.querySelector(".comment-counter");
  if (!counter) return;
  const len = e.target.value.length;
  counter.textContent = `${len}/1000`;
  counter.classList.toggle("limit", len >= 950 && len < 1000);
  counter.classList.toggle("exceeded", len >= 1000);
});

el.postsGrid?.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;

  const action = btn.getAttribute("data-action");
  const postId = btn.getAttribute("data-post-id");
  const post = postId ? state.posts.find((p) => p.id === postId) : null;

  if (action === "reload-page") {
    window.location.reload();
    return;
  }

  if (action === "reset-filters") {
    state.searchQuery = "";
    if (el.searchInput) el.searchInput.value = "";
    el.searchClear?.classList.add("hidden");
    selectCategory("all");
    showToast("Filters cleared — showing all topics.", "info");
    return;
  }

  if (action === "open-reader" && post) {
    openReaderModal(post);
    return;
  }

  if (action === "copy-arabic" && post) {
    const ok = await copyToClipboard(post.arabicText);
    if (ok) flashCopied(btn);
    showToast(ok ? "Arabic text copied." : "Failed to copy.", ok ? "success" : "error");
    return;
  }

  if (action === "copy-full" && post) {
    const ok = await copyToClipboard(buildFormattedDuaText(post));
    if (ok) flashCopied(btn);
    showToast(ok ? "Formatted Dua copied." : "Failed to copy.", ok ? "success" : "error");
    return;
  }

  if (action === "copy-link" && post) {
    const ok = await copyToClipboard(getPostShareUrl(post.id));
    if (ok) flashCopied(btn);
    showToast(ok ? "Link copied to clipboard." : "Failed to copy.", ok ? "success" : "error");
    return;
  }

  if (action === "share-native" && post) {
    const text = buildFormattedDuaText(post);
    if (navigator.share) {
      try {
        await navigator.share({
          title: post.title,
          text,
          url: getPostShareUrl(post.id)
        });
      } catch (err) {
        if (err.name !== "AbortError") {
          const ok = await copyToClipboard(text);
          if (ok) showToast("Dua copied to clipboard for sharing.", "success");
        }
      }
    } else {
      const ok = await copyToClipboard(text);
      showToast(ok ? "Dua copied to clipboard." : "Unable to share.", ok ? "success" : "error");
    }
    return;
  }

  if (action === "share-whatsapp" && post) {
    const text = encodeURIComponent(buildFormattedDuaText(post));
    window.open(`https://wa.me/?text=${text}`, "_blank", "noopener,noreferrer");
    return;
  }

  if (action === "share-facebook" && post) {
    const shareUrl = encodeURIComponent(getPostShareUrl(post.id));
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`,
      "_blank",
      "noopener,noreferrer"
    );
    return;
  }

  if (action === "toggle-comments" && postId) {
    const panel = document.querySelector(`[data-comments-panel="${CSS.escape(postId)}"]`);
    if (!panel) return;
    const isHidden = panel.classList.toggle("hidden");
    btn.setAttribute("aria-expanded", String(!isHidden));
    if (isHidden) {
      state.openCommentPanels.delete(postId);
    } else {
      state.openCommentPanels.add(postId);
      panel.querySelector(".comment-input")?.focus();
    }
    return;
  }

  if (action === "vote" && postId && state.user) {
    const voteType = btn.getAttribute("data-vote-type");
    const voteDocRef = doc(db, "votes", `${postId}_${state.user.uid}`);
    const current = state.votesByPost.get(postId)?.userVote;

    // Instant visual pulse; the real-time listener confirms the numbers.
    btn.classList.remove("vote-pulse");
    void btn.offsetWidth;
    btn.classList.add("vote-pulse");

    try {
      if (current === voteType) {
        await deleteDoc(voteDocRef);
        showToast(voteType === "like" ? "Like removed." : "Dislike removed.", "info");
      } else {
        await setDoc(voteDocRef, {
          postId,
          uid: state.user.uid,
          type: voteType,
          updatedAt: serverTimestamp()
        });
        showToast(voteType === "like" ? "Jazak Allahu khayran — liked!" : "Noted.", "success");
      }
    } catch (err) {
      showToast("Failed to save vote: " + err.message, "error");
    }
    return;
  }

  if (action === "delete-comment") {
    const commentId = btn.getAttribute("data-comment-id");
    if (!commentId) return;
    const ok = await confirmDialog({
      title: "Delete your comment?",
      message: "This comment will be permanently removed for everyone.",
      okText: "Yes, delete it",
      icon: "🗑️"
    });
    if (!ok) return;
    setButtonLoading(btn, true, "Deleting…");
    try {
      await deleteDoc(doc(db, "comments", commentId));
      showToast("Comment deleted.", "info");
    } catch (err) {
      showToast("Failed to delete comment: " + err.message, "error");
      setButtonLoading(btn, false);
    }
  }
});

// Submit Comment Form
el.postsGrid?.addEventListener("submit", async (e) => {
  const form = e.target.closest("[data-comment-form]");
  if (!form || !state.user) return;
  e.preventDefault();

  const postId = form.getAttribute("data-comment-form");
  const input = form.querySelector(".comment-input");
  const submitBtn = form.querySelector("button[type='submit']");
  const counter = form.querySelector(".comment-counter");
  const text = input?.value.trim();

  if (!text) return;

  const post = state.posts.find((p) => p.id === postId);
  const authorName =
    state.user.displayName || state.user.email?.split("@")[0] || "User";

  setButtonLoading(submitBtn, true, "Posting…");
  try {
    await addDoc(collection(db, "comments"), {
      postId,
      postTitle: post?.title || "",
      uid: state.user.uid,
      authorName,
      text,
      createdAt: serverTimestamp()
    });
    input.value = "";
    if (counter) counter.textContent = "0/1000";
    showToast("Comment posted. Jazak Allahu khayran!", "success");
  } catch (err) {
    showToast("Failed to post comment: " + err.message, "error");
  } finally {
    setButtonLoading(submitBtn, false);
  }
});
