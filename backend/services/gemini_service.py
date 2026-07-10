from __future__ import annotations

import json
import logging

from google import genai

from config import Config

logger = logging.getLogger(__name__)


class GeminiService:
    def __init__(self) -> None:

        self.client = None
        print("Gemini Key Loaded:", bool(Config.GEMINI_API_KEY))
        print("Gemini Model:", Config.GEMINI_MODEL)
        if Config.GEMINI_API_KEY:
            try:
                self.client = genai.Client(api_key=Config.GEMINI_API_KEY)
            except Exception:
                logger.exception("Gemini initialization failed")

    def weather_description(
        self,
        prediction: str,
        confidence: float,
        song: dict | None = None
    ) -> str:

        prompt = f"""
The uploaded image has been classified as:

Weather: {prediction}
Confidence: {confidence:.2f}%

Write a natural weather description in about 80 words.

Do not invent weather conditions that are not supported by the prediction.

Mention that the recommended song is:
{song.get("title") if song else "selected to match the weather mood"}.
"""

        if self.client:
            try:
                response = self.client.models.generate_content(
                    model=Config.GEMINI_MODEL,
                    contents=prompt,
                )

                return response.text.strip()

            except Exception:
                logger.exception("Gemini weather description failed")

        return (
            f"The uploaded image appears to show {prediction.lower()} weather "
            f"with a prediction confidence of {confidence:.2f}%. "
            "The recommended music is selected to match the detected weather."
        )

    def get_song_recommendations(
        self,
        weather: str,
        count: int = 5
    ) -> list[dict]:

        prompt = f"""
The detected weather is:

{weather}

Recommend exactly {count} songs suitable for this weather.

Return ONLY valid JSON.

Format:

[
  {{
    "title": "...",
    "artist": "...",
    "reason": "..."
  }}
]

Do not include markdown.
Do not include explanations.
Do not include ```json.
"""

        if self.client:
            try:
                response = self.client.models.generate_content(
                    model=Config.GEMINI_MODEL,
                    contents=prompt,
                )

                text = response.text.strip()

                if text.startswith("```"):
                    text = text.replace("```json", "")
                    text = text.replace("```", "")
                    text = text.strip()

                return json.loads(text)

            except Exception:
                logger.exception("Gemini song recommendation failed")

        return [
            {
                "title": "Fix You",
                "artist": "Coldplay",
                "reason": "Relaxing atmosphere"
            },
            {
                "title": "Someone Like You",
                "artist": "Adele",
                "reason": "Calm mood"
            }
        ]

    def chat(
        self,
        message: str,
        weather_context: dict,
        history: list | None = None,
    ) -> str:

        prompt = f"""
You are SkyCast Assistant.

Weather Context:
{weather_context}

Conversation History:
{history or []}

User:
{message}
"""

        if self.client:
            try:
                response = self.client.models.generate_content(
                    model=Config.GEMINI_MODEL,
                    contents=prompt,
                )

                return response.text.strip()

            except Exception:
                logger.exception("Gemini chat failed")

        return (
            "I'm currently unable to reach Gemini, "
            "but your weather prediction is available."
        )


gemini_service = GeminiService()