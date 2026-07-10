from __future__ import annotations

from flask import Blueprint, request, jsonify

from config import Config
from services.prediction_service import prediction_service
from services.gemini_service import gemini_service
from services.song_service import song_service
from utils.image_processing import open_image_from_upload, save_upload, open_image_from_base64
from utils.validators import validate_image_file


bp = Blueprint("predict", __name__)


def frontend_payload(pred: dict) -> dict:
    p = pred["prediction"]

    return {
        "className": p,
        "subClass": "ResNet50",
        "confidence": pred["confidence"],
        "conditions": f"{p} weather pattern",
        "precipitation": "Based on image classification",
        "visibility": "Image-derived estimate unavailable",
        "windSpeed": "Image-derived estimate unavailable",
        "commentary": pred.get("description", "")
    }


@bp.get("/api/status")
def status():
    return jsonify(
        success=True,
        pythonCnnActive=prediction_service.model is not None,
        pythonUrl="Flask integrated",
        kerasModelPresent=Config.MODEL_PATH.exists(),
        modelFilename=Config.MODEL_PATH.name,
        pythonHealth={
            "status": "online",
            "device": "TensorFlow runtime",
            "model": "ResNet50 Keras",
            "model_file_loaded": str(Config.MODEL_PATH),
            "model_file_exists": Config.MODEL_PATH.exists(),
            "supported_classes": prediction_service.labels
        }
    )


@bp.post("/api/predict")
@bp.post("/api/classify")
def predict():
    try:
        data = request.get_json(silent=True)
        if data and "image" in data:
            image = open_image_from_base64(data["image"])
            image_path = ""
        else:
            # Get uploaded image
            file = request.files.get("image") or request.files.get("file")

            if file is None:
                return jsonify(
                    success=False,
                    error="No image uploaded"
                ), 400

            # Validate image
            ok, err = validate_image_file(file)

            if not ok:
                return jsonify(
                    success=False,
                    error=err
                ), 400

            # Save uploaded image
            image_path = save_upload(
                file,
                Config.UPLOAD_FOLDER
            )

            # Reset file pointer
            file.stream.seek(0)

            # Open image
            image = open_image_from_upload(file)

        # Predict weather using ResNet50
        pred = prediction_service.predict(image)

        # Get song recommendations locally to save API quotas
        songs = song_service.songs_by_weather(pred["prediction"])

        # Generate weather description using Gemini
        description = gemini_service.weather_description(
            prediction=pred["prediction"],
            confidence=pred["confidence"],
            song=songs[0] if songs else None
        )
        
        # Merge description into pred for frontend_payload
        pred_with_desc = dict(pred)
        pred_with_desc["description"] = description

        # Return complete response
        return jsonify(
            success=True,
            source="flask-resnet50-backend",
            prediction=frontend_payload(pred_with_desc),
            confidence=pred["confidence"],
            inference_time_ms=pred["inference_time_ms"],
            image_path=image_path,
            description=description,
            songs=songs
        )

    except Exception as e:
        return jsonify(
            success=False,
            error=str(e)
        ), 500

@bp.post("/api/chat")
def chat():
    try:
        data = request.get_json(silent=True) or {}
        message = data.get("message")
        history = data.get("history", [])
        
        weather_context = data.get("weatherContext", {})
        
        if not message:
            return jsonify(success=False, error="Message is required"), 400
            
        reply = gemini_service.chat(message, weather_context, history)
        
        return jsonify(
            success=True,
            reply=reply
        )
    except Exception as e:
        # Provide fallback if Gemini fails
        return jsonify(
            success=True,
            reply="I'm sorry, I'm having trouble connecting to my AI brain right now due to rate limits or API errors. Please try again later!"
        )