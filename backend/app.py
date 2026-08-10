"""
app.py — The main Python backend file.

What is this?
  This file creates a web server that listens for requests from your
  frontend (the HTML pages) and responds with data from MongoDB.

What is Flask?
  Flask is a small Python library for building web servers / APIs.
  We chose Flask over FastAPI because:
    - Fewer new concepts (no async/await, no type hints required)
    - Routes look like simple functions with @app.route decorators
    - Perfect for small student projects

What is an API?
  An API (Application Programming Interface) is a set of URLs your frontend
  can call to get or send data. For example:
    GET  /api/posts     → "give me all posts"
    POST /api/posts     → "save this new post"

How to run:
  cd backend
  python app.py
  Then open http://localhost:5000 in your browser.
"""

import os
from datetime import datetime

from bson import ObjectId
from bson.errors import InvalidId
from flask import Flask, jsonify, request, send_from_directory, session
from werkzeug.security import check_password_hash, generate_password_hash

from backend.database import messages_collection, posts_collection, users_collection
# ---------------------------------------------------------------------------
# Flask setup
# ---------------------------------------------------------------------------

# BASE_DIR points to the InsightVue folder (one level above backend/)
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

app = Flask(__name__)

# Secret key is used to encrypt session cookies (keeps users logged in).
# In a real production app you would use an environment variable instead.
app.secret_key = os.environ.get("SECRET_KEY", "insightvue-dev-secret")


# ---------------------------------------------------------------------------
# Helper functions
# ---------------------------------------------------------------------------

def user_to_json(user):
    """Convert a MongoDB user document into JSON the frontend can use."""
    return {
        "id": str(user["_id"]),
        "name": user.get("name", "USER"),
        "email": user.get("email", ""),
        "profilePicture": user.get("profilePicture", "./images/bg3.png"),
    }


def post_to_json(post):
    """Convert a MongoDB post document into JSON the frontend can use."""
    timestamp = post.get("timestamp")
    if isinstance(timestamp, datetime):
        timestamp = timestamp.isoformat()

    return {
        "id": str(post["_id"]),
        "content": post.get("content", ""),
        "author": post.get("author", "Anonymous"),
        "userId": post.get("userId", ""),
        "userEmail": post.get("userEmail", ""),
        "profilePicture": post.get("profilePicture", "./images/bg3.png"),
        "timestamp": timestamp,
    }


def get_logged_in_user():
    """Return the logged-in user document, or None if nobody is logged in."""
    user_id = session.get("user_id")
    if not user_id:
        return None
    try:
        return users_collection.find_one({"_id": ObjectId(user_id)})
    except InvalidId:
        return None


def require_login():
    """Return (user, error_response). If not logged in, error_response is set."""
    user = get_logged_in_user()
    if not user:
        return None, (jsonify({"error": "You must be logged in."}), 401)
    return user, None


# ---------------------------------------------------------------------------
# Serve frontend HTML / CSS / JS / images
# ---------------------------------------------------------------------------
# Flask serves both the API and your existing frontend from ONE server.
# That way the frontend and backend share the same address (localhost:5000)
# and we avoid CORS errors (explained in README).

@app.route("/")
def home():
    return send_from_directory(BASE_DIR, "index.html")


@app.route("/<path:filename>")
def serve_static(filename):
    # Don't let this catch API routes
    if filename.startswith("api/"):
        return jsonify({"error": "Not found"}), 404
    return send_from_directory(BASE_DIR, filename)


# ---------------------------------------------------------------------------
# AUTH routes — login, signup, logout, check who is logged in
# ---------------------------------------------------------------------------

@app.route("/api/auth/signup", methods=["POST"])
def signup():
    """
    POST /api/auth/signup
    Receives: { name, email, password }
    Returns:  user info + sets a session cookie so the user stays logged in
    MongoDB:  inserts one document into the "users" collection
    """
    data = request.get_json(silent=True) or {}

    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not name or not email or not password:
        return jsonify({"error": "Please fill all fields."}), 400

    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters."}), 400

    if users_collection.find_one({"email": email}):
        return jsonify({"error": "An account with this email already exists."}), 400

    user_doc = {
        "name": name.upper(),
        "email": email,
        # Never store plain-text passwords — always hash them.
        "password": generate_password_hash(password),
        "profilePicture": "./images/bg3.png",
        "createdAt": datetime.utcnow(),
    }

    result = users_collection.insert_one(user_doc)
    session["user_id"] = str(result.inserted_id)

    user_doc["_id"] = result.inserted_id
    return jsonify({"message": "Account created successfully!", "user": user_to_json(user_doc)}), 201


@app.route("/api/auth/login", methods=["POST"])
def login():
    """
    POST /api/auth/login
    Receives: { email, password }
    Returns:  user info + session cookie
    MongoDB:  finds user by email, checks password hash
    """
    data = request.get_json(silent=True) or {}

    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"error": "Please fill all fields."}), 400

    user = users_collection.find_one({"email": email})
    if not user or not check_password_hash(user["password"], password):
        return jsonify({"error": "Invalid email or password."}), 401

    session["user_id"] = str(user["_id"])
    return jsonify({"message": "Logged in successfully!", "user": user_to_json(user)})


@app.route("/api/auth/logout", methods=["POST"])
def logout():
    """
    POST /api/auth/logout
    Clears the session cookie so the user is logged out.
    """
    session.pop("user_id", None)
    return jsonify({"message": "Logged out successfully!"})


@app.route("/api/auth/me", methods=["GET"])
def me():
    """
    GET /api/auth/me
    Returns the currently logged-in user's info (or 401 if not logged in).
    The frontend calls this on every page load to update the navbar.
    """
    user = get_logged_in_user()
    if not user:
        return jsonify({"error": "Not logged in."}), 401
    return jsonify({"user": user_to_json(user)})


# ---------------------------------------------------------------------------
# USER routes — update profile picture
# ---------------------------------------------------------------------------

@app.route("/api/users/profile-picture", methods=["PUT"])
def update_profile_picture():
    """
    PUT /api/users/profile-picture
    Receives: { profilePicture }  (URL or base64 string)
    Returns:  updated user info
    MongoDB:  updates the logged-in user's profilePicture field
    """
    user, error = require_login()
    if error:
        return error

    data = request.get_json(silent=True) or {}
    profile_picture = (data.get("profilePicture") or "").strip()

    if not profile_picture:
        return jsonify({"error": "Profile picture is required."}), 400

    users_collection.update_one(
        {"_id": user["_id"]},
        {"$set": {"profilePicture": profile_picture}},
    )

    updated_user = users_collection.find_one({"_id": user["_id"]})
    return jsonify({"message": "Profile picture updated!", "user": user_to_json(updated_user)})


# ---------------------------------------------------------------------------
# POST routes — create and read community posts
# ---------------------------------------------------------------------------

@app.route("/api/posts", methods=["GET"])
def get_posts():
    """
    GET /api/posts
    Returns all posts, newest first (up to 50).
    MongoDB:  find() on the "posts" collection, sorted by timestamp
    """
    posts = (
        posts_collection.find()
        .sort("timestamp", -1)
        .limit(50)
    )
    return jsonify({"posts": [post_to_json(p) for p in posts]})


@app.route("/api/posts", methods=["POST"])
def create_post():
    """
    POST /api/posts
    Receives: { content, author, profilePicture }
    Returns:  the newly created post
    MongoDB:  insert_one into "posts" collection
    """
    user, error = require_login()
    if error:
        return error

    data = request.get_json(silent=True) or {}
    content = (data.get("content") or "").strip()

    if not content:
        return jsonify({"error": "Post content cannot be empty."}), 400

    post_doc = {
        "content": content,
        "author": data.get("author") or user.get("name", "USER"),
        "userId": str(user["_id"]),
        "userEmail": user.get("email", ""),
        "profilePicture": data.get("profilePicture") or user.get("profilePicture", "./images/bg3.png"),
        "timestamp": datetime.utcnow(),
    }

    result = posts_collection.insert_one(post_doc)
    post_doc["_id"] = result.inserted_id
    return jsonify({"message": "Post created successfully!", "post": post_to_json(post_doc)}), 201


# ---------------------------------------------------------------------------
# CONTACT routes — save contact form messages
# ---------------------------------------------------------------------------

@app.route("/api/messages", methods=["POST"])
def create_message():
    """
    POST /api/messages
    Receives: { name, email, message }
    Returns:  success message
    MongoDB:  insert_one into "messages" collection
    """
    data = request.get_json(silent=True) or {}

    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip()
    message = (data.get("message") or "").strip()

    if not name or not email or not message:
        return jsonify({"error": "Please fill all fields."}), 400

    message_doc = {
        "name": name,
        "email": email,
        "message": message,
        "timestamp": datetime.utcnow(),
    }

    messages_collection.insert_one(message_doc)
    return jsonify({"message": "Message sent successfully!"}), 201


# ---------------------------------------------------------------------------
# Start the server
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    # debug=True gives helpful error pages while learning (turn off in production)
    app.run(debug=True, port=5000)
