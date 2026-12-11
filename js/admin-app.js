import {
  auth,
  db,
  googleProvider,
  IMGBB_API_KEY,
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
  catIdTouched: false,
  unsubscribers: [],
  authResolved: false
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

  uploadBox: document.getElementById("upload-box"),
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
  catNameEn: document.getElementById("cat-name-en"),
  catIcon: document.getElementById("cat-icon"),
  catOrder: document.getElementById("cat-order"),
  categoryManagerList: document.getElementById("category-manager-list"),

  adminCommentSearch: document.getElementById("admin-comment-search"),
  adminCommentList: document.getElementById("admin-comment-list")
};

// ---------------------------------------------------------------------------
// Global UI initialization
// ---------------------------------------------------------------------------
initTheme("theme-toggle");
initPasswordToggles();
initScrollUX();
bindOfflineRetry();

// ============================================================================
// Admin Tabs Switching
// ============================================================================
document.querySelectorAll("[data-admin-tab]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const tab = btn.getAttribute("data-admin-tab");
    document.querySelectorAll("[data-admin-tab]").forEach((b) => {
      b.classList.toggle("active", b === btn);
      b.setAttribute("aria-selected", String(b === btn));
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
  el.adminAuthAlert.innerHTML = `
    <span class="alert-icon" aria-hidden="true">⚠️</span>
    <span>${escapeHtml(msg)}</span>
  `;
  el.adminAuthAlert.className = "alert-box alert-error";
  el.adminAuthAlert.classList.remove("hidden");
}

el.adminLoginForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  el.adminAuthAlert.classList.add("hidden");

  if (!el.adminEmail.value.trim() || !el.adminPassword.value) {
    showAdminAuthError("Please enter both the admin email and password.");
    return;
  }

  setButtonLoading(el.adminLoginSubmit, true, "Verifying…");
  try {
    await signInWithEmailAndPassword(
      auth,
      el.adminEmail.value.trim(),
      el.adminPassword.value
    );
  } catch (err) {
    showAdminAuthError(getAuthErrorMessage(err));
  } finally {
    setButtonLoading(el.adminLoginSubmit, false);
  }
});

el.adminGoogleBtn?.addEventListener("click", async (e) => {
  el.adminAuthAlert.classList.add("hidden");
  const btn = e.currentTarget;
  setButtonLoading(btn, true, "Opening Google…");
  try {
    await signInWithPopup(auth, googleProvider);
  } catch (err) {
    showAdminAuthError(getAuthErrorMessage(err));
  } finally {
    setButtonLoading(btn, false);
  }
});

async function handleSignOut() {
  setButtonLoading(el.adminLogoutBtn, true, "…");
  try {
    await signOut(auth);
    showToast("Signed out successfully.", "info");
  } catch (err) {
    showToast("Failed to sign out: " + err.message, "error");
  } finally {
    setButtonLoading(el.adminLogoutBtn, false);
  }
}

el.adminLogoutBtn?.addEventListener("click", handleSignOut);
el.deniedLogoutBtn?.addEventListener("click", handleSignOut);

el.copyUidBtn?.addEventListener("click", async (e) => {
  const uid = el.deniedUid.textContent.trim();
  const ok = await copyToClipboard(uid);
  if (ok) flashCopied(e.currentTarget);
  showToast(ok ? "UID copied. Paste it as the Document ID in the admins collection." : "Failed to copy.", ok ? "success" : "error");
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

// If Firebase never answers (offline / blocked), surface a retry banner.
setTimeout(() => {
  if (!state.authResolved) {
    el.adminLoading?.classList.add("hidden");
    el.adminAuthGate?.classList.remove("hidden");
    showOfflineBanner(true);
  }
}, 10000);

onAuthStateChanged(auth, async (user) => {
  cleanupListeners();
  state.user = user;
  state.isAdmin = false;
  state.authResolved = true;
  showOfflineBanner(false);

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
        user.displayName || user.email?.split("@")[0] || "Admin";
      startAdminListeners();
    } else {
      el.adminLoading.classList.add("hidden");
      el.adminDenied.classList.remove("hidden");
      el.adminLogoutBtn.classList.remove("hidden");
      el.deniedEmail.textContent = user.email || "N/A";
      el.deniedUid.textContent = user.uid;
    }
  } catch (err) {
    el.adminLoading.classList.add("hidden");
    el.adminDenied.classList.remove("hidden");
    el.adminLogoutBtn.classList.remove("hidden");
    el.deniedEmail.textContent = user.email || "";
    el.deniedUid.textContent = user.uid;
    showToast("Admin verification error: " + err.message, "error");
  }
});

// ============================================================================
// Real-Time Firestore Listeners for Admin
// ============================================================================
function startAdminListeners() {
  cleanupListeners();

  const unsubCats = onSnapshot(collection(db, "categories"), (snapshot) => {
    const merged = new Map();
    const customIds = new Set();
    DEFAULT_CATEGORIES.forEach((c) => merged.set(c.id, { ...c }));

    snapshot.forEach((docSnap) => {
      const d = docSnap.data();
      customIds.add(docSnap.id);
      merged.set(docSnap.id, {
        id: docSnap.id,
        name: d.name || d.nameEn || d.nameBn || docSnap.id,
        icon: d.icon || "📚",
        order: typeof d.order === "number" ? d.order : 99
      });
    });

    state.customCategoryIds = customIds;
    state.categories = Array.from(merged.values()).sort((a, b) => a.order - b.order);
    countUp(el.statCats, state.categories.length);
    renderCategoryDropdown();
    renderCategoryManager();
    renderAdminPosts();
  });

  const unsubPosts = onSnapshot(collection(db, "posts"), (snapshot) => {
    const list = [];
    snapshot.forEach((docSnap) => list.push({ id: docSnap.id, ...docSnap.data() }));
    list.sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
    state.posts = list;
    countUp(el.statPosts, list.length);
    renderAdminPosts();
  });

  const unsubComments = onSnapshot(collection(db, "comments"), (snapshot) => {
    const list = [];
    snapshot.forEach((docSnap) => list.push({ id: docSnap.id, ...docSnap.data() }));
    list.sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
    state.comments = list;
    countUp(el.statComments, list.length);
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
// Live Arabic Preview & ImgBB Image Upload (with drag & drop)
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
  el.uploadStatusText.textContent = "Image removed.";
  updateImagePreview("");
  showToast("Image removed from the form.", "info");
});

// Drag & drop support on the upload box
["dragenter", "dragover"].forEach((evt) => {
  el.uploadBox?.addEventListener(evt, (e) => {
    e.preventDefault();
    e.stopPropagation();
    el.uploadBox.classList.add("dragover");
  });
});

["dragleave", "drop"].forEach((evt) => {
  el.uploadBox?.addEventListener(evt, (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (evt === "dragleave" && e.target !== el.uploadBox) return;
    el.uploadBox.classList.remove("dragover");
  });
});

el.uploadBox?.addEventListener("drop", (e) => {
  const file = e.dataTransfer?.files?.[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    showToast("Please drop an image file (JPG, PNG, GIF or WebP).", "warning");
    return;
  }
  handleImageFile(file);
});

el.postImageFile?.addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (file) handleImageFile(file);
});

function handleImageFile(file) {
  if (!IMGBB_API_KEY || IMGBB_API_KEY === "YOUR_IMGBB_API_KEY") {
    showToast("Please configure IMGBB_API_KEY in js/firebase-config.js.", "error");
    return;
  }

  if (file.size > 32 * 1024 * 1024) {
    showToast("Image size must be under 32 MB.", "error");
    return;
  }

  uploadToImgBB(file);
}

function uploadToImgBB(file) {
  const formData = new FormData();
  formData.append("image", file);

  el.uploadProgressWrap.classList.remove("hidden");
  el.uploadProgressFill.style.width = "0%";
  el.uploadStatusText.textContent = "Uploading image to ImgBB… 0%";
  el.postSubmitBtn.disabled = true;

  const xhr = new XMLHttpRequest();
  xhr.open("POST", `https://api.imgbb.com/1/upload?key=${encodeURIComponent(IMGBB_API_KEY)}`);

  xhr.upload.addEventListener("progress", (evt) => {
    if (evt.lengthComputable) {
      const pct = Math.round((evt.loaded / evt.total) * 100);
      el.uploadProgressFill.style.width = `${pct}%`;
      el.uploadStatusText.textContent = `Uploading image to ImgBB… ${pct}%`;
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
        el.uploadStatusText.textContent = "ImgBB upload complete!";
        showToast("Image uploaded to ImgBB successfully.", "success");
      } else {
        throw new Error(res?.error?.message || "ImgBB upload failed.");
      }
    } catch (err) {
      el.uploadStatusText.textContent = "Upload failed: " + err.message;
      showToast("Image upload failed: " + err.message, "error");
    }
  });

  xhr.addEventListener("error", () => {
    el.postSubmitBtn.disabled = false;
    el.uploadStatusText.textContent = "Network error while uploading to ImgBB.";
    showToast("Could not connect to ImgBB.", "error");
  });

  xhr.send(formData);
}

// ============================================================================
// Posts CRUD Operations
// ============================================================================
function resetPostForm() {
  el.postForm.reset();
  el.postEditId.value = "";
  el.formModeTitle.textContent = "Add New Dua or Article";
  el.postSubmitBtn.innerHTML = el.postSubmitBtn.dataset.originalHtml || "Publish Post";
  delete el.postSubmitBtn.dataset.originalHtml;
  el.postSubmitBtn.disabled = false;
  el.cancelEditBtn.classList.add("hidden");
  el.arabicLivePreviewWrap.classList.add("hidden");
  el.arabicLivePreview.innerHTML = "";
  el.uploadProgressWrap.classList.add("hidden");
  el.uploadStatusText.textContent = "Selecting an image automatically uploads it to ImgBB.";
  updateImagePreview("");
}

el.cancelEditBtn?.addEventListener("click", () => {
  resetPostForm();
  showToast("Edit cancelled — form reset for a new post.", "info");
});

el.postForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!state.isAdmin || !state.user) return;

  const editId = el.postEditId.value.trim();
  const payload = {
    category: el.postCategory.value,
    title: el.postTitle.value.trim(),
    arabicText: el.postArabic.value.trim(),
    pronunciation: el.postPronunciation.value.trim(),
    meaning: el.postMeaning.value.trim(),
    explanation: el.postExplanation.value.trim(),
    reference: el.postReference.value.trim(),
    imageUrl: el.postImageUrl.value.trim(),
    updatedAt: serverTimestamp(),
    authorUid: state.user.uid
  };

  if (!payload.title || !payload.meaning || !payload.reference) {
    showToast("Title, Meaning, and Authentic Reference are required.", "error");
    return;
  }

  if (!editId && !payload.category) {
    showToast("Please choose a category first.", "error");
    return;
  }

  if (!el.postSubmitBtn.dataset.originalHtml) {
    el.postSubmitBtn.dataset.originalHtml = el.postSubmitBtn.innerHTML;
  }
  setButtonLoading(el.postSubmitBtn, true, editId ? "Updating…" : "Publishing…");

  try {
    if (editId) {
      await updateDoc(doc(db, "posts", editId), payload);
      showToast("Post updated successfully.", "success");
    } else {
      await addDoc(collection(db, "posts"), {
        ...payload,
        createdAt: serverTimestamp()
      });
      showToast("New post published successfully!", "success");
    }
    resetPostForm();
  } catch (err) {
    showToast("Failed to save post: " + err.message, "error");
    setButtonLoading(el.postSubmitBtn, false);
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
    return [
      p.title,
      p.arabicText,
      p.pronunciation || p.pronunciationBn,
      p.meaning || p.meaningBn,
      p.reference,
      p.category
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  if (filtered.length === 0) {
    el.adminPostList.innerHTML = `
      <div style="text-align:center;padding:2rem;color:var(--text-muted);">
        ${
          state.posts.length === 0
            ? "No posts yet. Create your first post using the form on the left, or load the sample pack."
            : "No posts match your search. Try a different keyword."
        }
      </div>
    `;
    return;
  }

  el.adminPostList.innerHTML = filtered
    .map((p) => {
      const cat = state.categories.find((c) => c.id === p.category);
      const catLabel = cat ? `${cat.icon} ${cat.name}` : p.category;
      const meaning = p.meaning || p.meaningBn || "";
      const fullDate = formatDate(p.createdAt);
      return `
        <div class="admin-list-item">
          <div class="admin-item-row">
            <span class="category-badge">${escapeHtml(catLabel)}</span>
            <span class="card-date" title="Created: ${escapeHtml(fullDate)}">${escapeHtml(timeAgo(p.createdAt))}</span>
          </div>
          <div class="admin-item-title">${escapeHtml(p.title)}</div>
          ${
            p.arabicText
              ? `<div class="arabic-text" dir="rtl" lang="ar" style="font-size:1.25rem;line-height:1.85;">${escapeHtml(p.arabicText)}</div>`
              : ""
          }
          <div class="admin-item-meta"><strong>Meaning:</strong> ${escapeHtml(meaning)}</div>
          <div class="admin-item-reference">Reference: ${escapeHtml(p.reference)}</div>
          <div class="admin-item-actions">
            <button class="btn btn-sm" type="button" data-admin-edit="${escapeHtml(p.id)}" title="Load this post into the form to edit it">
              ✎ Edit
            </button>
            <button class="btn btn-sm" type="button" data-admin-view="${escapeHtml(p.id)}" title="Open this post in the user portal">
              👁 View
            </button>
            <button class="btn btn-sm btn-danger" type="button" data-admin-delete="${escapeHtml(p.id)}" title="Permanently delete this post">
              🗑 Delete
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
    el.postPronunciation.value = post.pronunciation || post.pronunciationBn || "";
    el.postMeaning.value = post.meaning || post.meaningBn || "";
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

    el.formModeTitle.textContent = "Edit Post";
    el.postSubmitBtn.textContent = "Update Post";
    el.cancelEditBtn.classList.remove("hidden");
    el.postForm.scrollIntoView({ behavior: "smooth", block: "start" });
    el.postTitle.focus();
    showToast(`Editing: ${post.title}`, "info");
    return;
  }

  const viewBtn = e.target.closest("[data-admin-view]");
  if (viewBtn) {
    const id = viewBtn.getAttribute("data-admin-view");
    window.open(`./index.html?post=${encodeURIComponent(id)}`, "_blank", "noopener");
    return;
  }

  const delBtn = e.target.closest("[data-admin-delete]");
  if (delBtn) {
    const id = delBtn.getAttribute("data-admin-delete");
    const post = state.posts.find((p) => p.id === id);
    const ok = await confirmDialog({
      title: "Delete this post?",
      message: `"${post?.title || "This post"}" will be permanently removed from the portal for all users.`,
      okText: "Yes, delete post",
      icon: "🗑️"
    });
    if (!ok) return;
    setButtonLoading(delBtn, true, "Deleting…");
    try {
      await deleteDoc(doc(db, "posts", id));
      if (el.postEditId.value === id) resetPostForm();
      showToast("Post deleted.", "info");
    } catch (err) {
      showToast("Failed to delete post: " + err.message, "error");
      setButtonLoading(delBtn, false);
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
        `<option value="${escapeHtml(c.id)}">${escapeHtml(c.icon)} ${escapeHtml(c.name)}</option>`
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
        <div class="glass-subtle category-manager-item">
          <span>
            ${escapeHtml(c.icon)} <span class="cat-name">${escapeHtml(c.name)}</span>
            <small class="cat-slug">(${escapeHtml(c.id)})</small>
          </span>
          ${
            isCustom
              ? `<button class="btn btn-sm btn-danger" type="button" data-delete-cat="${escapeHtml(c.id)}" title="Delete this custom category">
                   🗑 Delete
                 </button>`
              : `<span class="card-date" title="Default category — managed in firebase-config.js">Default</span>`
          }
        </div>
      `;
    })
    .join("");
}

// Auto-suggest a slug from the category name until the user edits the ID field
el.catNameEn?.addEventListener("input", () => {
  if (state.catIdTouched) return;
  const slug = el.catNameEn.value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (slug) el.catId.value = slug;
});

el.catId?.addEventListener("input", () => {
  state.catIdTouched = true;
});

el.categoryForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const rawId = el.catId.value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "-");
  const name = el.catNameEn.value.trim();
  const icon = el.catIcon.value.trim() || "📚";
  const order = parseInt(el.catOrder.value, 10) || 10;

  if (!rawId || !name) {
    showToast("Category ID and Name are required.", "error");
    return;
  }

  const submitBtn = el.categoryForm.querySelector("button[type='submit']");
  if (!submitBtn.dataset.originalHtml) {
    submitBtn.dataset.originalHtml = submitBtn.innerHTML;
  }
  setButtonLoading(submitBtn, true, "Saving…");

  try {
    await setDoc(doc(db, "categories", rawId), {
      name,
      icon,
      order,
      updatedAt: serverTimestamp()
    });
    el.categoryForm.reset();
    el.catIcon.value = "🌙";
    el.catOrder.value = String(state.categories.length + 1);
    state.catIdTouched = false;
    showToast(`Category "${name}" saved.`, "success");
  } catch (err) {
    showToast("Failed to add category: " + err.message, "error");
  } finally {
    setButtonLoading(submitBtn, false);
  }
});

el.categoryManagerList?.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-delete-cat]");
  if (!btn) return;
  const catId = btn.getAttribute("data-delete-cat");
  const cat = state.categories.find((c) => c.id === catId);
  const ok = await confirmDialog({
    title: "Delete this category?",
    message: `Custom category "${cat?.name || catId}" will be removed. Posts already filed under it keep their category value.`,
    okText: "Yes, delete it",
    icon: "🗂️"
  });
  if (!ok) return;
  setButtonLoading(btn, true, "Deleting…");
  try {
    await deleteDoc(doc(db, "categories", catId));
    showToast("Category deleted.", "info");
  } catch (err) {
    showToast("Failed to delete category: " + err.message, "error");
    setButtonLoading(btn, false);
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
        ${
          state.comments.length === 0
            ? "No comments yet. Comments posted by users will appear here for moderation."
            : "No comments match your search."
        }
      </div>
    `;
    return;
  }

  el.adminCommentList.innerHTML = filtered
    .map(
      (c) => `
      <div class="admin-list-item">
        <div class="admin-item-row">
          <strong style="color:var(--emerald-800);">${escapeHtml(c.authorName || "User")}</strong>
          <span class="card-date" title="${escapeHtml(formatDate(c.createdAt))}">${escapeHtml(timeAgo(c.createdAt))}</span>
        </div>
        <div style="font-size:0.8rem;color:var(--text-muted);">
          Post: ${escapeHtml(c.postTitle || c.postId)}
        </div>
        <div class="comment-body">${formatMultilineHtml(c.text)}</div>
        <div>
          <button class="btn btn-sm btn-danger" type="button" data-mod-delete="${escapeHtml(c.id)}" title="Permanently remove this comment">
            🗑 Delete Comment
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
  const comment = state.comments.find((c) => c.id === id);
  const ok = await confirmDialog({
    title: "Delete this comment?",
    message: `Comment by ${comment?.authorName || "a user"} will be permanently removed.`,
    okText: "Yes, delete it",
    icon: "💬"
  });
  if (!ok) return;
  setButtonLoading(btn, true, "Deleting…");
  try {
    await deleteDoc(doc(db, "comments", id));
    showToast("Comment deleted.", "info");
  } catch (err) {
    showToast("Failed to delete comment: " + err.message, "error");
    setButtonLoading(btn, false);
  }
});

// ============================================================================
// Authentic Salafi Sample Posts Seeder (English)
// ============================================================================
const SAMPLE_SALAFI_POSTS = [
  {
    category: "salat",
    title: "Opening Supplication of Prayer (Dua al-Istiftah / Thana)",
    arabicText:
      "سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ، وَتَبَارَكَ اسْمُكَ، وَتَعَالَى جَدُّكَ، وَلَا إِلَهَ غَيْرُكَ",
    pronunciation:
      "Subhanaka Allahumma wa bihamdika, wa tabarakasmuka, wa ta'ala jadduka, wa la ilaha ghayruk.",
    meaning:
      "Glory and praise be to You, O Allah. Blessed is Your Name, exalted is Your majesty, and there is no deity worthy of worship except You.",
    explanation:
      "It is Sunnah to recite this opening supplication silently after the Takbir al-Ihram (saying Allahu Akbar to begin prayer) and before reciting Surah al-Fatihah. This applies to the Imam, the follower, and the one praying alone.",
    reference: "Sahih Muslim 399, Sunan Abi Dawud 775, Hisn al-Muslim",
    imageUrl: ""
  },
  {
    category: "authentic-duas",
    title: "Sayyid al-Istighfar (The Chief Supplication for Forgiveness)",
    arabicText:
      "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ",
    pronunciation:
      "Allahumma Anta Rabbi la ilaha illa Anta, khalaqtani wa ana 'abduka, wa ana 'ala 'ahdika wa wa'dika mastata'tu, a'udhu bika min sharri ma sana'tu, abu'u laka bini'matika 'alayya, wa abu'u bidhanbi faghfir li fa-innahu la yaghfirudh-dhunuba illa Anta.",
    meaning:
      "O Allah, You are my Lord, none has the right to be worshipped except You. You created me and I am Your servant, and I abide by Your covenant and promise as best I can. I seek refuge in You from the evil of what I have done. I acknowledge Your favor upon me and I acknowledge my sin, so forgive me, for verily none can forgive sins except You.",
    explanation:
      "The Prophet (peace and blessings of Allah be upon him) said: Whoever says this during the day with firm conviction and dies before evening will be among the people of Paradise; and whoever says it at night with firm conviction and dies before morning will be among the people of Paradise.",
    reference: "Sahih al-Bukhari 6306, Hisn al-Muslim",
    imageUrl: ""
  },
  {
    category: "hajj-umrah",
    title: "The Talbiyah of Hajj & Umrah",
    arabicText:
      "لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ، لَبَّيْكَ لَا شَرِيكَ لَكَ لَبَّيْكَ، إِنَّ الْحَمْدَ وَالنِّعْمَةَ لَكَ وَالْمُلْكَ، لَا شَرِيكَ لَكَ",
    pronunciation:
      "Labbayk Allahumma labbayk, labbayka la sharika laka labbayk, innal-hamda wan-ni'mata laka wal-mulk, la sharika lak.",
    meaning:
      "Here I am, O Allah, here I am! Here I am, You have no partner, here I am! Verily all praise, grace, and sovereignty belong to You; You have no partner.",
    explanation:
      "Upon entering Ihram, men recite the Talbiyah aloud while women recite it softly. It is the pure proclamation of Tawhid (Islamic monotheism) and the central chant of Hajj and Umrah.",
    reference: "Sahih al-Bukhari 1549, Sahih Muslim 1184",
    imageUrl: ""
  },
  {
    category: "zakat",
    title: "Core Conditions and Nisab of Obligatory Zakat",
    arabicText:
      "وَأَقِيمُوا الصَّلَاةَ وَآتُوا الزَّكَاةَ ۚ وَمَا تُقَدِّمُوا لِأَنفُسِكُم مِّنْ خَيْرٍ تَجِدُوهُ عِندَ اللَّهِ",
    pronunciation:
      "Wa aqimus-salata wa atuz-zakah; wa ma tuqaddimu li-anfusikum min khayrin tajiduhu 'indallah.",
    meaning:
      "And establish prayer and give Zakat, and whatever good you put forward for yourselves — you will find it with Allah.",
    explanation:
      "Zakat is one of the five pillars of Islam. It becomes obligatory when a Muslim possesses wealth reaching the Nisab threshold (85 grams of gold or 595 grams of silver, or equivalent cash/trade goods) for one full lunar year (Hawl). The obligatory rate is 2.5%.",
    reference: "Surah al-Baqarah 2:110, Sahih al-Bukhari 1447, Sunan Abi Dawud 1573",
    imageUrl: ""
  },
  {
    category: "aqeedah-rulings",
    title: "Directing All Worship Exclusively to Allah (Tawhid al-Uluhiyyah)",
    arabicText:
      "إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ",
    pronunciation: "Iyyaka na'budu wa iyyaka nasta'in.",
    meaning:
      "You alone we worship, and You alone we ask for help.",
    explanation:
      "The foundation of the Salafi creed (Aqeedah) is pure Tawhid. All acts of worship—including supplication (Dua), prostration, vows, sacrifice, and seeking unseen aid—must be directed solely to Allah. Invoking saints, graves, or intermediaries is Major Shirk that nullifies Tawhid.",
    reference: "Surah al-Fatihah 1:5, Jami' at-Tirmidhi 2516 (Hasan Sahih)",
    imageUrl: ""
  }
];

el.seedSampleBtn?.addEventListener("click", async () => {
  if (!state.isAdmin || !state.user) return;
  const ok = await confirmDialog({
    title: "Load sample content?",
    message: "5 sample authentic Duas & Salafi rulings will be added to the posts collection in Firestore.",
    okText: "Yes, add 5 samples",
    danger: false,
    icon: "✦"
  });
  if (!ok) return;

  setButtonLoading(el.seedSampleBtn, true, "Adding samples…");
  try {
    for (const item of SAMPLE_SALAFI_POSTS) {
      await addDoc(collection(db, "posts"), {
        ...item,
        authorUid: state.user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
    showToast("5 authentic Duas & rulings added successfully!", "success");
  } catch (err) {
    showToast("Failed to add samples: " + err.message, "error");
  } finally {
    setButtonLoading(el.seedSampleBtn, false);
  }
});
