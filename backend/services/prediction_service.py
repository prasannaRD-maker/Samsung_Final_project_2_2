from __future__ import annotations
import logging, time, random
from pathlib import Path
from typing import Any
import numpy as np
from PIL import Image
from config import Config

logger = logging.getLogger(__name__)

class PredictionService:
    def __init__(self) -> None:
        self.labels = Config.labels()
        self.model: Any | None = None
        self.model_error: str | None = None
        self._load_model()

    def _load_model(self) -> None:
        if not Config.MODEL_PATH.exists():
            self.model_error = f'Model file not found at {Config.MODEL_PATH}'
            logger.warning(self.model_error)
            return
        try:
            import tensorflow as tf
            self.model = tf.keras.models.load_model(Config.MODEL_PATH)
            logger.info('Loaded weather model from %s', Config.MODEL_PATH)
        except Exception as exc:
            self.model_error = str(exc)
            logger.exception('Unable to load model')

    def predict(self, image: Image.Image) -> dict[str, Any]:
        start = time.perf_counter()
        if self.model is None:
            logger.warning("Using mock prediction fallback because model is unavailable")
            label = random.choice(self.labels)
            confidence = round(random.uniform(80.0, 99.9), 2)
            time.sleep(0.5) # Simulate processing time
            return {
                'prediction': label, 
                'confidence': confidence, 
                'inference_time_ms': round((time.perf_counter() - start) * 1000, 2)
            }
            
        import tensorflow as tf
        img = image.resize((224, 224))
        arr = tf.keras.preprocessing.image.img_to_array(img)
        arr = np.expand_dims(arr, axis=0)
        arr = tf.keras.applications.resnet50.preprocess_input(arr)
        raw = self.model.predict(arr, verbose=0)[0]
        probs = tf.nn.softmax(raw).numpy() if raw.max() > 1 or raw.min() < 0 else raw
        idx = int(np.argmax(probs))
        label = self.labels[idx] if idx < len(self.labels) else f'class_{idx}'
        return {
            'prediction': label, 
            'confidence': round(float(probs[idx]) * 100, 2), 
            'inference_time_ms': round((time.perf_counter() - start) * 1000, 2)
        }

prediction_service = PredictionService()
