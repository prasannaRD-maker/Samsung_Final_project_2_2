from __future__ import annotations
from pymongo import MongoClient, ASCENDING
from pymongo.database import Database
from config import Config

_client: MongoClient | None = None
_db: Database | None = None

def get_db() -> Database:
    global _client, _db
    if _db is None:
        _client = MongoClient(Config.MONGO_URI, serverSelectionTimeoutMS=3000)
        _db = _client[Config.MONGO_DB_NAME]
        ensure_indexes(_db)
    return _db

def ensure_indexes(db: Database) -> None:
    db.users.create_index([('email', ASCENDING)], unique=True)
    db.songs.create_index([('weather_type', ASCENDING), ('is_active', ASCENDING)])
    db.prediction_history.create_index([('user_id', ASCENDING), ('created_at', ASCENDING)])
    db.favorites.create_index([('user_id', ASCENDING), ('song_id', ASCENDING)], unique=True)
    db.play_history.create_index([('user_id', ASCENDING), ('played_time', ASCENDING)])
