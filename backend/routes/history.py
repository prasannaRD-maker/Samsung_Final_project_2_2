from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from database import sqlite_db

bp = Blueprint('history', __name__, url_prefix='/api/history')

@bp.get('')
@jwt_required(optional=True)
def history():
    user_id = get_jwt_identity()
    if not user_id:
        user_id = request.args.get('userId') or request.args.get('user_id')
        
    if not user_id:
        # If no user_id is provided, just return empty history
        return jsonify(success=True, history=[])
        
    docs = sqlite_db.get_prediction_history(user_id)
    # Format docs for output compatibility
    formatted_docs = []
    for h in docs:
        h_copy = dict(h)
        h_copy['id'] = str(h_copy.get('id', ''))
        h_copy['user_id'] = str(h_copy.get('user_id', ''))
        h_copy['created_at'] = h_copy.get('created_at', '')
        formatted_docs.append(h_copy)
        
    return jsonify(success=True, history=formatted_docs)
