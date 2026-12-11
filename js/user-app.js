import {
  auth,
  db,
  googleProvider,
  DEFAULT_CATEGORIES,
  escapeHtml,
  formatMultilineHtml,
  formatDate,
  showToast,
  copyToClipboard,
  initTheme,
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
  book: '<svg class="icon-svg icon-svg-sm" viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>'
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
  unsubscribers: []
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

  mobileMenuOpen: document.getElementById("mobile-menu-open"),
  mobileMenuClose: document.getElementById("mobile-menu-close"),
  mobileDrawer: document.getElementById("mobile-drawer"),
  mobileDrawerBackdrop: document.getElementById("mobile-drawer-backdrop"),
  bottomSearchFocus: document.getElementById("bottom-search-focus")
};

// Initialize Theme & Arabic Font Scale
initTheme("theme-toggle");

const SCALE_KEY = "salafi_ar_font_scale";
let arScale = parseFloat(localStorage.getItem(SCALE_KEY) || "1");
if (Number.isNaN(arScale) || arScale < 0.8 || arScale > 1.5) arScale = 1;
document.documentElement.style.setProperty("--ar-scale", String(arScale));

function updateArabicScale(next) {
  arScale = Math.min(1.45, Math.max(0.85, Number(next.toFixed(2))));
  document.documentElement.style.setProperty("--ar-scale", String(arScale));
  localStorage.setItem(SCALE_KEY, String(arScale));
}

el.arFontDec?.addEventListener("click", () => updateArabicScale(arScale - 0.1));
el.arFontReset?.addEventListener("click", () => updateArabicScale(1));
el.arFontInc?.addEventListener("click", () => updateArabicScale(arScale + 0.1));

// ============================================================================
// Focus Reader Modal
// ============================================================================
function openReaderModal(post) {
  const cat = getCategoryInfo(post.category);
  el.readerModalCat.textContent = `${cat.icon} ${cat.name}`;
  el.readerModalTitle.textContent = post.title;
  el.readerModalBody.innerHTML = buildPostSectionsHtml(post);
  el.readerModalBackdrop.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeReaderModal() {
  el.readerModalBackdrop.classList.add("hidden");
  document.body.style.overflow = "";
}

el.readerModalClose?.addEventListener("click", closeReaderModal);
el.readerModalBackdrop?.addEventListener("click", (e) => {
  if (e.target === el.readerModalBackdrop) closeReaderModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !el.readerModalBackdrop.classList.contains("hidden")) {
    closeReaderModal();
  }
});

el.readerModalBody?.addEventListener("click", async (e) => {
  const copyBtn = e.target.closest('[data-action="copy-arabic"]');
  if (!copyBtn) return;
  const postId = copyBtn.getAttribute("data-post-id");
  const post = state.posts.find((p) => p.id === postId);
  if (!post) return;
  const ok = await copyToClipboard(post.arabicText);
  showToast(ok ? "Arabic text copied." : "Failed to copy.", ok ? "success" : "error");
});

// ============================================================================
// Mobile Drawer & Navigation Controls
// ============================================================================
function setDrawerOpen(isOpen) {
  el.mobileDrawer.classList.toggle("open", isOpen);
  el.mobileDrawerBackdrop.classList.toggle("open", isOpen);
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

// ============================================================================
// Auth UI & Handlers
// ============================================================================
function showAuthAlert(msg, type = "error") {
  el.authAlert.textContent = msg;
  el.authAlert.className = `alert-box ${type === "success" ? "alert-success" : "alert-error"}`;
  el.authAlert.classList.remove("hidden");
}

function clearAuthAlert() {
  el.authAlert.classList.add("hidden");
  el.authAlert.textContent = "";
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
  el.loginSubmitBtn.disabled = true;
  el.loginSubmitBtn.textContent = "Signing in...";
  try {
    await signInWithEmailAndPassword(
      auth,
      el.loginEmail.value.trim(),
      el.loginPassword.value
    );
    showToast("Signed in successfully.", "success");
  } catch (err) {
    showAuthAlert(getAuthErrorMessage(err), "error");
  } finally {
    el.loginSubmitBtn.disabled = false;
    el.loginSubmitBtn.textContent = "Sign In";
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
    return;
  }

  el.registerSubmitBtn.disabled = true;
  el.registerSubmitBtn.textContent = "Creating account...";
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: name });
    updateUserHeader(cred.user);
    showToast("Account created successfully!", "success");
  } catch (err) {
    showAuthAlert(getAuthErrorMessage(err), "error");
  } finally {
    el.registerSubmitBtn.disabled = false;
    el.registerSubmitBtn.textContent = "Create Account";
  }
});

el.forgotPasswordBtn?.addEventListener("click", async () => {
  const email = el.loginEmail.value.trim();
  if (!email) {
    showAuthAlert("Please enter your email address first to reset your password.", "error");
    el.loginEmail.focus();
    return;
  }
  try {
    await sendPasswordResetEmail(auth, email);
    showAuthAlert("Password reset link sent to your email.", "success");
  } catch (err) {
    showAuthAlert(getAuthErrorMessage(err), "error");
  }
});

el.googleSigninBtn?.addEventListener("click", async () => {
  clearAuthAlert();
  el.googleSigninBtn.disabled = true;
  try {
    await signInWithPopup(auth, googleProvider);
    showToast("Signed in with Google.", "success");
  } catch (err) {
    showAuthAlert(getAuthErrorMessage(err), "error");
  } finally {
    el.googleSigninBtn.disabled = false;
  }
});

async function handleSignOut() {
  try {
    await signOut(auth);
    showToast("Signed out successfully.", "info");
  } catch {
    showToast("Failed to sign out.", "error");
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

onAuthStateChanged(auth, (user) => {
  state.user = user;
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
          target.style.borderColor = "var(--gold-500)";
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

  el.statTotalPosts.textContent = String(state.posts.length);
  el.statCategoriesCount.textContent = String(state.categories.length);

  const pillsHtml = [
    `<button class="cat-pill ${state.activeCategory === "all" ? "active" : ""}" data-cat="all" type="button">
       <span>All Topics</span>
       <span class="cat-count">${state.posts.length}</span>
     </button>`,
    ...state.categories.map((cat) => {
      const count = counts.get(cat.id) || 0;
      const active = state.activeCategory === cat.id ? "active" : "";
      return `
        <button class="cat-pill ${active}" data-cat="${escapeHtml(cat.id)}" type="button">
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

el.searchInput?.addEventListener("input", (e) => {
  state.searchQuery = e.target.value.trim().toLowerCase();
  el.searchClear.classList.toggle("hidden", !state.searchQuery);
  renderPosts();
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
  el.statVisiblePosts.textContent = String(posts.length);

  if (posts.length === 0) {
    el.postsGrid.innerHTML = `
      <div class="glass-card empty-state">
        <div class="empty-icon">🕌</div>
        <h3>No Duas or articles found</h3>
        <p style="color:var(--text-muted);margin-top:0.45rem;">
          ${
            state.posts.length === 0
              ? "Posts published from the Admin Dashboard will appear here in real time."
              : "Try another search keyword or select All Topics."
          }
        </p>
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

  return `
    <article class="glass-card dua-card" data-post-id="${escapeHtml(post.id)}">
      <div class="card-header">
        <div class="card-meta">
          <span class="category-badge">${escapeHtml(cat.icon)} ${escapeHtml(cat.name)}</span>
          <span class="card-date">${escapeHtml(formatDate(post.createdAt))}</span>
        </div>
        <button
          class="btn btn-sm"
          type="button"
          data-action="open-reader"
          data-post-id="${escapeHtml(post.id)}"
          title="Open Focus Reader"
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
          >
            ${ICONS.like} <span class="like-count">${voteInfo.likes}</span>
          </button>
          <button
            class="action-btn ${voteInfo.userVote === "dislike" ? "active-dislike" : ""}"
            type="button"
            data-action="vote"
            data-vote-type="dislike"
            data-post-id="${escapeHtml(post.id)}"
          >
            ${ICONS.dislike} <span class="dislike-count">${voteInfo.dislikes}</span>
          </button>
          <button
            class="action-btn"
            type="button"
            data-action="toggle-comments"
            data-post-id="${escapeHtml(post.id)}"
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
            title="Copy full Dua"
          >
            ${ICONS.copy} <span>Copy Dua</span>
          </button>
          <button
            class="action-btn"
            type="button"
            data-action="share-native"
            data-post-id="${escapeHtml(post.id)}"
            title="Share"
          >
            ${ICONS.share} <span>Share</span>
          </button>
          <button
            class="action-btn"
            type="button"
            data-action="share-whatsapp"
            data-post-id="${escapeHtml(post.id)}"
            title="Share on WhatsApp"
          >
            WhatsApp
          </button>
          <button
            class="action-btn"
            type="button"
            data-action="share-facebook"
            data-post-id="${escapeHtml(post.id)}"
            title="Share on Facebook"
          >
            Facebook
          </button>
          <button
            class="action-btn"
            type="button"
            data-action="copy-link"
            data-post-id="${escapeHtml(post.id)}"
            title="Copy link"
          >
            ${ICONS.link} <span>Link</span>
          </button>
        </div>
      </div>

      <div class="comments-section ${isCommentsOpen ? "" : "hidden"}" data-comments-panel="${escapeHtml(post.id)}">
        <form class="comment-form" data-comment-form="${escapeHtml(post.id)}">
          <input
            class="comment-input"
            type="text"
            maxlength="1000"
            placeholder="Write a comment..."
            required
          />
          <button class="btn btn-primary btn-sm" type="submit">Post</button>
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
      No comments yet. Be the first to comment.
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
              <span class="comment-time">${escapeHtml(formatDate(c.createdAt))}</span>
              ${
                isOwner
                  ? `<button
                       class="comment-delete-btn"
                       type="button"
                       data-action="delete-comment"
                       data-comment-id="${escapeHtml(c.id)}"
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
      const countEl = likeBtn.querySelector(".like-count");
      if (countEl) countEl.textContent = String(info.likes);
    }
    if (dislikeBtn) {
      dislikeBtn.classList.toggle("active-dislike", info.userVote === "dislike");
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

el.postsGrid?.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;

  const action = btn.getAttribute("data-action");
  const postId = btn.getAttribute("data-post-id");
  const post = postId ? state.posts.find((p) => p.id === postId) : null;

  if (action === "open-reader" && post) {
    openReaderModal(post);
    return;
  }

  if (action === "copy-arabic" && post) {
    const ok = await copyToClipboard(post.arabicText);
    showToast(ok ? "Arabic text copied." : "Failed to copy.", ok ? "success" : "error");
    return;
  }

  if (action === "copy-full" && post) {
    const ok = await copyToClipboard(buildFormattedDuaText(post));
    showToast(ok ? "Formatted Dua copied." : "Failed to copy.", ok ? "success" : "error");
    return;
  }

  if (action === "copy-link" && post) {
    const ok = await copyToClipboard(getPostShareUrl(post.id));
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
    if (isHidden) {
      state.openCommentPanels.delete(postId);
    } else {
      state.openCommentPanels.add(postId);
    }
    return;
  }

  if (action === "vote" && postId && state.user) {
    const voteType = btn.getAttribute("data-vote-type");
    const voteDocRef = doc(db, "votes", `${postId}_${state.user.uid}`);
    const current = state.votesByPost.get(postId)?.userVote;

    try {
      if (current === voteType) {
        await deleteDoc(voteDocRef);
      } else {
        await setDoc(voteDocRef, {
          postId,
          uid: state.user.uid,
          type: voteType,
          updatedAt: serverTimestamp()
        });
      }
    } catch (err) {
      showToast("Failed to save vote: " + err.message, "error");
    }
    return;
  }

  if (action === "delete-comment") {
    const commentId = btn.getAttribute("data-comment-id");
    if (!commentId) return;
    try {
      await deleteDoc(doc(db, "comments", commentId));
      showToast("Comment deleted.", "info");
    } catch (err) {
      showToast("Failed to delete comment: " + err.message, "error");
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
  const text = input?.value.trim();

  if (!text) return;

  const post = state.posts.find((p) => p.id === postId);
  const authorName =
    state.user.displayName || state.user.email?.split("@")[0] || "User";

  submitBtn.disabled = true;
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
    showToast("Comment posted.", "success");
  } catch (err) {
    showToast("Failed to post comment: " + err.message, "error");
  } finally {
    submitBtn.disabled = false;
  }
});
