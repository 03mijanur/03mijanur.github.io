# আল-দাওয়াহ (Al-Daua) — Salafi Islamic Knowledge & Authentic Dua Portal

A complete, statically hostable Islamic knowledge and authentic Dua web application following the **Salafi methodology** (Quran, Sahih Sunnah, and the understanding of the Salaf as-Salih). Built with vanilla HTML5, CSS3, ES6+ Modules, Firebase Modular SDK v11 (via CDN), and ImgBB image hosting.

## ✦ v2 — Professional Islamic Redesign (what changed)

The whole visual layer was rebuilt as a **professional Islamic design system** — warm manuscript ivory, deep emerald, antique gold, eight-pointed star (Khatam) lattices, mihrab-arch ornaments and Amiri calligraphy — while **every existing feature, Firestore data structure and Security Rule stays 100% compatible** (same collections, same document fields, same IDs).

**New design highlights**
- Emerald header with gold trim and a scalloped mihrab frieze; gold scroll-progress hairline.
- Manuscript-style Dua cards: star medallion, gold hairline frame, cream Arabic box with ﴿ ﴾ corner ornaments, emerald pronunciation strip, gold meaning strip, chain-of-narration reference badge.
- Light **and** dark themes tuned for the new palette (auto-detects system preference).
- Fully responsive: phone bottom navigation, slide-out drawer, tablet and desktop layouts.

**New features / functions**
| Feature | Where |
| --- | --- |
| Password show/hide toggle (eye button) on all password fields | Sign-in, Register, Admin sign-in |
| Styled confirm dialogs (replaces browser `window.confirm`) for deleting posts, comments, categories and for the sample loader | User portal + Admin |
| Previous / Next navigation + position indicator inside the Focus Reader | Reader modal |
| Copy buttons flash a green "Copied!" state | All copy actions |
| Every action button shows a real spinner loading state | Sign in/out, register, Google sign-in, publish, seed, all deletes |
| Live character counter (0/1000) in the comment field | Comments |
| Relative timestamps ("5 min ago", full date on hover) | Posts, comments, admin lists |
| Keyboard shortcuts: `/` or `Ctrl+K` focus search, `Esc` closes dialogs/drawer | User portal |
| Back-to-top floating button | Both pages |
| Drag & drop image upload onto the ImgBB drop zone | Admin post form |
| Auto slug suggestion for new category IDs | Admin category form |
| Animated stat counters + "View" button for each admin post | Admin hero / post list |
| Offline watchdog: after 10 s without a Firebase answer, a retry banner appears instead of an endless spinner | Both pages |
| Iconified, dismissible toast notifications (success / error / warning / info) | Both pages |

**Nothing was removed** — all original functionality (auth, real-time posts, votes, comments, search, sort, Arabic font scale, share to WhatsApp/Facebook/native, ImgBB uploads, CRUD, category manager, moderation, sample seeder, deep links `?post=…`) is intact.

---

## 📁 Folder Structure

```text
.
├── index.html             # Main User Portal (Auth gate, 3-part Dua cards, search, votes, comments, share)
├── admin.html             # Protected Admin Dashboard (CRUD, ImgBB upload, categories, comment moderation)
├── css/
│   └── style.css          # Professional Islamic design system, Light/Dark mode, responsive layout
├── js/
│   ├── firebase-config.js # Firebase Modular SDK init, ImgBB API key, shared UI toolkit & default categories
│   ├── user-app.js        # User authentication, real-time posts/votes/comments, category filter & search
│   └── admin-app.js       # Admin verification, CRUD forms, ImgBB drop-zone upload, sample seeder
└── README.md              # Setup guide, Firestore Security Rules & GitHub Pages deployment
```

---

## 🔧 1. Firebase Project Setup

### A. Enable Authentication Providers
1. Open [Firebase Console](https://console.firebase.google.com/) and select your project (`al-daua`).
2. Go to **Build → Authentication → Sign-in method**.
3. Enable:
   - **Email/Password**
   - **Google** (select a support email and save)
4. Go to **Authentication → Settings → Authorized domains** and make sure these domains are listed:
   - `localhost` (for local testing)
   - `127.0.0.1` (if using Live Server on `127.0.0.1`)
   - `<your-github-username>.github.io` (for GitHub Pages deployment)

### B. Configure `js/firebase-config.js`
Your `firebaseConfig` and `IMGBB_API_KEY` are already configured in `js/firebase-config.js`. If you ever switch projects or rotate keys, edit the clearly marked sections in `js/firebase-config.js`:
- `export const firebaseConfig = { ... };`
- `export const IMGBB_API_KEY = "YOUR_IMGBB_API_KEY";`

> ⚠️ **Security note:** Firebase Web API keys are safe to expose (access is controlled by Firestore Security Rules), but your **ImgBB API key is NOT** — anyone who finds it can upload images to your ImgBB account. If this repository is public, rotate the ImgBB key regularly at <https://api.imgbb.com/>.

---

## 🛡️ 2. Firebase Firestore Security Rules

1. Go to **Build → Firestore Database** and create the database (Start in **Production mode**).
2. Open the **Rules** tab, replace the rules with the exact ruleset below, and click **Publish**:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function isSignedIn() {
      return request.auth != null;
    }

    function isAdmin() {
      return isSignedIn() && exists(/databases/$(database)/documents/admins/$(request.auth.uid));
    }

    // Admin registry: users can check only their own admin status;
    // admins must be added/removed manually via Firebase Console.
    match /admins/{uid} {
      allow read: if isSignedIn() && request.auth.uid == uid;
      allow write: if false;
    }

    // Categories: authenticated users can read; only admins can manage.
    match /categories/{categoryId} {
      allow read: if isSignedIn();
      allow create, update, delete: if isAdmin();
    }

    // Posts (Duas & Articles): authenticated users can read; only admins can CRUD.
    match /posts/{postId} {
      allow read: if isSignedIn();
      allow create, update, delete: if isAdmin();
    }

    // Votes (Like/Dislike): deterministic doc ID `{postId}_{uid}` enforces 1 vote per user.
    match /votes/{voteId} {
      allow read: if isSignedIn();
      allow create, update: if isSignedIn()
        && request.resource.data.uid == request.auth.uid
        && voteId == request.resource.data.postId + '_' + request.auth.uid
        && request.resource.data.type in ['like', 'dislike'];
      allow delete: if isSignedIn() && (resource.data.uid == request.auth.uid || isAdmin());
    }

    // Comments: authenticated users can read & create; owners or admins can delete.
    match /comments/{commentId} {
      allow read: if isSignedIn();
      allow create: if isSignedIn()
        && request.resource.data.uid == request.auth.uid
        && request.resource.data.text is string
        && request.resource.data.text.size() > 0
        && request.resource.data.text.size() <= 1000;
      allow delete: if isSignedIn() && (resource.data.uid == request.auth.uid || isAdmin());
      allow update: if false;
    }
  }
}
```

---

## 👑 3. Creating Your First Admin Account

Because `admins` writes are locked from client apps for maximum security:

1. Open `admin.html` in your browser and sign in (via Email/Password or Google) using the account you want to make Admin.
2. You will see an **"Admin Access Required"** screen displaying your **UID** with a **Copy UID** button.
3. In Firebase Console → **Firestore Database → Data**:
   - Click **+ Start collection** and name it `admins`.
   - Set the **Document ID** to your copied **UID**.
   - Add a field: `role` (string) = `admin` (and optionally `email`).
   - Click **Save**.
4. Refresh `admin.html` — you now have full access to the Admin Dashboard!
5. Click **"✦ Load 5 Sample Authentic Duas & Rulings"** in the Admin Dashboard to populate 5 starter Salafi Duas & rulings immediately.

---

## 🖼️ 4. ImgBB Image Upload Setup

- `admin.html` uploads images directly from the browser to `https://api.imgbb.com/1/upload` using `IMGBB_API_KEY` in `js/firebase-config.js`.
- You can now **drag & drop** an image onto the drop zone, or click **Choose Image**.
- No Firebase Storage billing plan is required.
- You can get or manage your API key at [https://api.imgbb.com/](https://api.imgbb.com/).

---

## 🚀 5. Deploying to GitHub Pages

Since this project uses pure static HTML/CSS/ES6+ modules with CDN Firebase imports, no `npm install` or build step is needed:

1. Create a new GitHub repository (e.g. `al-daua`).
2. Upload all files (`index.html`, `admin.html`, `README.md`, `css/`, `js/`) to the `main` branch.
3. In your GitHub repo, go to **Settings → Pages**.
4. Under **Build and deployment → Source**, choose **Deploy from a branch**, select `main` and `/ (root)`, then click **Save**.
5. Add `<your-username>.github.io` to **Firebase Console → Authentication → Settings → Authorized domains**.
6. Visit `https://<your-username>.github.io/al-daua/`.

---

## 🧪 Local Testing Tip

Because ES6 modules (`type="module"`) are blocked by browsers on `file://` URLs due to CORS, always serve the folder over a local HTTP server during testing:

```bash
# Python 3
python -m http.server 5500

# or VS Code "Live Server" extension
```
Then open `http://localhost:5500/index.html` and `http://localhost:5500/admin.html`.
