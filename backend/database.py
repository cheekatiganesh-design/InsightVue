"""
database.py — Connects Python to MongoDB.

What is this?
  A small file whose only job is to talk to the MongoDB database.

Why separate from app.py?
  So app.py stays focused on API routes, and all database connection
  code lives in one place that is easy to find and understand.

What would happen if we removed it?
  app.py would need to create the MongoDB connection itself, and if we
  ever changed the database name or connection string we would hunt through
  a bigger file to fix it.
"""

# Connect to MongoDB running on your computer (default port 27017).
# "insightvue" is the name of our database — MongoDB creates it automatically
# the first time we save data into it.
import os
from dotenv import load_dotenv
from pymongo import MongoClient

# Load variables from .env
load_dotenv()

# Get MongoDB connection string
MONGODB_URI = os.environ.get("MONGODB_URI")

if not MONGODB_URI:
    raise RuntimeError("MONGODB_URI environment variable is not set")

# Connect to MongoDB Atlas
client = MongoClient(MONGODB_URI)

# Select database
db = client["insightvue"]

# Collections
users_collection = db["users"]
posts_collection = db["posts"]
messages_collection = db["messages"]