from __future__ import annotations
import json
import os
from pathlib import Path
from datetime import timedelta
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / '.env', override=True)

class Config:
    BASE_DIR = BASE_DIR
    SECRET_KEY = os.getenv('SECRET_KEY', 'change-me')
    JWT_SECRET_KEY = os.getenv('JWT_SECRET_KEY', SECRET_KEY)
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=int(os.getenv('JWT_EXPIRES_HOURS', '24')))
    MONGO_URI = os.getenv('MONGO_URI', 'mongodb://localhost:27017/skycast')
    MONGO_DB_NAME = os.getenv('MONGO_DB_NAME', 'skycast')
    GEMINI_API_KEY = os.getenv('GEMINI_API_KEY', '')
    GEMINI_MODEL = os.getenv('GEMINI_MODEL', 'gemini-2.0-flash')
    MODEL_PATH = Path(os.getenv('MODEL_PATH', BASE_DIR / 'models' / 'weather_model.keras'))
    LABELS_PATH = Path(os.getenv('LABELS_PATH', BASE_DIR / 'models' / 'weather_labels.json'))
    MAX_CONTENT_LENGTH = int(os.getenv('MAX_UPLOAD_MB', '50')) * 1024 * 1024
    UPLOAD_FOLDER = BASE_DIR / 'uploads'
    SONG_FOLDER = BASE_DIR / 'static' / 'songs'
    TTS_FOLDER = BASE_DIR / 'static' / 'tts'
    CORS_ORIGINS = os.getenv('CORS_ORIGINS', '*')
    RATE_LIMIT_DEFAULT = os.getenv('RATE_LIMIT_DEFAULT', '200 per day,100 per hour')
    BCRYPT_LOG_ROUNDS = int(os.getenv('BCRYPT_LOG_ROUNDS', '12'))

    @classmethod
    def labels(cls) -> list[str]:
        if cls.LABELS_PATH.exists():
            return json.loads(cls.LABELS_PATH.read_text())
        return ['Cloudy', 'Rainy', 'Shine', 'Sunrise']
