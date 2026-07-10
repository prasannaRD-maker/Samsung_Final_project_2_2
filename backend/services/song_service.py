from __future__ import annotations
from database import sqlite_db

DEFAULT_SONGS = []

def serialize_song(song: dict | None) -> dict | None:
    if not song: return None
    out = dict(song)
    out['id'] = str(out.pop('_id', out.get('id', '')))
    out.setdefault('weatherCategory', map_weather_category(out.get('weather_type','')))
    out.setdefault('bgImage', out.get('cover_image',''))
    out.setdefault('audioUrl', out.get('audio_path',''))
    return out

def map_weather_category(weather: str) -> str:
    w = (weather or '').lower()
    if 'rain' in w: return 'Rainy'
    if 'cloud' in w or 'fog' in w or 'snow' in w or 'thunder' in w: return 'Cloudy'
    if 'shine' in w or 'sunny' in w: return 'Sunshine'
    return 'Sunrise'

class SongService:
    def ensure_seeded(self) -> None:
        sqlite_db.seed_default_songs(DEFAULT_SONGS)
        
    def list_songs(self) -> list[dict]:
        self.ensure_seeded()
        return [serialize_song(s) for s in sqlite_db.get_all_songs()]
        
    def songs_by_weather(self, weather: str) -> list[dict]:
        self.ensure_seeded()
        cat = map_weather_category(weather)
        return [s for s in self.list_songs() if s.get('weatherCategory') == cat or s.get('weather_type') == weather]
        
    def recommended(self, weather: str) -> dict | None:
        songs = self.songs_by_weather(weather)
        return songs[0] if songs else (self.list_songs()[0] if self.list_songs() else None)

song_service = SongService()
