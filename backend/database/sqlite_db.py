import sqlite3
import json
import uuid
import logging
from pathlib import Path
from datetime import datetime, timezone

logger = logging.getLogger(__name__)

DB_PATH = Path(__file__).resolve().parent / 'skycast.db'

def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_connection()
    cursor = conn.cursor()
    # Create users table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            songs TEXT,  -- JSON list of user custom songs
            history TEXT, -- JSON list of user history
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
    ''')
    # Create prediction_history table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS prediction_history (
            id TEXT PRIMARY KEY,
            user_id TEXT,
            timestamp TEXT NOT NULL,
            image_path TEXT,
            weather_class TEXT NOT NULL,
            confidence REAL NOT NULL,
            commentary TEXT,
            songs TEXT,  -- JSON list of recommended songs
            created_at TEXT NOT NULL
        )
    ''')
    # Create songs table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS songs (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            artist TEXT NOT NULL,
            album TEXT,
            weather_type TEXT NOT NULL,
            weather_category TEXT NOT NULL,
            genre TEXT,
            duration INTEGER,
            audio_path TEXT,
            cover_image TEXT,
            bg_image TEXT,
            language TEXT,
            is_active INTEGER NOT NULL DEFAULT 1,
            is_user_added INTEGER NOT NULL DEFAULT 0
        )
    ''')
    conn.commit()
    conn.close()
    logger.info("SQLite database initialized at: %s", DB_PATH)

# Seed default songs if database is empty
def seed_default_songs(default_songs):
    init_db()
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT COUNT(*) FROM songs")
    if cursor.fetchone()[0] == 0:
        for s in default_songs:
            s_id = str(uuid.uuid4())
            cursor.execute('''
                INSERT INTO songs (
                    id, title, artist, album, weather_type, weather_category, 
                    genre, duration, audio_path, cover_image, bg_image, language, is_active, is_user_added
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
            ''', (
                s_id,
                s['title'],
                s['artist'],
                s.get('album', ''),
                s['weather_type'],
                s['weatherCategory'],
                s.get('genre', ''),
                s.get('duration', 0),
                s.get('audio_path', ''),
                s.get('cover_image', ''),
                s.get('bgImage', ''),
                s.get('language', ''),
                1 if s.get('is_active', True) else 0
            ))
        conn.commit()
        logger.info("Successfully seeded default songs in SQLite database.")
    conn.close()

def get_user_by_email(email):
    init_db()
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM users WHERE LOWER(email) = LOWER(?)", (email.strip(),))
    row = cursor.fetchone()
    conn.close()
    if row:
        user = dict(row)
        user['songs'] = json.loads(user['songs']) if user.get('songs') else []
        user['history'] = json.loads(user['history']) if user.get('history') else []
        user['_id'] = user['id'] # MongoDB compatibility
        return user
    return None

def get_user_by_id(user_id):
    init_db()
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM users WHERE id = ?", (user_id,))
    row = cursor.fetchone()
    conn.close()
    if row:
        user = dict(row)
        user['songs'] = json.loads(user['songs']) if user.get('songs') else []
        user['history'] = json.loads(user['history']) if user.get('history') else []
        user['_id'] = user['id'] # MongoDB compatibility
        return user
    return None

def create_user(name, email, password_hash):
    init_db()
    conn = get_connection()
    cursor = conn.cursor()
    user_id = 'usr_' + str(uuid.uuid4()).replace('-', '')[:12]
    now = datetime.now(timezone.utc).isoformat()
    cursor.execute('''
        INSERT INTO users (id, name, email, password, songs, history, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ''', (user_id, name.strip(), email.lower().strip(), password_hash, json.dumps([]), json.dumps([]), now, now))
    conn.commit()
    conn.close()
    return get_user_by_id(user_id)

def sync_user_data(user_id, songs=None, history=None):
    init_db()
    conn = get_connection()
    cursor = conn.cursor()
    now = datetime.now(timezone.utc).isoformat()
    
    if songs is not None and history is not None:
        cursor.execute("UPDATE users SET songs = ?, history = ?, updated_at = ? WHERE id = ?", (json.dumps(songs), json.dumps(history), now, user_id))
    elif songs is not None:
        cursor.execute("UPDATE users SET songs = ?, updated_at = ? WHERE id = ?", (json.dumps(songs), now, user_id))
    elif history is not None:
        cursor.execute("UPDATE users SET history = ?, updated_at = ? WHERE id = ?", (json.dumps(history), now, user_id))
        
    changes = conn.total_changes
    conn.commit()
    conn.close()
    return changes > 0

def get_all_users():
    init_db()
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM users")
    rows = cursor.fetchall()
    conn.close()
    users = []
    for r in rows:
        user = dict(r)
        user['songs'] = json.loads(user['songs']) if user.get('songs') else []
        user['history'] = json.loads(user['history']) if user.get('history') else []
        user['_id'] = user['id']
        users.append(user)
    return users

def get_all_songs():
    init_db()
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM songs WHERE is_active = 1")
    rows = cursor.fetchall()
    conn.close()
    songs = []
    for r in rows:
        s = dict(r)
        s['weatherCategory'] = s['weather_category']
        s['bgImage'] = s['bg_image']
        s['audioUrl'] = s['audio_path']
        s['is_active'] = bool(s['is_active'])
        s['is_user_added'] = bool(s['is_user_added'])
        songs.append(s)
    return songs

def add_prediction_history(user_id, image_path, weather_class, confidence, commentary, songs=None):
    init_db()
    conn = get_connection()
    cursor = conn.cursor()
    history_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    cursor.execute('''
        INSERT INTO prediction_history (id, user_id, timestamp, image_path, weather_class, confidence, commentary, songs, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ''', (history_id, user_id, now, image_path, weather_class, confidence, commentary, json.dumps(songs or []), now))
    conn.commit()
    conn.close()

def get_prediction_history(user_id):
    init_db()
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM prediction_history WHERE user_id = ? ORDER BY timestamp DESC LIMIT 50", (user_id,))
    rows = cursor.fetchall()
    conn.close()
    history = []
    for r in rows:
        h = dict(r)
        h['_id'] = h['id']
        h['songs'] = json.loads(h['songs']) if h.get('songs') else []
        history.append(h)
    return history
