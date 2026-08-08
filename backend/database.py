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

from pymongo import MongoClient

# Connect to MongoDB running on your computer (default port 27017).
# "insightvue" is the name of our database — MongoDB creates it automatically
# the first time we save data into it.
client = MongoClient("mongodb://localhost:27017/")
db = client["insightvue"]

# Three collections — one for each type of data our frontend needs.
users_collection = db["users"]       # login accounts
posts_collection = db["posts"]       # community posts / tweets
messages_collection = db["messages"]  # contact form submissions
