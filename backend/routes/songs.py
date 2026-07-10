from flask import Blueprint, jsonify
from services.song_service import song_service
bp = Blueprint('songs', __name__, url_prefix='/api/songs')
@bp.get('')
def all_songs(): return jsonify(success=True, songs=song_service.list_songs())
@bp.get('/weather/<weather>')
def by_weather(weather): return jsonify(success=True, songs=song_service.songs_by_weather(weather))
