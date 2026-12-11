import {
  auth,
  db,
  googleProvider,
  IMGBB_API_KEY,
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
  signInWithPopup,
  signOut
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js";

import {
  collection,
  doc,
  getDoc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";

// ============================================================================
// Admin State
// ============================================================================
const state = {
  user: null,
  isAdmin: false,
  categories: [...DEFAULT_CATEGORIES],
  customCategoryIds: new Set(),
  posts: [],
  comments: [],
  postSearch: "",
  commentSearch: "",
  unsubscribers: []
};

// ============================================================================
// DOM Elements
// ============================================================================
const el = {
  adminLoading: document.getElementById("admin-loading"),
  adminAuthGate: document.getElementById("admin-auth-gate"),
  adminDenied: document.getElementById("admin-denied"),
  adminDashboard: document.getElementById("admin-dashboard"),
  adminLogoutBtn: document.getElementById("admin-logout-btn"),

  adminAuthAlert: document.getElementById("admin-auth-alert"),
  adminLoginForm: document.getElementById("admin-login-form"),
  adminEmail: document.getElementById("admin-email"),
  adminPassword: document.getElementById("admin-password"),
  adminLoginSubmit: document.getElementById("admin-login-submit"),
  adminGoogleBtn: document.getElementById("admin-google-btn"),

  deniedEmail: document.getElementById("denied-email"),
  deniedUid: document.getElementById("denied-uid"),
  copyUidBtn: document.getElementById("copy-uid-btn"),
  deniedLogoutBtn: document.getElementById("denied-logout-btn"),

  adminNameDisplay: document.getElementById("admin-name-display"),
  statPosts: document.getElementById("admin-stat-posts"),
  statComments: document.getElementById("admin-stat-comments"),
  statCats: document.getElementById("admin-stat-cats"),
  seedSampleBtn: document.getElementById("seed-sample-btn"),

  tabPanelPosts: document.getElementById("tab-panel-posts"),
  tabPanelCategories: document.getElementById("tab-panel-categories"),
  tabPanelComments: document.getElementById("tab-panel-comments"),

  formModeTitle: document.getElementById("form-mode-title"),
  cancelEditBtn: document.getElementById("cancel-edit-btn"),
  postForm: document.getElementById("post-form"),
  postEditId: document.getElementById("post-edit-id"),
  postCategory: document.getElementById("post-category"),
  postTitle: document.getElementById("post-title"),
  postArabic: document.getElementById("post-arabic"),
  arabicLivePreviewWrap: document.getElementById("arabic-live-preview-wrap"),
  arabicLivePreview: document.getElementById("arabic-live-preview"),
  postPronunciation: document.getElementById("post-pronunciation"),
  postMeaning: document.getElementById("post-meaning"),
  postExplanation: document.getElementById("post-explanation"),
  postReference: document.getElementById("post-reference"),

  postImageFile: document.getElementById("post-image-file"),
  uploadStatusText: document.getElementById("upload-status-text"),
  uploadProgressWrap: document.getElementById("upload-progress-wrap"),
  uploadProgressFill: document.getElementById("upload-progress-fill"),
  postImageUrl: document.getElementById("post-image-url"),
  adminImagePreviewWrap: document.getElementById("admin-image-preview-wrap"),
  adminImagePreview: document.getElementById("admin-image-preview"),
  removeImageBtn: document.getElementById("remove-image-btn"),
  postSubmitBtn: document.getElementById("post-submit-btn"),

  adminPostSearch: document.getElementById("admin-post-search"),
  adminPostList: document.getElementById("admin-post-list"),

  categoryForm: document.getElementById("category-form"),
  catId: document.getElementById("cat-id"),
  catNameBn: document.getElementById("cat-name-bn"),
  catNameEn: document.getElementById("cat-name-en"),
  catIcon: document.getElementById("cat-icon"),
  catOrder: document.getElementById("cat-order"),
  categoryManagerList: document.getElementById("category-manager-list"),

  adminCommentSearch: document.getElementById("admin-comment-search"),
  adminCommentList: document.getElementById("admin-comment-list")
};

initTheme("theme-toggle");

// ============================================================================
// Admin Tabs Switching
// ============================================================================
document.querySelectorAll("[data-admin-tab]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const tab = btn.getAttribute("data-admin-tab");
    document.querySelectorAll("[data-admin-tab]").forEach((b) => {
      b.classList.toggle("active", b === btn);
    });
    el.tabPanelPosts.classList.toggle("hidden", tab !== "posts");
    el.tabPanelCategories.classList.toggle("hidden", tab !== "categories");
    el.tabPanelComments.classList.toggle("hidden", tab !== "comments");
  });
});

// ============================================================================
// Authentication & Admin Collection Verification
// ============================================================================
function showAdminAuthError(msg) {
  el.adminAuthAlert.textContent = msg;
  el.adminAuthAlert.className = "alert-box alert-error";
  el.adminAuthAlert.classList.remove("hidden");
}

el.adminLoginForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  el.adminAuthAlert.classList.add("hidden");
  el.adminLoginSubmit.disabled = true;
  el.adminLoginSubmit.textContent = "যাচাই হচ্ছে...";
  try {
    await signInWithEmailAndPassword(
      auth,
      el.adminEmail.value.trim(),
      el.adminPassword.value
    );
  } catch (err) {
    showAdminAuthError(getAuthErrorMessage(err));
  } finally {
    el.adminLoginSubmit.disabled = false;
    el.adminLoginSubmit.textContent = "অ্যাডমিন লগইন";
  }
});

el.adminGoogleBtn?.addEventListener("click", async () => {
  el.adminAuthAlert.classList.add("hidden");
  el.adminGoogleBtn.disabled = true;
  try {
    await signInWithPopup(auth, googleProvider);
  } catch (err) {
    showAdminAuthError(getAuthErrorMessage(err));
  } finally {
    el.adminGoogleBtn.disabled = false;
  }
});

async function handleSignOut() {
  await signOut(auth);
  showToast("লগআউট সম্পন্ন হয়েছে।", "info");
}

el.adminLogoutBtn?.addEventListener("click", handleSignOut);
el.deniedLogoutBtn?.addEventListener("click", handleSignOut);

el.copyUidBtn?.addEventListener("click", async () => {
  const uid = el.deniedUid.textContent.trim();
  const ok = await copyToClipboard(uid);
  showToast(ok ? "UID কপি হয়েছে।" : "কপি করা যায়নি।", ok ? "success" : "error");
});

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

onAuthStateChanged(auth, async (user) => {
  cleanupListeners();
  state.user = user;
  state.isAdmin = false;

  el.adminLoading.classList.remove("hidden");
  el.adminAuthGate.classList.add("hidden");
  el.adminDenied.classList.add("hidden");
  el.adminDashboard.classList.add("hidden");
  el.adminLogoutBtn.classList.add("hidden");

  if (!user) {
    el.adminLoading.classList.add("hidden");
    el.adminAuthGate.classList.remove("hidden");
    return;
  }

  try {
    const adminDocSnap = await getDoc(doc(db, "admins", user.uid));
    if (adminDocSnap.exists()) {
      state.isAdmin = true;
      el.adminLoading.classList.add("hidden");
      el.adminDashboard.classList.remove("hidden");
      el.adminLogoutBtn.classList.remove("hidden");
      el.adminNameDisplay.textContent =
        user.displayName || user.email?.split("@")[0] || "অ্যাডমিন";
      startAdminListeners();
    } else {
      el.adminLoading.classList.add("hidden");
      el.adminDenied.classList.remove("hidden");
      el.adminLogoutBtn.classList.remove("hidden");
      el.deniedEmail.textContent = user.email || "প্রযোজ্য নয়";
      el.deniedUid.textContent = user.uid;
    }
  } catch (err) {
    el.adminLoading.classList.add("hidden");
    el.adminDenied.classList.remove("hidden");
    el.adminLogoutBtn.classList.remove("hidden");
    el.deniedEmail.textContent = user.email || "";
    el.deniedUid.textContent = user.uid;
    showToast("অ্যাডমিন যাচাইয়ে ত্রুটি: " + err.message, "error");
  }
});

// ============================================================================
// Real-Time Firestore Listeners for Admin
// ============================================================================
function startAdminListeners() {
  cleanupListeners();

  // 1. Categories
  const unsubCats = onSnapshot(collection(db, "categories"), (snapshot) => {
    const merged = new Map();
    const customIds = new Set();
    DEFAULT_CATEGORIES.forEach((c) => merged.set(c.id, { ...c }));

    snapshot.forEach((docSnap) => {
      const d = docSnap.data();
      customIds.add(docSnap.id);
      merged.set(docSnap.id, {
        id: docSnap.id,
        nameBn: d.nameBn || docSnap.id,
        nameEn: d.nameEn || "",
        icon: d.icon || "📚",
        order: typeof d.order === "number" ? d.order : 99
      });
    });

    state.customCategoryIds = customIds;
    state.categories = Array.from(merged.values()).sort((a, b) => a.order - b.order);
    el.statCats.textContent = String(state.categories.length);
    renderCategoryDropdown();
    renderCategoryManager();
    renderAdminPosts();
  });

  // 2. Posts
  const unsubPosts = onSnapshot(collection(db, "posts"), (snapshot) => {
    const list = [];
    snapshot.forEach((docSnap) => list.push({ id: docSnap.id, ...docSnap.data() }));
    list.sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
    state.posts = list;
    el.statPosts.textContent = String(list.length);
    renderAdminPosts();
  });

  // 3. Comments
  const unsubComments = onSnapshot(collection(db, "comments"), (snapshot) => {
    const list = [];
    snapshot.forEach((docSnap) => list.push({ id: docSnap.id, ...docSnap.data() }));
    list.sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
    state.comments = list;
    el.statComments.textContent = String(list.length);
    renderAdminComments();
  });

  state.unsubscribers.push(unsubCats, unsubPosts, unsubComments);
}

function getMillis(ts) {
  if (!ts) return Date.now();
  if (typeof ts.toMillis === "function") return ts.toMillis();
  const d = new Date(ts).getTime();
  return Number.isNaN(d) ? 0 : d;
}

// ============================================================================
// Live Arabic Preview & ImgBB Image Upload
// ============================================================================
el.postArabic?.addEventListener("input", () => {
  const val = el.postArabic.value.trim();
  if (val) {
    el.arabicLivePreviewWrap.classList.remove("hidden");
    el.arabicLivePreview.innerHTML = formatMultilineHtml(val);
  } else {
    el.arabicLivePreviewWrap.classList.add("hidden");
    el.arabicLivePreview.innerHTML = "";
  }
});

function updateImagePreview(url) {
  if (url) {
    el.adminImagePreview.src = url;
    el.adminImagePreviewWrap.classList.remove("hidden");
  } else {
    el.adminImagePreview.src = "";
    el.adminImagePreviewWrap.classList.add("hidden");
  }
}

el.postImageUrl?.addEventListener("input", () => {
  updateImagePreview(el.postImageUrl.value.trim());
});

el.removeImageBtn?.addEventListener("click", () => {
  el.postImageUrl.value = "";
  el.postImageFile.value = "";
  el.uploadProgressWrap.classList.add("hidden");
  el.uploadStatusText.textContent = "ছবি সরানো হয়েছে।";
  updateImagePreview("");
});

el.postImageFile?.addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (!file) return;

  if (!IMGBB_API_KEY || IMGBB_API_KEY === "YOUR_IMGBB_API_KEY") {
    showToast("js/firebase-config.js ফাইলে IMGBB_API_KEY সেট করুন।", "error");
    return;
  }

  if (file.size > 32 * 1024 * 1024) {
    showToast("ছবির সাইজ ৩২ এমবি-র কম হতে হবে।", "error");
    return;
  }

  uploadToImgBB(file);
});

function uploadToImgBB(file) {
  const formData = new FormData();
  formData.append("image", file);

  el.uploadProgressWrap.classList.remove("hidden");
  el.uploadProgressFill.style.width = "0%";
  el.uploadStatusText.textContent = "ImgBB-তে ছবি আপলোড হচ্ছে... 0%";
  el.postSubmitBtn.disabled = true;

  const xhr = new XMLHttpRequest();
  xhr.open("POST", `https://api.imgbb.com/1/upload?key=${encodeURIComponent(IMGBB_API_KEY)}`);

  xhr.upload.addEventListener("progress", (evt) => {
    if (evt.lengthComputable) {
      const pct = Math.round((evt.loaded / evt.total) * 100);
      el.uploadProgressFill.style.width = `${pct}%`;
      el.uploadStatusText.textContent = `ImgBB-তে ছবি আপলোড হচ্ছে... ${pct}%`;
    }
  });

  xhr.addEventListener("load", () => {
    el.postSubmitBtn.disabled = false;
    try {
      const res = JSON.parse(xhr.responseText);
      if (xhr.status >= 200 && xhr.status < 300 && res?.success) {
        const imageUrl = res.data.display_url || res.data.url;
        el.postImageUrl.value = imageUrl;
        updateImagePreview(imageUrl);
        el.uploadProgressFill.style.width = "100%";
        el.uploadStatusText.textContent = "✅ ImgBB আপলোড সম্পন্ন হয়েছে!";
        showToast("ছবি সফলভাবে ImgBB-তে আপলোড হয়েছে।", "success");
      } else {
        throw new Error(res?.error?.message || "ImgBB আপলোড ব্যর্থ হয়েছে।");
      }
    } catch (err) {
      el.uploadStatusText.textContent = "❌ আপলোড ব্যর্থ: " + err.message;
      showToast("ছবি আপলোড করা যায়নি: " + err.message, "error");
    }
  });

  xhr.addEventListener("error", () => {
    el.postSubmitBtn.disabled = false;
    el.uploadStatusText.textContent = "❌ নেটওয়ার্ক ত্রুটি, আবার চেষ্টা করুন।";
    showToast("ImgBB সার্ভারে সংযোগ করা যায়নি।", "error");
  });

  xhr.send(formData);
}

// ============================================================================
// Posts CRUD Operations
// ============================================================================
function resetPostForm() {
  el.postForm.reset();
  el.postEditId.value = "";
  el.formModeTitle.textContent = "➕ নতুন দোয়া বা প্রবন্ধ যোগ করুন";
  el.postSubmitBtn.textContent = "💾 প্রকাশ করুন";
  el.cancelEditBtn.classList.add("hidden");
  el.arabicLivePreviewWrap.classList.add("hidden");
  el.arabicLivePreview.innerHTML = "";
  el.uploadProgressWrap.classList.add("hidden");
  el.uploadStatusText.textContent = "ছবি সিলেক্ট করলে স্বয়ংক্রিয়ভাবে ImgBB-তে আপলোড হবে।";
  updateImagePreview("");
}

el.cancelEditBtn?.addEventListener("click", resetPostForm);

el.postForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!state.isAdmin || !state.user) return;

  const editId = el.postEditId.value.trim();
  const payload = {
    category: el.postCategory.value,
    title: el.postTitle.value.trim(),
    arabicText: el.postArabic.value.trim(),
    pronunciationBn: el.postPronunciation.value.trim(),
    meaningBn: el.postMeaning.value.trim(),
    explanation: el.postExplanation.value.trim(),
    reference: el.postReference.value.trim(),
    imageUrl: el.postImageUrl.value.trim(),
    updatedAt: serverTimestamp(),
    authorUid: state.user.uid
  };

  if (!payload.title || !payload.meaningBn || !payload.reference) {
    showToast("শিরোনাম, বাংলা অর্থ এবং সহীহ দলিল আবশ্যক।", "error");
    return;
  }

  el.postSubmitBtn.disabled = true;
  el.postSubmitBtn.textContent = editId ? "আপডেট হচ্ছে..." : "প্রকাশ হচ্ছে...";

  try {
    if (editId) {
      await updateDoc(doc(db, "posts", editId), payload);
      showToast("পোস্ট সফলভাবে আপডেট হয়েছে।", "success");
    } else {
      await addDoc(collection(db, "posts"), {
        ...payload,
        createdAt: serverTimestamp()
      });
      showToast("নতুন পোস্ট সফলভাবে প্রকাশিত হয়েছে!", "success");
    }
    resetPostForm();
  } catch (err) {
    showToast("সংরক্ষণ করতে সমস্যা হয়েছে: " + err.message, "error");
  } finally {
    el.postSubmitBtn.disabled = false;
    el.postSubmitBtn.textContent = el.postEditId.value ? "✅ আপডেট করুন" : "💾 প্রকাশ করুন";
  }
});

el.adminPostSearch?.addEventListener("input", (e) => {
  state.postSearch = e.target.value.trim().toLowerCase();
  renderAdminPosts();
});

function renderAdminPosts() {
  const q = state.postSearch;
  const filtered = state.posts.filter((p) => {
    if (!q) return true;
    return [p.title, p.arabicText, p.pronunciationBn, p.meaningBn, p.reference, p.category]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  if (filtered.length === 0) {
    el.adminPostList.innerHTML = `
      <div style="text-align:center;padding:2rem;color:var(--text-muted);">
        কোনো পোস্ট পাওয়া যায়নি। বাম দিকের ফর্ম থেকে নতুন পোস্ট যোগ করুন।
      </div>
    `;
    return;
  }

  el.adminPostList.innerHTML = filtered
    .map((p) => {
      const cat = state.categories.find((c) => c.id === p.category);
      const catLabel = cat ? `${cat.icon} ${cat.nameBn}` : p.category;
      return `
        <div class="admin-list-item">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;">
            <span class="category-badge">${escapeHtml(catLabel)}</span>
            <span class="card-date">${escapeHtml(formatDate(p.createdAt))}</span>
          </div>
          <strong style="font-size:1rem;">${escapeHtml(p.title)}</strong>
          ${
            p.arabicText
              ? `<div class="arabic-text" dir="rtl" lang="ar" style="font-size:1.25rem;line-height:1.85;">${escapeHtml(p.arabicText)}</div>`
              : ""
          }
          <div style="font-size:0.86rem;color:var(--text-secondary);">
            <strong>অর্থ:</strong> ${escapeHtml(p.meaningBn)}
          </div>
          <div style="font-size:0.8rem;color:var(--gold-accent);font-weight:600;">
            📚 ${escapeHtml(p.reference)}
          </div>
          <div class="admin-item-actions">
            <button class="btn btn-sm" type="button" data-admin-edit="${escapeHtml(p.id)}">
              ✏️ এডিট করুন
            </button>
            <button class="btn btn-sm btn-danger" type="button" data-admin-delete="${escapeHtml(p.id)}">
              🗑️ মুছুন
            </button>
          </div>
        </div>
      `;
    })
    .join("");
}

el.adminPostList?.addEventListener("click", async (e) => {
  const editBtn = e.target.closest("[data-admin-edit]");
  if (editBtn) {
    const id = editBtn.getAttribute("data-admin-edit");
    const post = state.posts.find((p) => p.id === id);
    if (!post) return;

    el.postEditId.value = post.id;
    el.postCategory.value = post.category || state.categories[0]?.id || "salat";
    el.postTitle.value = post.title || "";
    el.postArabic.value = post.arabicText || "";
    el.postPronunciation.value = post.pronunciationBn || "";
    el.postMeaning.value = post.meaningBn || "";
    el.postExplanation.value = post.explanation || "";
    el.postReference.value = post.reference || "";
    el.postImageUrl.value = post.imageUrl || "";
    updateImagePreview(post.imageUrl || "");

    if (post.arabicText) {
      el.arabicLivePreviewWrap.classList.remove("hidden");
      el.arabicLivePreview.innerHTML = formatMultilineHtml(post.arabicText);
    } else {
      el.arabicLivePreviewWrap.classList.add("hidden");
    }

    el.formModeTitle.textContent = "✏️ পোস্ট এডিট করুন";
    el.postSubmitBtn.textContent = "✅ আপডেট করুন";
    el.cancelEditBtn.classList.remove("hidden");
    el.postForm.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }

  const delBtn = e.target.closest("[data-admin-delete]");
  if (delBtn) {
    const id = delBtn.getAttribute("data-admin-delete");
    if (!window.confirm("আপনি কি নিশ্চিতভাবে এই পোস্টটি মুছে ফেলতে চান?")) return;
    try {
      await deleteDoc(doc(db, "posts", id));
      if (el.postEditId.value === id) resetPostForm();
      showToast("পোস্টটি মুছে ফেলা হয়েছে।", "info");
    } catch (err) {
      showToast("মুছতে সমস্যা হয়েছে: " + err.message, "error");
    }
  }
});

// ============================================================================
// Category Manager
// ============================================================================
function renderCategoryDropdown() {
  const currentVal = el.postCategory.value;
  el.postCategory.innerHTML = state.categories
    .map(
      (c) =>
        `<option value="${escapeHtml(c.id)}">${escapeHtml(c.icon)} ${escapeHtml(c.nameBn)}${
          c.nameEn ? ` (${escapeHtml(c.nameEn)})` : ""
        }</option>`
    )
    .join("");
  if (currentVal && state.categories.some((c) => c.id === currentVal)) {
    el.postCategory.value = currentVal;
  }
}

function renderCategoryManager() {
  el.categoryManagerList.innerHTML = state.categories
    .map((c) => {
      const isCustom = state.customCategoryIds.has(c.id);
      return `
        <div class="glass-subtle" style="padding:0.65rem 0.9rem;display:flex;align-items:center;gap:0.65rem;">
          <span>${escapeHtml(c.icon)} <strong>${escapeHtml(c.nameBn)}</strong> <small style="color:var(--text-muted);">(${escapeHtml(c.id)})</small></span>
          ${
            isCustom
              ? `<button class="btn btn-sm btn-danger" type="button" data-delete-cat="${escapeHtml(c.id)}">মুছুন</button>`
              : `<span class="card-date">ডিফল্ট</span>`
          }
        </div>
      `;
    })
    .join("");
}

el.categoryForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const rawId = el.catId.value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "-");
  const nameBn = el.catNameBn.value.trim();
  const nameEn = el.catNameEn.value.trim();
  const icon = el.catIcon.value.trim() || "📚";
  const order = parseInt(el.catOrder.value, 10) || 10;

  if (!rawId || !nameBn) {
    showToast("ক্যাটাগরি ID এবং বাংলা নাম আবশ্যক।", "error");
    return;
  }

  try {
    await setDoc(doc(db, "categories", rawId), {
      nameBn,
      nameEn,
      icon,
      order,
      updatedAt: serverTimestamp()
    });
    el.categoryForm.reset();
    el.catIcon.value = "🌙";
    el.catOrder.value = String(state.categories.length + 1);
    showToast("ক্যাটাগরি সংরক্ষিত হয়েছে।", "success");
  } catch (err) {
    showToast("ক্যাটাগরি যোগ করা যায়নি: " + err.message, "error");
  }
});

el.categoryManagerList?.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-delete-cat]");
  if (!btn) return;
  const catId = btn.getAttribute("data-delete-cat");
  if (!window.confirm(`"${catId}" ক্যাটাগরিটি মুছতে চান?`)) return;
  try {
    await deleteDoc(doc(db, "categories", catId));
    showToast("ক্যাটাগরি মুছে ফেলা হয়েছে।", "info");
  } catch (err) {
    showToast("ক্যাটাগরি মোছা যায়নি: " + err.message, "error");
  }
});

// ============================================================================
// Comment Moderation
// ============================================================================
el.adminCommentSearch?.addEventListener("input", (e) => {
  state.commentSearch = e.target.value.trim().toLowerCase();
  renderAdminComments();
});

function renderAdminComments() {
  const q = state.commentSearch;
  const filtered = state.comments.filter((c) => {
    if (!q) return true;
    return [c.authorName, c.text, c.postTitle]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  if (filtered.length === 0) {
    el.adminCommentList.innerHTML = `
      <div style="text-align:center;padding:2rem;color:var(--text-muted);">
        কোনো মন্তব্য পাওয়া যায়নি।
      </div>
    `;
    return;
  }

  el.adminCommentList.innerHTML = filtered
    .map(
      (c) => `
      <div class="admin-list-item">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;">
          <strong style="color:var(--emerald-deep);">${escapeHtml(c.authorName || "ব্যবহারকারী")}</strong>
          <span class="card-date">${escapeHtml(formatDate(c.createdAt))}</span>
        </div>
        <div style="font-size:0.8rem;color:var(--text-muted);">
          পোস্ট: ${escapeHtml(c.postTitle || c.postId)}
        </div>
        <div class="comment-body">${formatMultilineHtml(c.text)}</div>
        <div>
          <button class="btn btn-sm btn-danger" type="button" data-mod-delete="${escapeHtml(c.id)}">
            🗑️ মন্তব্য মুছুন
          </button>
        </div>
      </div>
    `
    )
    .join("");
}

el.adminCommentList?.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-mod-delete]");
  if (!btn) return;
  const id = btn.getAttribute("data-mod-delete");
  if (!window.confirm("এই মন্তব্যটি মুছে ফেলতে চান?")) return;
  try {
    await deleteDoc(doc(db, "comments", id));
    showToast("মন্তব্যটি মুছে ফেলা হয়েছে।", "info");
  } catch (err) {
    showToast("মন্তব্য মোছা যায়নি: " + err.message, "error");
  }
});

// ============================================================================
// Authentic Salafi Sample Posts Seeder
// ============================================================================
const SAMPLE_SALAFI_POSTS = [
  {
    category: "salat",
    title: "সালাতের শুরুতে ছানা (তাকবীরে তাহরীমার পরের দোয়া)",
    arabicText:
      "سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ، وَتَبَارَكَ اسْمُكَ، وَتَعَالَى جَدُّكَ، وَلَا إِلَهَ غَيْرُكَ",
    pronunciationBn:
      "সুবহানাকা আল্লাহুম্মা ওয়া বিহামদিকা, ওয়া তাবারাকাসমুকা, ওয়া তাআলা জাদ্দুকা, ওয়া লা ইলাহা গাইরুকা।",
    meaningBn:
      "হে আল্লাহ! আমি আপনার প্রশংসাসহ পবিত্রতা ঘোষণা করছি, আপনার নাম বরকতময়, আপনার মর্যাদা অতি উচ্চ এবং আপনি ছাড়া কোনো সত্য ইলাহ নেই।",
    explanation:
      "সালাতে তাকবীরে তাহরীমা (আল্লাহু আকবার) বলার পর সূরা ফাতিহা পড়ার পূর্বে এই ছানা পড়া সুন্নাহ। ইমাম ও একাকী সালাত আদায়কারী এবং মুক্তাদি সকলেই নীরবে এটি পাঠ করবেন।",
    reference: "সহীহ মুসলিম ৩৯৯, সুনান আবু দাউদ ৭৭৫, হিসনুল মুসলিম",
    imageUrl: ""
  },
  {
    category: "authentic-duas",
    title: "সকাল ও সন্ধ্যার শ্রেষ্ঠ দোয়া (সাইয়্যিদুল ইস্তেগফার)",
    arabicText:
      "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ",
    pronunciationBn:
      "আল্লাহুম্মা আনতা রাব্বি লা ইলাহা ইল্লা আনতা, খালাকতানি ওয়া আনা আবদুকা, ওয়া আনা আলা আহদিকা ওয়া ওয়া’দিকা মাসতাতা’তু, আউযু বিকা মিন শাররি মা সানা’তু, আবুউ লাকা বিনি’মাতিকা আলাইয়্যা, ওয়া আবুউ বিযাম্বি ফাগফির লি ফাইন্নাহু লা ইয়াগফিরুয যুনুবা ইল্লা আনতা।",
    meaningBn:
      "হে আল্লাহ! আপনিই আমার রব, আপনি ব্যতীত কোনো সত্য উপাস্য নেই। আপনি আমাকে সৃষ্টি করেছেন এবং আমি আপনার বান্দা। আমি আমার সাধ্যানুযায়ী আপনার সাথে কৃত ওয়াদা ও অঙ্গীকারের ওপর অটল আছি। আমার কৃতকর্মের অনিষ্ট থেকে আপনার আশ্রয় চাই। আমার ওপর আপনার প্রদত্ত নেয়ামত স্বীকার করছি এবং আমার গুনাহও স্বীকার করছি। অতএব আপনি আমাকে ক্ষমা করুন, কেননা আপনি ছাড়া গুনাহ ক্ষমা করার আর কেউ নেই।",
    explanation:
      "রাসূলুল্লাহ (সা.) বলেছেন: যে ব্যক্তি দৃঢ় বিশ্বাসের সাথে দিনের বেলায় এটি পাঠ করবে এবং সন্ধ্যার আগেই মারা যাবে সে জান্নাতি হবে; আর যে রাতে দৃঢ় বিশ্বাসের সাথে পাঠ করবে এবং সকালের আগেই মারা যাবে সেও জান্নাতি হবে।",
    reference: "সহীহ বুখারী ৬৩০৬, হিসনুল মুসলিম",
    imageUrl: ""
  },
  {
    category: "hajj-umrah",
    title: "হজ্জ ও উমরাহর তালবিয়াহ",
    arabicText:
      "لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ، لَبَّيْكَ لَا شَرِيكَ لَكَ لَبَّيْكَ، إِنَّ الْحَمْدَ وَالنِّعْمَةَ لَكَ وَالْمُلْكَ، لَا شَرِيكَ لَكَ",
    pronunciationBn:
      "লাব্বাইক আল্লাহুম্মা লাব্বাইক, লাব্বাইকা লা শারীকা লাকা লাব্বাইক, ইন্নাল হামদা ওয়ান নি’মাতা লাকা ওয়াল মুলক, লা শারীকা লাক।",
    meaningBn:
      "আমি উপস্থিত হে আল্লাহ, আমি উপস্থিত! আমি উপস্থিত, আপনার কোনো শরীক নেই, আমি উপস্থিত! নিশ্চয়ই সকল প্রশংসা, নেয়ামত ও রাজত্ব আপনারই, আপনার কোনো শরীক নেই।",
    explanation:
      "ইহরাম বাঁধার পর থেকে পুরুষরা উচ্চৈঃস্বরে এবং নারীরা নিচু স্বরে তালবিয়াহ পাঠ করবেন। এটি তাওহীদের ঘোষণা এবং হজ্জ-উমরাহর অন্যতম প্রধান শিআর (নিদর্শন)।",
    reference: "সহীহ বুখারী ১৫৪৯, সহীহ মুসলিম ১১৮৪",
    imageUrl: ""
  },
  {
    category: "zakat",
    title: "যাকাত ফরয হওয়ার শর্ত ও নিসাব সংক্রান্ত মূলনীতি",
    arabicText:
      "وَأَقِيمُوا الصَّلَاةَ وَآتُوا الزَّكَاةَ ۚ وَمَا تُقَدِّمُوا لِأَنفُسِكُم مِّنْ خَيْرٍ تَجِدُوهُ عِندَ اللَّهِ",
    pronunciationBn:
      "ওয়া আকীমুস সালাতা ওয়া আতুয যাকাত; ওয়া মা তুকাদ্দিমু লিআনফুসিকুম মিন খাইরিন তাজিদুহু ইনদাল্লাহ।",
    meaningBn:
      "আর তোমরা সালাত কায়েম করো এবং যাকাত দাও। তোমরা নিজেদের জন্য যে উত্তম কাজ অগ্রিম প্রেরণ করবে, তা আল্লাহর নিকট পাবে।",
    explanation:
      "ইসলামের পাঁচ স্তম্ভের অন্যতম হলো যাকাত। যাকাত ফরয হওয়ার শর্তাবলি: (১) মুসলিম হওয়া, (২) স্বাধীন হওয়া, (৩) নিসাব পরিমাণ সম্পদের মালিক হওয়া (সাড়ে সাত ভরি / ৮৫ গ্রাম স্বর্ণ অথবা সাড়ে বায়ান্ন তোলা / ৫৯৫ গ্রাম রৌপ্য বা এর সমমূল্যের অর্থ/ব্যবসায়িক পণ্য), এবং (৪) উক্ত সম্পদের ওপর পূর্ণ এক চান্দ্র বছর (হাওল) অতিবাহিত হওয়া। যাকাতের হার হলো ২.৫% (চল্লিশ ভাগের এক ভাগ)।",
    reference: "সূরা আল-বাকারা ২:১১০, সহীহ বুখারী ১৪৪৭, সুনান আবু দাউদ ১৫৭৩",
    imageUrl: ""
  },
  {
    category: "aqeedah-rulings",
    title: "সকল ইবাদত একমাত্র আল্লাহর জন্য (তাওহীদে উলূহিয়্যাহ)",
    arabicText:
      "إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ",
    pronunciationBn: "ইয়্যাকা না’বুদু ওয়া ইয়্যাকা নাস্তাঈন।",
    meaningBn:
      "আমরা একমাত্র আপনারই ইবাদত করি এবং একমাত্র আপনারই নিকট সাহায্য প্রার্থনা করি।",
    explanation:
      "সালাফে সালেহীনের আকীদার মূল ভিত্তি হলো তাওহীদ। দোয়া, সিজদা, মান্নত, কুরবানি ও গায়েবি সাহায্য চাওয়াসহ সকল প্রকার ইবাদত একমাত্র আল্লাহ তাআলার জন্য নির্ধারিত। কোনো পীর, কবর বা মাজারের নিকট কিছু চাওয়া বা তাদের ওসিলায় দোয়া করা তাওহীদের পরিপন্থী ও শিরক।",
    reference: "সূরা আল-ফাতিহা ১:৫, সুনান আত-তিরমিযী ২৫১৬ (হাসান সহীহ)",
    imageUrl: ""
  }
];

el.seedSampleBtn?.addEventListener("click", async () => {
  if (!state.isAdmin || !state.user) return;
  if (!window.confirm("৫টি সহীহ দোয়া ও মাসআলার নমুনা পোস্ট যোগ করতে চান?")) return;

  el.seedSampleBtn.disabled = true;
  el.seedSampleBtn.textContent = "যোগ করা হচ্ছে...";
  try {
    for (const item of SAMPLE_SALAFI_POSTS) {
      await addDoc(collection(db, "posts"), {
        ...item,
        authorUid: state.user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
    showToast("৫টি সহীহ দোয়া ও মাসআলা সফলভাবে যোগ হয়েছে!", "success");
  } catch (err) {
    showToast("নমুনা যোগ করতে সমস্যা হয়েছে: " + err.message, "error");
  } finally {
    el.seedSampleBtn.disabled = false;
    el.seedSampleBtn.textContent = "✨ নমুনা সহীহ দোয়া ও মাসআলা যোগ করুন";
  }
});

