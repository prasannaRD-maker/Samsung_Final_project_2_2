from __future__ import annotations
from datetime import datetime, timezone
from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token
import bcrypt
from database import sqlite_db
from utils.validators import is_email

bp = Blueprint('auth', __name__, url_prefix='/api/auth')

def user_public(user: dict) -> dict:
    return {
        'id': str(user['id']),
        'name': user['name'],
        'email': user['email'],
        'songs': user.get('songs', []),
        'createdAt': user.get('created_at')
    }

@bp.post('/register')
@bp.post('/signup')
def register():
    data = request.get_json(silent=True) or {}
    name = data.get('name')
    email = data.get('email', '').lower().strip()
    password = data.get('password')
    
    if not name or not is_email(email) or not password:
        return jsonify(error='Valid name, email, and password are required.'), 400
        
    if sqlite_db.get_user_by_email(email):
        return jsonify(error='An account with this email address already exists.'), 400
        
    password_hash = bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()
    user = sqlite_db.create_user(name, email, password_hash)
    token = create_access_token(identity=str(user['id']))
    return jsonify(success=True, user=user_public(user), access_token=token, token=token), 201

@bp.post('/login')
def login():
    data = request.get_json(silent=True) or {}
    email = data.get('email', '').lower().strip()
    password = data.get('password') or ''
    
    user = sqlite_db.get_user_by_email(email)
    if not user or not bcrypt.checkpw(password.encode(), user['password'].encode()):
        return jsonify(error='Invalid email address or password.'), 400
        
    token = create_access_token(identity=str(user['id']))
    return jsonify(success=True, user=user_public(user), access_token=token, token=token)

@bp.post('/logout')
def logout():
    return jsonify(success=True, message='Logged out successfully.')

@bp.post('/sync')
def sync():
    data = request.get_json(silent=True) or {}
    user_id = data.get('userId') or data.get('user_id')
    if not user_id:
        return jsonify(error='User ID is required to sync database.'), 400
        
    songs = data.get('songs')
    history = data.get('history')
    
    success = sqlite_db.sync_user_data(user_id, songs=songs, history=history)
    if not success:
        return jsonify(error='User not found in database.'), 404
        
    return jsonify(success=True, message='Data synced successfully to your user profile.')

@bp.get('/users')
def users():
    all_users = sqlite_db.get_all_users()
    return jsonify(success=True, users=[user_public(u) for u in all_users])
