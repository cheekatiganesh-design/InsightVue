# InsightVue Backend — Complete Guide

**Python + Flask + MongoDB Student Project**

*Generated for learning backend development*

---

## Table of Contents

1. Backend Files Overview
2. Purpose of Each File
3. app.py Explained (Section by Section)
4. MongoDB Explained
5. PyMongo Explained
6. Complete Data Flow Example
7. Frontend ↔ Backend Connection
8. Setup Commands Explained
9. Complexity Check
10. What Needs to Change
11. Windows + VS Code Setup Steps
12. Short Checklist

---

# 1. Backend Files Overview

There are exactly **3 backend files**. Nothing else in the `backend/` folder:

| File | Lines | Role |
|------|-------|------|
| `backend/app.py` | 332 | Main server: API routes + serves your HTML |
| `backend/database.py` | 29 | MongoDB connection only |
| `backend/requirements.txt` | 2 | Lists Python packages to install |

That is intentionally minimal for a student project.

---

# 2. Purpose of Each File

## requirements.txt

**What is it?** A shopping list of Python libraries this project needs.

**Why?** So you can install everything with one command instead of guessing package names.

**Contents:**
- `flask` — runs the web server / API
- `pymongo` — talks to MongoDB

No Redis, no JWT library, no Docker, no extra tools.

---

## database.py

**What is it?** The file that connects Python to MongoDB.

**Why separate from app.py?** So all database connection code lives in one small place. If you change the database name or connection URL, you edit one file.

**What would happen if removed?** You would put the same 5 lines inside `app.py`. It would still work, but `app.py` would be longer and harder to read.

**Full file contents:**

```python
from pymongo import MongoClient

client = MongoClient("mongodb://localhost:27017/")
db = client["insightvue"]

users_collection = db["users"]
posts_collection = db["posts"]
messages_collection = db["messages"]
```

---

## app.py

**What is it?** The heart of the backend.

It does two jobs:
1. **Serves your website** (HTML, CSS, JS, images) at `http://localhost:5000`
2. **Handles API requests** from JavaScript (`/api/posts`, `/api/auth/login`, etc.)

**What would happen if removed?** There is no backend. The frontend buttons would fail because nothing is listening for requests.

---

# 3. app.py Explained (Section by Section)

## What is Flask?

**Flask** is a small Python library that turns your computer into a **web server**.

When someone visits `http://localhost:5000/api/posts`, Flask:
1. Receives the request
2. Runs the matching Python function
3. Sends back a response (usually JSON)

**Why Flask here?**
- Simple `@app.route(...)` syntax
- No async/await
- Very common in beginner tutorials
- Fits a small project like InsightVue

**Why Flask over FastAPI?**
- Fewer new concepts (no async, no Pydantic models)
- Routes read top-to-bottom like a tutorial
- Perfect for small student projects

---

## Imports

```python
import os
from datetime import datetime
```
- `os` — finds file paths (so Flask can serve your HTML folder)
- `datetime` — stores when posts/messages were created

```python
from bson import ObjectId
from bson.errors import InvalidId
```
- **BSON** — MongoDB's internal ID format (`ObjectId`)
- **Why?** MongoDB uses `_id` like `674a1b2c3d4e5f6789012345`, not a simple number
- `InvalidId` — catches bad IDs safely

```python
from flask import Flask, jsonify, request, send_from_directory, session
```

| Import | Purpose |
|--------|---------|
| `Flask` | Creates the app |
| `jsonify` | Converts Python dict → JSON response |
| `request` | Reads data sent from frontend (body, headers) |
| `send_from_directory` | Sends HTML/CSS/JS files to browser |
| `session` | Remembers logged-in user via cookie |

```python
from werkzeug.security import check_password_hash, generate_password_hash
```
- **Werkzeug** — comes with Flask
- **Why?** Hash passwords before saving (never store plain text)
- No separate `bcrypt` library needed

```python
from database import messages_collection, posts_collection, users_collection
```
- Imports the 3 MongoDB collections from `database.py`

---

## Flask App Creation

```python
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
```
Points to the `InsightVue/` folder (parent of `backend/`). Flask uses this to serve `index.html`, CSS, etc.

```python
app = Flask(__name__)
```
Creates the Flask application object. All routes attach to `app`.

```python
app.secret_key = "insightvue-dev-secret-change-in-production"
```
**What is this?** A secret string Flask uses to encrypt **session cookies**.

**Why needed?** Your frontend requires login to post. After login, Flask stores `user_id` in a session cookie so the user stays logged in.

**Is this JWT?** No. This is **Flask sessions** — simpler and appropriate here.

---

## Helper Functions

| Function | Why it exists |
|----------|---------------|
| `user_to_json()` | MongoDB `_id` is an ObjectId; frontend needs a string `"id"` |
| `post_to_json()` | Same + formats timestamp as readable text |
| `get_logged_in_user()` | Reads session cookie → finds user in MongoDB |
| `require_login()` | Reused check: "Are you logged in?" for protected routes |

---

## Serving Frontend

```python
@app.route("/")
def home():
    return send_from_directory(BASE_DIR, "index.html")

@app.route("/<path:filename>")
def serve_static(filename):
    return send_from_directory(BASE_DIR, filename)
```

**Why?** So you open **one URL** (`http://localhost:5000`) and get both your HTML pages and the API at `/api/...`.

**Benefit:** Same origin → no CORS headaches for a beginner.

---

## API Routes — One by One

### POST /api/auth/signup

| | |
|---|---|
| **Triggered by** | Sign Up form on `login.html` |
| **Receives** | `{ "name": "...", "email": "...", "password": "..." }` |
| **Does** | Validates → checks duplicate email → hashes password → saves user |
| **MongoDB** | `users_collection.insert_one(...)` |
| **Returns** | `{ "message": "...", "user": { id, name, email, profilePicture } }` |
| **Also** | Sets session cookie (auto login after signup) |

---

### POST /api/auth/login

| | |
|---|---|
| **Receives** | `{ "email": "...", "password": "..." }` |
| **Does** | Finds user by email → checks password hash |
| **MongoDB** | `users_collection.find_one({"email": email})` |
| **Returns** | User info + session cookie |
| **Error** | `401` if wrong email/password |

---

### POST /api/auth/logout

| | |
|---|---|
| **Receives** | Nothing |
| **Does** | Clears session |
| **MongoDB** | None |
| **Returns** | `{ "message": "Logged out successfully!" }` |

---

### GET /api/auth/me

| | |
|---|---|
| **Triggered by** | Every page load (navbar check) |
| **Receives** | Session cookie (automatic) |
| **Does** | "Who is logged in right now?" |
| **MongoDB** | `users_collection.find_one({"_id": ...})` |
| **Returns** | `{ "user": {...} }` or `401` if not logged in |

---

### PUT /api/users/profile-picture

| | |
|---|---|
| **Triggered by** | Clicking profile image in post popup |
| **Receives** | `{ "profilePicture": "url or base64 string" }` |
| **Requires** | Login |
| **MongoDB** | `users_collection.update_one(..., {"$set": {...}})` |
| **Returns** | Updated user object |

---

### GET /api/posts

| | |
|---|---|
| **Triggered by** | Opening `explore.html` |
| **Receives** | Nothing |
| **MongoDB** | `posts_collection.find().sort("timestamp", -1).limit(50)` |
| **Returns** | `{ "posts": [ {...}, {...} ] }` |

---

### POST /api/posts

| | |
|---|---|
| **Triggered by** | Submitting tweet/post form |
| **Receives** | `{ "content": "...", "author": "...", "profilePicture": "..." }` |
| **Requires** | Login |
| **MongoDB** | `posts_collection.insert_one(...)` |
| **Returns** | `{ "message": "...", "post": {...} }` |

---

### POST /api/messages

| | |
|---|---|
| **Triggered by** | Contact form on `contact.html` |
| **Receives** | `{ "name": "...", "email": "...", "message": "..." }` |
| **MongoDB** | `messages_collection.insert_one(...)` |
| **Returns** | `{ "message": "Message sent successfully!" }` |

---

## Start Server

```python
if __name__ == "__main__":
    app.run(debug=True, port=5000)
```

Runs the server on port **5000**. `debug=True` shows helpful errors while learning.

---

# 4. MongoDB Explained

## Local or Atlas?

**This project uses MongoDB locally on your computer.**

Evidence in `database.py`:

```python
client = MongoClient("mongodb://localhost:27017/")
```

- `localhost` = your machine
- `27017` = MongoDB's default port

**Not MongoDB Atlas** (cloud). You must install MongoDB Community Server on Windows.

---

## How Python Connects

```python
from pymongo import MongoClient

client = MongoClient("mongodb://localhost:27017/")  # connect to local MongoDB
db = client["insightvue"]                            # database name
users_collection = db["users"]                       # collection (like a table)
```

MongoDB creates the database and collections automatically the first time you insert data.

---

## Collections & Fields

### Collection: users

| Field | Example | Why |
|-------|---------|-----|
| `_id` | ObjectId (auto) | Unique user ID |
| `name` | `"GANESH"` | Shown on posts |
| `email` | `"ganesh@nitw.ac.in"` | Login |
| `password` | `"pbkdf2:sha256:..."` | Hashed, never plain text |
| `profilePicture` | `"./images/bg3.png"` | Avatar |
| `createdAt` | datetime | Account creation time |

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

### Collection: posts

| Field | Example | Why |
|-------|---------|-----|
| `_id` | ObjectId (auto) | Unique post ID |
| `content` | `"Great fest!"` | Post text |
| `author` | `"GANESH"` | Display name |
| `userId` | `"674a..."` | Who wrote it |
| `userEmail` | `"ganesh@..."` | From original frontend |
| `profilePicture` | URL/base64 | Avatar on card |
| `timestamp` | datetime | Sort newest first |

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

### Collection: messages

| Field | Example | Why |
|-------|---------|-----|
| `_id` | ObjectId (auto) | Unique message ID |
| `name` | `"Student"` | Sender name |
| `email` | `"student@..."` | Reply address |
| `message` | `"Hello!"` | Message body |
| `timestamp` | datetime | When sent |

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

## CRUD Operations in Your Project

| Operation | Used? | Where | PyMongo method |
|-----------|-------|-------|----------------|
| **Create (Insert)** | Yes | Signup, posts, contact | `insert_one({...})` |
| **Read (Find)** | Yes | Login, get posts, check session | `find_one({...})`, `find()` |
| **Update** | Yes | Profile picture only | `update_one({...}, {"$set": {...}})` |
| **Delete** | No | Frontend has no delete feature | Not implemented |

**Example insert (signup):**
```python
result = users_collection.insert_one(user_doc)
# result.inserted_id → new user's _id
```

**Example find (login):**
```python
user = users_collection.find_one({"email": email})
```

**Example find many (explore feed):**
```python
posts = posts_collection.find().sort("timestamp", -1).limit(50)
```

**Example update (profile picture):**
```python
users_collection.update_one(
    {"_id": user["_id"]},
    {"$set": {"profilePicture": profile_picture}}
)
```

---

# 5. PyMongo Explained

**What is PyMongo?**
The official Python driver for MongoDB. It lets Python send commands like "insert this document" or "find all posts."

**Why do we need it?**
Flask does not speak MongoDB natively. PyMongo is the bridge.

**How it connects the stack:**

```
Flask (Python)  →  PyMongo  →  MongoDB
```

**What if removed?**
Python cannot talk to MongoDB. Every API route that saves or reads data would fail.

---

# 6. Complete Data Flow Example

## Creating a Post — Step by Step

```
1. User on explore.html clicks "Create Post", types text, clicks POST
        ↓
2. main.js runs:
   fetch("/api/posts", {
     method: "POST",
     body: JSON.stringify({ content: "Hello!", author: "GANESH", ... }),
     credentials: "include"   ← sends session cookie
   })
        ↓
3. Flask receives POST at create_post() in app.py
        ↓
4. require_login() checks session cookie → finds user in MongoDB
        ↓
5. app.py builds post_doc and calls:
   posts_collection.insert_one(post_doc)   ← PyMongo
        ↓
6. MongoDB saves document in "posts" collection
        ↓
7. PyMongo returns inserted_id to Python
        ↓
8. app.py returns JSON:
   { "message": "Post created successfully!", "post": {...} }
        ↓
9. main.js receives response → shows alert → calls loadPosts()
        ↓
10. loadPosts() calls GET /api/posts → feed refreshes on screen
```

---

# 7. Frontend ↔ Backend Connection

## Which Pages Talk to the Backend?

| Page | Uses backend? | Loads main.js? |
|------|---------------|----------------|
| index.html | Yes (auth, write post) | Yes |
| explore.html | Yes (auth, posts, create post) | Yes |
| login.html | Yes (login, signup) | Yes |
| contact.html | Yes (contact form) | Yes |
| about.html | No (static only) | No |

## JavaScript File

**Only `scripts/main.js`** makes API calls.

(`scripts/firebase.js` is leftover from the old Firebase setup and is **not used**.)

## Feature → API Mapping

| Feature | Page | Method | URL | Sends | Receives |
|---------|------|--------|-----|-------|----------|
| Check login | All with navbar | GET | /api/auth/me | Cookie | `{ user: {...} }` or 401 |
| Sign up | login.html | POST | /api/auth/signup | name, email, password | user + cookie |
| Log in | login.html | POST | /api/auth/login | email, password | user + cookie |
| Log out | All with navbar | POST | /api/auth/logout | nothing | success message |
| Create post | index, explore | POST | /api/posts | content, author, profilePicture | new post |
| Load posts | explore | GET | /api/posts | nothing | `{ posts: [...] }` |
| Contact form | contact | POST | /api/messages | name, email, message | success message |
| Profile picture | index, explore | PUT | /api/users/profile-picture | profilePicture | updated user |

All requests go through the `apiRequest()` helper in `main.js`, which uses `fetch()` with `credentials: "include"` so the session cookie is sent.

---

# 8. Setup Commands Explained

## cd N:\project_new\InsightVue\backend

**What:** Change directory to the backend folder.
**Why:** Python needs to run from here (or know where `app.py` and `database.py` are).

---

## python -m venv venv

**What:** Creates a folder `venv/` with an isolated Python environment.
**Why:** Keeps Flask and PyMongo for this project only, without affecting other Python projects.
**When:** Once, the first time.

---

## .\venv\Scripts\Activate.ps1

**What:** Activates the virtual environment.
**Why:** After this, `pip install` and `python` use the isolated environment.
**When:** Every new terminal session before running the backend.

**Note:** If PowerShell blocks it, run once (as Administrator):
```
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

---

## pip install -r requirements.txt

**What:** Reads `requirements.txt` and installs Flask + PyMongo into `venv`.
**Why:** Your code imports `flask` and `pymongo`; they must be installed first.
**When:** Once after creating venv (again if you delete `venv`).

---

## python app.py

**What:** Starts the Flask web server on port 5000.
**Why:** Until this runs, nothing listens at `http://localhost:5000`.
**When:** Every time you want to use the site. Keep this terminal open while testing.

---

# 9. Complexity Check

## Verdict: Appropriate for a Beginner Student Project

### What is Simple and Correct

| Choice | Assessment |
|--------|------------|
| Only 3 backend files | Minimal |
| Flask + PyMongo only | No extra libraries |
| Session auth (not JWT) | Required by frontend; simpler than JWT |
| Password hashing via Werkzeug | Built into Flask |
| No delete/edit post APIs | Matches frontend |
| No repository/service layers | Direct PyMongo in routes |
| Local MongoDB | Easier to learn than Atlas for first setup |
| Flask serves HTML + API together | Avoids CORS confusion |

### About Authentication

Your frontend **requires login** to create posts and change profile pictures. What you have is the **simplest reasonable option**:
- Flask sessions (cookie)
- Not JWT, not OAuth, not Firebase

### Minor Notes (Not Blockers)

| Item | Note |
|------|------|
| database.py separate | Could merge into app.py; separation is fine for learning |
| Helper functions in app.py | Small, reduce repetition |
| scripts/firebase.js | Old unused file; does not affect backend |

**Nothing needs to be simplified before you install and test.**

---

# 10. What Needs to Change?

**Before first run: nothing in the code.**

You do need to **install and start MongoDB locally** because the code expects:

```
mongodb://localhost:27017/
```

If MongoDB is not running, signup/posts/contact will fail with a connection error.

---

# 11. Windows + VS Code Setup Steps

## A. Install MongoDB (One Time)

1. Download **MongoDB Community Server** for Windows:
   https://www.mongodb.com/try/download/community

2. Run installer → choose **Complete** → check **Install MongoDB as a Service**.

3. Verify in a terminal:
   ```
   mongosh
   ```
   If you get a MongoDB shell prompt, it works. Type `exit` to leave.

---

## B. Set Up Python Backend (One Time)

1. Open VS Code → **Terminal → New Terminal**

2. Run:
   ```
   cd N:\project_new\InsightVue\backend
   python -m venv venv
   .\venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   ```

---

## C. Start Backend (Every Session)

```
cd N:\project_new\InsightVue\backend
.\venv\Scripts\Activate.ps1
python app.py
```

Leave this terminal running. You should see: `Running on http://127.0.0.1:5000`

---

## D. Test in Browser

Open: **http://localhost:5000**

| Test | Steps | Verify in MongoDB |
|------|-------|-------------------|
| Sign up | login.html → Sign Up | mongosh → use insightvue → db.users.find() |
| Login | Log out → log in again | Navbar shows Logout |
| Create post | Explore → Create Post | db.posts.find() |
| View posts | explore.html | Posts appear in feed |
| Contact | contact.html → email us | db.messages.find() |

---

## Common Errors

| Error | Cause | Fix |
|-------|-------|-----|
| Connection refused / MongoDB error | MongoDB not running | Start MongoDB service |
| ModuleNotFoundError: flask | Packages not installed | Activate venv, pip install |
| Failed to load posts | Flask not started | Run python app.py |
| Page looks broken | Opened HTML via file:// | Use http://localhost:5000 |
| CORS error | Different ports | Use Flask server only |
| Invalid email or password | Wrong credentials | Sign up first |
| 401 You must be logged in | Session expired | Log in again |

---

# 12. Short Checklist

- [ ] Understand: 3 backend files (app.py, database.py, requirements.txt)
- [ ] Understand: MongoDB is **local**, not Atlas
- [ ] Install MongoDB Community Server on Windows
- [ ] Verify with mongosh
- [ ] Create venv: python -m venv venv
- [ ] Activate venv: .\venv\Scripts\Activate.ps1
- [ ] Install packages: pip install -r requirements.txt
- [ ] Start server: python app.py
- [ ] Open site at http://localhost:5000 (not by double-clicking HTML)
- [ ] Test: sign up → login → create post → contact form

---

# Project Structure

```
InsightVue/
│
├── backend/
│   ├── app.py              ← Main server + all API routes
│   ├── database.py         ← MongoDB connection
│   └── requirements.txt    ← Python packages
│
├── scripts/
│   └── main.js             ← Frontend JavaScript (calls the API)
│
├── styles/                 ← CSS (unchanged)
├── images/                 ← Images (unchanged)
│
├── index.html              ← Home page
├── explore.html            ← Posts feed
├── login.html              ← Login / Sign Up
├── contact.html            ← Contact form
├── about.html              ← Static page
│
└── README.md
```

---

*End of InsightVue Backend Guide*
