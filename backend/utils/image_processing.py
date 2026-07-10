from __future__ import annotations
import base64, io
from pathlib import Path
from PIL import Image
from werkzeug.datastructures import FileStorage
from werkzeug.utils import secure_filename
from uuid import uuid4


def open_image_from_upload(file: FileStorage) -> Image.Image:
    return Image.open(file.stream).convert('RGB')

def open_image_from_base64(data: str) -> Image.Image:
    if ',' in data:
        data = data.split(',', 1)[1]
    return Image.open(io.BytesIO(base64.b64decode(data))).convert('RGB')

def save_upload(file: FileStorage, folder: Path) -> str:
    folder.mkdir(parents=True, exist_ok=True)
    ext = secure_filename(file.filename or 'image.jpg').rsplit('.', 1)[-1].lower()
    name = f'{uuid4().hex}.{ext}'
    path = folder / name
    file.stream.seek(0)
    file.save(path)
    return f'/uploads/{name}'
