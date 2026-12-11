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
// Application State
// ============================================================================
const state = {
  user: null,
  categories: [...DEFAULT_CATEGORIES],
  posts: [],
  votesByPost: new Map(), // postId -> { likes: number, dislikes: number, userVote: 'like'|'dislike'|null }
  commentsByPost: new Map(), // postId -> Array<comment>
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
  categoryPills: document.getElementById("category-pills"),
  mobileCategoryList: document.getElementById("mobile-category-list"),
  postsGrid: document.getElementById("posts-grid"),

  mobileMenuOpen: document.getElementById("mobile-menu-open"),
  mobileMenuClose: document.getElementById("mobile-menu-close"),
  mobileDrawer: document.getElementById("mobile-drawer"),
  mobileDrawerBackdrop: document.getElementById("mobile-drawer-backdrop"),
  bottomSearchFocus: document.getElementById("bottom-search-focus")
};

// Initialize Theme
initTheme("theme-toggle");

// ---- Search normalisation: ignores Arabic harakat & letter variants ----
const norm = (v) =>
  String(v || "")
    .normalize("NFKD")
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
    .replace(/[\u0622\u0623\u0625\u0671]/g, "\u0627")
    .replace(/\u0649/g, "\u064A")
    .toLowerCase();
let searchTimer;

// ---- Saved (bookmarked) posts, stored on this device ----
const readLS = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const writeLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };
state.bookmarks = new Set(readLS("aldaua_saved", []));

// ---- Arabic text size ----
let arScale = Number(readLS("aldaua_ar_scale", 1)) || 1;
const applyArScale = () => document.documentElement.style.setProperty("--ar-scale", arScale);
const stepArScale = (d) => {
  arScale = Math.min(1.6, Math.max(0.8, +(arScale + d).toFixed(2)));
  writeLS("aldaua_ar_scale", arScale);
  applyArScale();
};
applyArScale();
document.getElementById("ar-larger")?.addEventListener("click", () => stepArScale(0.1));
document.getElementById("ar-smaller")?.addEventListener("click", () => stepArScale(-0.1));

// ---- "/" focuses search, Esc clears it ----
document.addEventListener("keydown", (e) => {
  const typing = /input|textarea|select/i.test(document.activeElement?.tagName || "");
  if (e.key === "/" && !typing && !el.userPortal.classList.contains("hidden")) {
    e.preventDefault();
    el.searchInput.focus();
  } else if (e.key === "Escape" && document.activeElement === el.searchInput) {
    el.searchClear.click();
  }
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
  el.loginSubmitBtn.textContent = "লগইন হচ্ছে...";
  try {
    await signInWithEmailAndPassword(
      auth,
      el.loginEmail.value.trim(),
      el.loginPassword.value
    );
    showToast("সফলভাবে সাইন ইন সম্পন্ন হয়েছে।", "success");
  } catch (err) {
    showAuthAlert(getAuthErrorMessage(err), "error");
  } finally {
    el.loginSubmitBtn.disabled = false;
    el.loginSubmitBtn.textContent = "সাইন ইন করুন";
  }
});

el.registerForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearAuthAlert();
  const name = el.registerName.value.trim();
  const email = el.registerEmail.value.trim();
  const password = el.registerPassword.value;

  if (!name) {
    showAuthAlert("অনুগ্রহ করে আপনার নাম লিখুন।", "error");
    return;
  }

  el.registerSubmitBtn.disabled = true;
  el.registerSubmitBtn.textContent = "অ্যাকাউন্ট তৈরি হচ্ছে...";
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: name });
    updateUserHeader(cred.user);
    showToast("অ্যাকাউন্ট সফলভাবে তৈরি হয়েছে!", "success");
  } catch (err) {
    showAuthAlert(getAuthErrorMessage(err), "error");
  } finally {
    el.registerSubmitBtn.disabled = false;
    el.registerSubmitBtn.textContent = "অ্যাকাউন্ট তৈরি করুন";
  }
});

el.forgotPasswordBtn?.addEventListener("click", async () => {
  const email = el.loginEmail.value.trim();
  if (!email) {
    showAuthAlert("পাসওয়ার্ড রিসেট করতে প্রথমে উপরের ঘরে আপনার ইমেইল লিখুন।", "error");
    el.loginEmail.focus();
    return;
  }
  try {
    await sendPasswordResetEmail(auth, email);
    showAuthAlert("পাসওয়ার্ড রিসেট লিংক আপনার ইমেইলে পাঠানো হয়েছে।", "success");
  } catch (err) {
    showAuthAlert(getAuthErrorMessage(err), "error");
  }
});

el.googleSigninBtn?.addEventListener("click", async () => {
  clearAuthAlert();
  el.googleSigninBtn.disabled = true;
  try {
    await signInWithPopup(auth, googleProvider);
    showToast("Google দিয়ে সফলভাবে সাইন ইন হয়েছে।", "success");
  } catch (err) {
    showAuthAlert(getAuthErrorMessage(err), "error");
  } finally {
    el.googleSigninBtn.disabled = false;
  }
});

async function handleSignOut() {
  try {
    await signOut(auth);
    showToast("সফলভাবে লগআউট হয়েছেন।", "info");
  } catch (err) {
    showToast("লগআউট করতে সমস্যা হয়েছে।", "error");
  }
}

el.logoutBtn?.addEventListener("click", handleSignOut);
el.mobileLogoutBtn?.addEventListener("click", () => {
  setDrawerOpen(false);
  handleSignOut();
});

function updateUserHeader(user) {
  if (!user) return;
  const displayName = user.displayName || user.email?.split("@")[0] || "ব্যবহারকারী";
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

  // 1. Categories Listener (merges Firestore custom categories with Salafi defaults)
  const unsubCats = onSnapshot(
    collection(db, "categories"),
    (snapshot) => {
      const merged = new Map();
      DEFAULT_CATEGORIES.forEach((cat) => merged.set(cat.id, { ...cat }));
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        merged.set(docSnap.id, {
          id: docSnap.id,
          nameBn: data.nameBn || docSnap.id,
          nameEn: data.nameEn || "",
          icon: data.icon || "📚",
          order: typeof data.order === "number" ? data.order : 99
        });
      });
      state.categories = Array.from(merged.values()).sort((a, b) => a.order - b.order);
      renderCategories();
      renderPosts();
    },
    (err) => {
      console.warn("Categories listener:", err.message);
      renderCategories();
    }
  );

  // 2. Posts Listener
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
          target.style.borderColor = "var(--gold-accent)";
          state.highlightPostId = null;
        }
      }
    },
    (err) => {
      console.error("Posts listener error:", err);
      el.postsGrid.innerHTML = `
        <div class="glass-card empty-state">
          <div class="empty-icon">⚠️</div>
          <h3>তথ্য লোড করতে সমস্যা হয়েছে</h3>
          <p style="color:var(--text-muted);margin-top:0.4rem;">${escapeHtml(err.message)}</p>
        </div>
      `;
    }
  );

  // 3. Votes Listener (single collection listener for all like/dislike counts)
  const unsubVotes = onSnapshot(
    collection(db, "votes"),
    (snapshot) => {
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
    },
    (err) => console.warn("Votes listener:", err.message)
  );

  // 4. Comments Listener
  const unsubComments = onSnapshot(
    collection(db, "comments"),
    (snapshot) => {
      const map = new Map();
      snapshot.forEach((docSnap) => {
        const c = { id: docSnap.id, ...docSnap.data() };
        if (!c.postId) return;
        if (!map.has(c.postId)) map.set(c.postId, []);
        map.get(c.postId).push(c);
      });

      // Sort newest first inside each post
      map.forEach((arr) => {
        arr.sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
      });

      state.commentsByPost = map;
      updateAllCommentsUI();
    },
    (err) => console.warn("Comments listener:", err.message)
  );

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
      nameBn: catId || "অন্যান্য",
      nameEn: "",
      icon: "📖"
    }
  );
}

function selectCategory(catId) {
  state.activeCategory = catId;
  renderCategories();
  renderPosts();

  // Sync mobile bottom nav active indicators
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
       <span>📚 সকল বিষয়</span>
       <span class="cat-count">${state.posts.length}</span>
     </button>`,
    `<button class="cat-pill ${state.activeCategory === "saved" ? "active" : ""}" data-cat="saved" type="button">
       <span>⭐ সংরক্ষিত</span>
       <span class="cat-count">${state.bookmarks.size}</span>
     </button>`,
    ...state.categories.map((cat) => {
      const count = counts.get(cat.id) || 0;
      const active = state.activeCategory === cat.id ? "active" : "";
      return `
        <button class="cat-pill ${active}" data-cat="${escapeHtml(cat.id)}" type="button">
          <span>${escapeHtml(cat.icon)} ${escapeHtml(cat.nameBn)}</span>
          <span class="cat-count">${count}</span>
        </button>
      `;
    })
  ].join("");

  el.categoryPills.innerHTML = pillsHtml;
  el.categoryPills.querySelectorAll("[data-cat]").forEach((btn) => {
    btn.addEventListener("click", () => selectCategory(btn.getAttribute("data-cat")));
  });

  // Mobile drawer list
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
  const raw = e.target.value.trim();
  state.searchQuery = norm(raw);
  el.searchClear.classList.toggle("hidden", !raw);
  clearTimeout(searchTimer);
  searchTimer = setTimeout(renderPosts, 120);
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
    if (state.activeCategory === "saved") {
      if (!state.bookmarks.has(post.id)) return false;
    } else if (state.activeCategory !== "all" && post.category !== state.activeCategory) {
      return false;
    }
    if (!q) return true;
    const cat = getCategoryInfo(post.category);
    const haystack = [
      post.title,
      post.arabicText,
      post.pronunciationBn,
      post.meaningBn,
      post.explanation,
      post.reference,
      cat.nameBn,
      cat.nameEn
    ]
      .filter(Boolean)
      .join(" ");
    return norm(haystack).includes(q);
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
  const meta = document.getElementById("result-meta");
  if (meta) {
    const raw = el.searchInput.value.trim();
    meta.textContent = raw ? `“${raw}” এর জন্য ${posts.length.toLocaleString("bn-BD")}টি ফলাফল পাওয়া গেছে` : "";
  }

  if (posts.length === 0) {
    el.postsGrid.innerHTML = `
      <div class="glass-card empty-state">
        <div class="empty-icon">🕌</div>
        <h3>কোনো দোয়া বা প্রবন্ধ পাওয়া যায়নি</h3>
        <p style="color:var(--text-muted);margin-top:0.45rem;">
          ${
            state.posts.length === 0
              ? "অ্যাডমিন প্যানেল থেকে নতুন সহীহ দোয়া ও মাসআলা প্রকাশ করা হলে এখানে দেখা যাবে।"
              : "অন্য কোনো কীওয়ার্ড দিয়ে খুঁজুন অথবা 'সকল বিষয়' নির্বাচন করুন।"
          }
        </p>
      </div>
    `;
    return;
  }

  el.postsGrid.innerHTML = posts.map((post) => buildPostCardHtml(post)).join("");
}

function buildPostCardHtml(post) {
  const cat = getCategoryInfo(post.category);
  const voteInfo = state.votesByPost.get(post.id) || { likes: 0, dislikes: 0, userVote: null };
  const comments = state.commentsByPost.get(post.id) || [];
  const isCommentsOpen = state.openCommentPanels.has(post.id);

  const imageHtml = post.imageUrl
    ? `<div class="card-image-wrap">
         <img src="${escapeHtml(post.imageUrl)}" alt="${escapeHtml(post.title)}" loading="lazy" />
       </div>`
    : "";

  const arabicBoxHtml = post.arabicText
    ? `<div class="arabic-box">
         <div class="arabic-box-top">
           <span class="section-tag">✦ আরবি মতন (العربية)</span>
           <button
             class="btn btn-sm"
             type="button"
             data-action="copy-arabic"
             data-post-id="${escapeHtml(post.id)}"
           >
             📋 আরবি কপি
           </button>
         </div>
         <div class="arabic-text" dir="rtl" lang="ar">${formatMultilineHtml(post.arabicText)}</div>
       </div>`
    : "";

  const pronunciationHtml = post.pronunciationBn
    ? `<div class="pronunciation-box">
         <div class="box-label">🗣️ বাংলা উচ্চারণ</div>
         <div class="pronunciation-text"><strong>উচ্চারণ:</strong> ${formatMultilineHtml(post.pronunciationBn)}</div>
       </div>`
    : "";

  const meaningHtml = post.meaningBn
    ? `<div class="meaning-box">
         <div class="box-label">🌿 বাংলা অর্থ</div>
         <div class="meaning-text"><strong>অর্থ:</strong> ${formatMultilineHtml(post.meaningBn)}</div>
       </div>`
    : "";

  const explanationHtml =
    post.explanation || post.reference
      ? `<div class="explanation-box">
           ${
             post.explanation
               ? `<div class="box-label">📖 ব্যাখ্যা ও মাসআলা</div>
                  <div class="explanation-text">${formatMultilineHtml(post.explanation)}</div>`
               : ""
           }
           ${
             post.reference
               ? `<div class="reference-badge">📚 দলিল ও সূত্র: ${escapeHtml(post.reference)}</div>`
               : ""
           }
         </div>`
      : "";

  return `
    <article class="glass-card dua-card" data-post-id="${escapeHtml(post.id)}">
      <div class="card-header">
        <div class="card-meta">
          <span class="category-badge">${escapeHtml(cat.icon)} ${escapeHtml(cat.nameBn)}</span>
          <span class="card-date">${escapeHtml(formatDate(post.createdAt))}</span>
        </div>
      </div>

      <h2 class="card-title">${escapeHtml(post.title)}</h2>

      ${imageHtml}
      ${arabicBoxHtml}
      ${pronunciationHtml}
      ${meaningHtml}
      ${explanationHtml}

      <div class="card-actions">
        <div class="vote-group">
          <button
            class="action-btn ${voteInfo.userVote === "like" ? "active-like" : ""}"
            type="button"
            data-action="vote"
            data-vote-type="like"
            data-post-id="${escapeHtml(post.id)}"
          >
            👍 <span class="like-count">${voteInfo.likes}</span>
          </button>
          <button
            class="action-btn ${voteInfo.userVote === "dislike" ? "active-dislike" : ""}"
            type="button"
            data-action="vote"
            data-vote-type="dislike"
            data-post-id="${escapeHtml(post.id)}"
          >
            👎 <span class="dislike-count">${voteInfo.dislikes}</span>
          </button>
          <button
            class="action-btn"
            type="button"
            data-action="toggle-comments"
            data-post-id="${escapeHtml(post.id)}"
          >
            💬 মন্তব্য (<span class="comment-count">${comments.length}</span>)
          </button>
        </div>

        <div class="share-group">
          <button
            class="action-btn ${state.bookmarks.has(post.id) ? "active-saved" : ""}"
            type="button"
            data-action="bookmark"
            data-post-id="${escapeHtml(post.id)}"
          >${state.bookmarks.has(post.id) ? "★ সংরক্ষিত" : "☆ সংরক্ষণ"}</button>
          <button
            class="action-btn"
            type="button"
            data-action="copy-full"
            data-post-id="${escapeHtml(post.id)}"
            title="সম্পূর্ণ দোয়া কপি করুন"
          >
            📄 সম্পূর্ণ কপি
          </button>
          <button
            class="action-btn"
            type="button"
            data-action="share-native"
            data-post-id="${escapeHtml(post.id)}"
            title="শেয়ার করুন"
          >
            📤 শেয়ার
          </button>
          <button
            class="action-btn"
            type="button"
            data-action="share-whatsapp"
            data-post-id="${escapeHtml(post.id)}"
            title="হোয়াটসঅ্যাপে শেয়ার"
          >
            WhatsApp
          </button>
          <button
            class="action-btn"
            type="button"
            data-action="share-facebook"
            data-post-id="${escapeHtml(post.id)}"
            title="ফেসবুকে শেয়ার"
          >
            Facebook
          </button>
          <button
            class="action-btn"
            type="button"
            data-action="copy-link"
            data-post-id="${escapeHtml(post.id)}"
            title="লিংক কপি করুন"
          >
            🔗 লিংক
          </button>
        </div>
      </div>

      <div class="comments-section ${isCommentsOpen ? "" : "hidden"}" data-comments-panel="${escapeHtml(post.id)}">
        <form class="comment-form" data-comment-form="${escapeHtml(post.id)}">
          <input
            class="comment-input"
            type="text"
            maxlength="1000"
            placeholder="আপনার সুন্দর মন্তব্য লিখুন..."
            required
          />
          <button class="btn btn-primary btn-sm" type="submit">পাঠান</button>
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
      এখনো কোনো মন্তব্য নেই। প্রথম মন্তব্যটি করুন।
    </p>`;
  }

  return comments
    .map((c) => {
      const isOwner = state.user && c.uid === state.user.uid;
      return `
        <div class="comment-item">
          <div class="comment-top">
            <span class="comment-author">${escapeHtml(c.authorName || "ব্যবহারকারী")}</span>
            <div style="display:flex;align-items:center;gap:0.5rem;">
              <span class="comment-time">${escapeHtml(formatDate(c.createdAt))}</span>
              ${
                isOwner
                  ? `<button
                       class="comment-delete-btn"
                       type="button"
                       data-action="delete-comment"
                       data-comment-id="${escapeHtml(c.id)}"
                     >মুছুন</button>`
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
  const lines = [`📌 ${post.title}`];
  if (post.arabicText) lines.push(`\n${post.arabicText}`);
  if (post.pronunciationBn) lines.push(`\nউচ্চারণ: ${post.pronunciationBn}`);
  if (post.meaningBn) lines.push(`\nঅর্থ: ${post.meaningBn}`);
  if (post.reference) lines.push(`\nদলিল: ${post.reference}`);
  lines.push(`\n🔗 ${getPostShareUrl(post.id)}`);
  return lines.join("\n");
}

el.postsGrid?.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;

  const action = btn.getAttribute("data-action");
  const postId = btn.getAttribute("data-post-id");
  const post = postId ? state.posts.find((p) => p.id === postId) : null;

  if (action === "copy-arabic" && post) {
    const ok = await copyToClipboard(post.arabicText);
    showToast(ok ? "আরবি মতন কপি হয়েছে।" : "কপি করা যায়নি।", ok ? "success" : "error");
    return;
  }

  if (action === "copy-full" && post) {
    const ok = await copyToClipboard(buildFormattedDuaText(post));
    showToast(ok ? "সম্পূর্ণ দোয়া কপি হয়েছে।" : "কপি করা যায়নি।", ok ? "success" : "error");
    return;
  }

  if (action === "copy-link" && post) {
    const ok = await copyToClipboard(getPostShareUrl(post.id));
    showToast(ok ? "লিংক কপি হয়েছে।" : "কপি করা যায়নি।", ok ? "success" : "error");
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
          if (ok) showToast("দোয়াটি কপি হয়েছে, এখন শেয়ার করুন।", "success");
        }
      }
    } else {
      const ok = await copyToClipboard(text);
      showToast(ok ? "দোয়াটি ক্লিপবোর্ডে কপি হয়েছে।" : "শেয়ার করা যায়নি।", ok ? "success" : "error");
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

  if (action === "bookmark" && postId) {
    const saved = !state.bookmarks.has(postId);
    saved ? state.bookmarks.add(postId) : state.bookmarks.delete(postId);
    writeLS("aldaua_saved", [...state.bookmarks]);
    showToast(saved ? "সংরক্ষণ তালিকায় যোগ হয়েছে।" : "সংরক্ষণ তালিকা থেকে সরানো হয়েছে।", "success");
    renderCategories();
    if (state.activeCategory === "saved") renderPosts();
    else {
      btn.classList.toggle("active-saved", saved);
      btn.textContent = saved ? "★ সংরক্ষিত" : "☆ সংরক্ষণ";
    }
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
      showToast("ভোট সংরক্ষণে সমস্যা হয়েছে: " + err.message, "error");
    }
    return;
  }

  if (action === "delete-comment") {
    const commentId = btn.getAttribute("data-comment-id");
    if (!commentId) return;
    try {
      await deleteDoc(doc(db, "comments", commentId));
      showToast("মন্তব্য মুছে ফেলা হয়েছে।", "info");
    } catch (err) {
      showToast("মন্তব্য মোছা যায়নি: " + err.message, "error");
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
    state.user.displayName || state.user.email?.split("@")[0] || "ব্যবহারকারী";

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
    showToast("মন্তব্য প্রকাশিত হয়েছে।", "success");
  } catch (err) {
    showToast("মন্তব্য পাঠানো যায়নি: " + err.message, "error");
  } finally {
    submitBtn.disabled = false;
  }
});

