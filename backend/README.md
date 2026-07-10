# SkyCast Flask Backend

Production-ready Flask backend for the React/TypeScript SkyCast Predictor frontend.

## Frontend contract implemented

The frontend calls:

- `GET /api/status`
- `POST /api/classify` with JSON `{ "image": "data:image/jpeg;base64,..." }`
- `POST /api/chat` with `{ message, weatherContext, history }`
- `POST /api/auth/signup` and `POST /api/auth/login`
- `POST /api/auth/sync`
- `GET /api/auth/users`

The backend also exposes requested production endpoints:

- `POST /api/auth/register`
- `POST /api/auth/logout`
- `POST /api/predict` (`multipart/form-data`, field `image` or `file`)
- `GET /api/songs`
- `GET /api/songs/weather/<weather>`
- `POST /api/favorites`
- `DELETE /api/favorites`
- `GET /api/history`

## Setup

```bash
cd backend
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python download_model.py
flask --app app run --host 0.0.0.0 --port 5000
```

Place `weather_model.keras` or `weather_model.h5` under `backend/models/` and set `MODEL_PATH` if the filename differs.

## Model labels

Edit `backend/models/weather_labels.json`. The list order must match the model output order.

## Request/response examples

### Frontend classification

```http
POST /api/classify
Content-Type: application/json

{ "image": "data:image/png;base64,..." }
```

```json
{
  "success": true,
  "source": "flask-resnet50-backend",
  "data": {
    "className": "Rainy",
    "subClass": "ResNet50",
    "confidence": 98.12,
    "conditions": "Rainy weather pattern",
    "precipitation": "Based on image classification",
    "visibility": "Image-derived estimate unavailable",
    "windSpeed": "Image-derived estimate unavailable",
    "commentary": "Generated description",
    "song": {},
    "tts": "/static/tts/file.mp3",
    "inference_time_ms": 123.4
  }
}
```

### Production prediction

```http
POST /api/predict
Authorization: Bearer <jwt>
Content-Type: multipart/form-data
```

Returns `prediction`, `confidence`, `inference_time_ms`, `description`, `song`, `tts`, and `image_path`.

## Security

- bcrypt password hashing
- JWT authentication for protected history/favorite routes
- 5 MB upload limit
- jpg/jpeg/png validation
- CORS and rate limiting
- model loaded once at startup by `PredictionService`

## Deployment

Use Gunicorn behind a reverse proxy:

```bash
gunicorn -w 2 -b 0.0.0.0:5000 app:app
```

Configure MongoDB and Gemini credentials via environment variables.
