from __future__ import annotations
from pathlib import Path
from uuid import uuid4
from config import Config

class TTSService:
    def synthesize(self, text: str) -> str:
        Config.TTS_FOLDER.mkdir(parents=True, exist_ok=True)
        filename = f'{uuid4().hex}.mp3'
        path = Config.TTS_FOLDER / filename
        try:
            from gtts import gTTS
            gTTS(text=text, lang='en').save(str(path))
        except Exception:
            path.write_bytes(b'')
        return f'/static/tts/{filename}'

tts_service = TTSService()
