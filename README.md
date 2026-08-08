# InsightVue — Python + MongoDB Backend

A simple campus forum where students share thoughts. This project uses your existing HTML/CSS frontend with a beginner-friendly **Flask + MongoDB** backend.

---

## Step 1: What Your Frontend Already Does

After reading your HTML, CSS, and JavaScript files, here is what **InsightVue** includes:

| Page | Features |
|------|----------|
| **index.html** | Home page, carousel, "Write" button to create a post |
| **explore.html** | Feed of posts, search box, "Create Post" button |
| **login.html** | Login and Sign Up forms |
| **contact.html** | Contact form (name, email, message) |
| **about.html** | Static text only — **no backend needed** |

Your frontend previously used **Firebase** (Firestore + Auth). We replaced it with **Python + MongoDB** while keeping the same UI.

---

## Step 2: What Backend Functionality Is Required

Only features that your frontend actually uses:

| Feature | Needs Backend? | Why |
|---------|----------------|-----|
| Sign Up | Yes | Save user to database |
| Login / Logout | Yes | Verify password, remember session |
| Create Post | Yes | Save post to database (login required) |
| View Posts (Explore) | Yes | Load posts from database |
| Contact Form | Yes | Save message to database |
| Update Profile Picture | Yes | Update user in database |
| Search posts | No | Done in browser (filters visible cards) |
| Category tabs (general, sports…) | No | Not wired up in JavaScript yet |
| About page | No | Static HTML only |

We did **not** add edit/delete posts, JWT tokens, or microservices — your frontend does not use them.

---

## Step 3: MongoDB Collections

### Collection: `users`

**Purpose:** Store login accounts.

| Field | Type | Required? | Why |
|-------|------|-----------|-----|
| `_id` | ObjectId | Auto | MongoDB's unique ID for each user |
| `name` | string | Yes | Display name on posts |
| `email` | string | Yes | Login identifier (unique) |
| `password` | string | Yes | Hashed password (never plain text) |
| `profilePicture` | string | Yes | URL or base64 image path |
| `createdAt` | datetime | Yes | When account was created |

**Example document:**
```json
{
  "_id": "674a1b2c3d4e5f6789012345",
  "name": "GANESH",
  "email": "ganesh@example.com",
  "password": "pbkdf2:sha256:600000$...",
  "profilePicture": "./images/bg3.png",
  "createdAt": "2025-08-08T10:30:00"
}
```

---

### Collection: `posts`

**Purpose:** Store community posts / tweets.

| Field | Type | Required? | Why |
|-------|------|-----------|-----|
| `_id` | ObjectId | Auto | Unique post ID |
| `content` | string | Yes | The post text |
| `author` | string | Yes | Display name shown on the card |
| `userId` | string | Yes | Links post to the user who wrote it |
| `userEmail` | string | Yes | User's email (from original frontend) |
| `profilePicture` | string | Yes | Author's avatar on the post card |
| `timestamp` | datetime | Yes | When the post was created (for sorting) |

**Example document:**
```json
{
  "_id": "674a1b2c3d4e5f6789012346",
  "content": "Great fest this year!",
  "author": "GANESH",
  "userId": "674a1b2c3d4e5f6789012345",
  "userEmail": "ganesh@example.com",
  "profilePicture": "./images/bg3.png",
  "timestamp": "2025-08-08T11:00:00"
}
```

---

### Collection: `messages`

**Purpose:** Store contact form submissions.

| Field | Type | Required? | Why |
|-------|------|-----------|-----|
| `_id` | ObjectId | Auto | Unique message ID |
| `name` | string | Yes | Who sent the message |
| `email` | string | Yes | Reply address |
| `message` | string | Yes | The message text |
| `timestamp` | datetime | Yes | When it was sent |

**Example document:**
```json
{
  "_id": "674a1b2c3d4e5f6789012347",
  "name": "Student Name",
  "email": "student@example.com",
  "message": "I love InsightVue!",
  "timestamp": "2025-08-08T12:00:00"
}
```

---

## Step 4: Why Flask (Not FastAPI)?

| | Flask | FastAPI |
|---|-------|---------|
| Learning curve | Lower | Higher |
| Async/await | Not required | Uses async |
| Route style | `@app.route("/posts")` | `@app.get("/posts")` + types |
| Best for | Small student projects | Larger typed APIs |

We chose **Flask** because your project is small and Flask's code reads top-to-bottom like a tutorial.

---

## Step 5: API Endpoints

### Authentication

| Method | URL | What it does | Receives | Returns | MongoDB |
|--------|-----|--------------|----------|---------|---------|
| POST | `/api/auth/signup` | Create account | `{name, email, password}` | User info + session cookie | `insert_one` in users |
| POST | `/api/auth/login` | Log in | `{email, password}` | User info + session cookie | `find_one` in users |
| POST | `/api/auth/logout` | Log out | (nothing) | Success message | Clears session |
| GET | `/api/auth/me` | Who am I? | (session cookie) | User info or 401 | `find_one` in users |

### Posts

| Method | URL | What it does | Receives | Returns | MongoDB |
|--------|-----|--------------|----------|---------|---------|
| GET | `/api/posts` | Get all posts | (nothing) | List of posts | `find().sort()` in posts |
| POST | `/api/posts` | Create post | `{content, author, profilePicture}` | New post | `insert_one` in posts |

### User Profile

| Method | URL | What it does | Receives | Returns | MongoDB |
|--------|-----|--------------|----------|---------|---------|
| PUT | `/api/users/profile-picture` | Update avatar | `{profilePicture}` | Updated user | `update_one` in users |

### Contact

| Method | URL | What it does | Receives | Returns | MongoDB |
|--------|-----|--------------|----------|---------|---------|
| POST | `/api/messages` | Send message | `{name, email, message}` | Success message | `insert_one` in messages |

---

## Step 6: Project Structure

```
InsightVue/
│
├── backend/
│   ├── app.py              ← Main server + all API routes
│   ├── database.py         ← MongoDB connection
│   └── requirements.txt    ← Python packages to install
│
├── scripts/
│   └── main.js             ← Frontend JavaScript (calls the API)
│
├── styles/                 ← Your CSS (unchanged)
├── images/                 ← Your images (unchanged)
│
├── index.html              ← Home page
├── explore.html            ← Posts feed
├── login.html              ← Login / Sign Up
├── contact.html            ← Contact form
├── about.html              ← Static page
│
└── README.md               ← This file
```

**How the files connect:**

```
Browser (HTML + main.js)
        │
        │  fetch("/api/posts")  ← HTTP request
        ▼
   backend/app.py              ← Receives request, runs Python function
        │
        │  posts_collection.find()
        ▼
   backend/database.py         ← Talks to MongoDB
        │
        ▼
   MongoDB (insightvue database)
```

---

## Step 7: Installation & Setup

### Prerequisites

1. **Python 3.10+** — [python.org/downloads](https://www.python.org/downloads/)
2. **MongoDB Community Server** — [mongodb.com/try/download/community](https://www.mongodb.com/try/download/community)

### 7.1 Install MongoDB

1. Download and install MongoDB Community Server for Windows.
2. During install, check **"Install MongoDB as a Service"** so it starts automatically.
3. Verify it is running:
   ```powershell
   mongosh
   ```
   If you see a MongoDB shell prompt, it works. Type `exit` to leave.

### 7.2 Set Up Python Virtual Environment

A virtual environment keeps this project's packages separate from other Python projects.

```powershell
# Go to the backend folder
cd N:\project_new\InsightVue\backend

# Create a virtual environment (one-time)
python -m venv venv

# Activate it (do this every time you open a new terminal)
.\venv\Scripts\Activate.ps1

# Install required packages
pip install -r requirements.txt
```

**What each command does:**
- `python -m venv venv` — Creates a folder `venv/` with an isolated Python
- `Activate.ps1` — Switches your terminal to use that isolated Python
- `pip install -r requirements.txt` — Installs Flask and PyMongo

### 7.3 Start the Backend

```powershell
# Make sure venv is activated and you are in the backend folder
python app.py
```

You should see:
```
 * Running on http://127.0.0.1:5000
```

### 7.4 Open the Website

Open your browser and go to:

**http://localhost:5000**

Flask serves both your HTML pages AND the API from the same address. You do **not** need to open HTML files directly anymore.

---

## Step 8: How to Test Each Feature

### Test Sign Up
1. Go to http://localhost:5000/login.html
2. Click **Sign Up**, fill in name/email/password, submit
3. In MongoDB, check: `mongosh` → `use insightvue` → `db.users.find()`

### Test Login
1. Log out, then log in with the same email/password
2. Navbar should show **logout** instead of **sign in**

### Test Create Post
1. Log in, go to Explore, click **Create Post**
2. Type a message, click **POST**
3. Check: `db.posts.find()`

### Test View Posts
1. Go to http://localhost:5000/explore.html
2. Posts should appear in the feed

### Test Contact Form
1. Go to Contact → **email us** → fill form → Send
2. Check: `db.messages.find()`

### Test API with curl (optional)

```powershell
# Get all posts
curl http://localhost:5000/api/posts

# Sign up
curl -X POST http://localhost:5000/api/auth/signup -H "Content-Type: application/json" -d "{\"name\":\"Test\",\"email\":\"test@test.com\",\"password\":\"123456\"}"
```

---

## Step 9: How Frontend Talks to Backend (The Full Flow)

Example: creating a post when you click **POST**.

1. **You click POST** in the browser.
2. **main.js** runs `fetch("/api/posts", { method: "POST", body: JSON.stringify({content: "..."}) })`.
3. **Flask** receives the request at the `@app.route("/api/posts", methods=["POST"])` function in `app.py`.
4. **app.py** checks the session cookie — are you logged in?
5. **app.py** calls `posts_collection.insert_one({...})` from `database.py`.
6. **PyMongo** sends the data to MongoDB, which saves it in the `posts` collection.
7. **app.py** returns JSON: `{"message": "Post created!", "post": {...}}`.
8. **main.js** receives the response and shows "Post created successfully!".

---

## Step 10: Common Errors

| Error | Cause | Fix |
|-------|-------|-----|
| `Connection refused` / MongoDB error | MongoDB is not running | Start MongoDB service or run `mongod` |
| `ModuleNotFoundError: flask` | Packages not installed | Activate venv, run `pip install -r requirements.txt` |
| `Failed to load posts. Is the backend running?` | Flask server not started | Run `python app.py` in backend folder |
| Page looks broken / no styles | Opened HTML file directly (`file://`) | Use http://localhost:5000 instead |
| CORS error | Frontend and backend on different ports | Use Flask server (serves both) — don't use Live Server separately |
| `Invalid email or password` | Wrong credentials | Sign up first, or check email/password |
| `401 You must be logged in` | Session expired | Log in again |

---

## What Would Happen If We Removed Each Part?

| Part | If removed... |
|------|---------------|
| `database.py` | No connection to MongoDB — all API calls fail |
| `app.py` | No server — browser has nothing to talk to |
| `main.js` | Buttons do nothing — no requests sent |
| Flask sessions | User would have to log in on every single action |
| Password hashing | Passwords stored in plain text — major security risk |
| MongoDB | Nowhere to save users, posts, or messages |

---

## Quick Reference: Run the Project

Every time you work on this project:

```powershell
cd N:\project_new\InsightVue\backend
.\venv\Scripts\Activate.ps1
python app.py
```

Then open **http://localhost:5000** in your browser.

Happy learning!
