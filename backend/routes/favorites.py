from datetime import datetime, timezone
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from database import sqlite_db

bp = Blueprint('favorites', __name__, url_prefix='/api/favorites')

@bp.post('')
@jwt_required()
def add():
    data = request.get_json(silent=True) or {}
    sid = data.get('song_id') or data.get('songId')
    
    if not sid:
        return jsonify(error='song_id is required'), 400
        
    user_id = get_jwt_identity()
    user = sqlite_db.get_user_by_id(user_id)
    
    if not user:
        return jsonify(error='User not found'), 404
        
    songs = user.get('songs', [])
    if sid not in songs:
        songs.append(sid)
        sqlite_db.sync_user_data(user_id, songs=songs)
        
    return jsonify(success=True)

@bp.delete('')
@jwt_required()
def delete():
    data = request.get_json(silent=True) or {}
    sid = data.get('song_id') or data.get('songId') or request.args.get('song_id')
    
    if not sid:
        return jsonify(error='song_id is required'), 400
        
    user_id = get_jwt_identity()
    user = sqlite_db.get_user_by_id(user_id)
    
    if not user:
        return jsonify(error='User not found'), 404
        
    songs = user.get('songs', [])
    if sid in songs:
        songs.remove(sid)
        sqlite_db.sync_user_data(user_id, songs=songs)
        
    return jsonify(success=True)
