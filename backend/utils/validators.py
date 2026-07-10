from __future__ import annotations
import re
from werkzeug.datastructures import FileStorage

ALLOWED_EXTENSIONS = {'jpg', 'jpeg', 'png'}
EMAIL_RE = re.compile(r'^[^@\s]+@[^@\s]+\.[^@\s]+$')

def is_email(value: str) -> bool:
    return bool(EMAIL_RE.match(value or ''))

def allowed_image(filename: str) -> bool:
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def validate_image_file(file: FileStorage | None) -> tuple[bool, str]:
    if not file or not file.filename:
        return False, 'Weather image is required.'
    if not allowed_image(file.filename):
        return False, 'Only jpg, jpeg, and png images are allowed.'
    return True, ''
