from __future__ import annotations
import logging
from flask import Flask, send_from_directory, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from config import Config
from routes.auth import bp as auth_bp
from routes.predict import bp as predict_bp
from routes.songs import bp as songs_bp
from routes.history import bp as history_bp
from routes.favorites import bp as favorites_bp

def create_app() -> Flask:
    # Serve React's build folder as the static directory for the root path
    app = Flask(__name__, static_folder='../dist', static_url_path='/')
    app.config.from_object(Config)
    logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(name)s %(message)s')
    CORS(app, origins=Config.CORS_ORIGINS, supports_credentials=True)
    JWTManager(app)
    Limiter(get_remote_address, app=app, default_limits=Config.RATE_LIMIT_DEFAULT.split(','), storage_uri='memory://')
    for folder in (Config.UPLOAD_FOLDER, Config.SONG_FOLDER, Config.TTS_FOLDER): folder.mkdir(parents=True, exist_ok=True)
    app.register_blueprint(auth_bp); app.register_blueprint(predict_bp); app.register_blueprint(songs_bp); app.register_blueprint(history_bp); app.register_blueprint(favorites_bp)
    
    @app.get('/health')
    def health(): return jsonify(status='online')
    @app.get('/uploads/<path:name>')
    def uploads(name): return send_from_directory(Config.UPLOAD_FOLDER, name)
    @app.get('/static_assets/<path:name>')
    def static_files(name): return send_from_directory(Config.BASE_DIR / 'static', name)
    
    # Catch-all route to serve React's index.html for client-side routing
    @app.route('/', defaults={'path': ''})
    @app.route('/<path:path>')
    def serve(path):
        import os
        if path != "" and os.path.exists(app.static_folder + '/' + path):
            return send_from_directory(app.static_folder, path)
        else:
            return send_from_directory(app.static_folder, 'index.html')
            
    @app.errorhandler(413)
    def too_large(_): return jsonify(error='File too large. Maximum upload size is 5 MB.'), 413
    return app

app = create_app()
if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000)
