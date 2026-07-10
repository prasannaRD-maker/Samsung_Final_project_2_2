from __future__ import annotations
import argparse
from pathlib import Path
import gdown
import ssl
import urllib3
import requests

urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)
ssl._create_default_https_context = ssl._create_unverified_context

# Monkey-patch requests Session to always skip verification
old_request = requests.Session.request
def new_request(self, method, url, **kwargs):
    kwargs['verify'] = False
    return old_request(self, method, url, **kwargs)
requests.Session.request = new_request

DEFAULT_ID = '17QwraIxrIzinr2_Ep36O7fez6VRaDQGK'

def main() -> None:
    parser = argparse.ArgumentParser(description='Download the provided ResNet50 weather model from Google Drive.')
    parser.add_argument('--file-id', default=DEFAULT_ID)
    parser.add_argument('--output', default='models/weather_model.keras')
    args = parser.parse_args()
    out = Path(args.output); out.parent.mkdir(parents=True, exist_ok=True)
    gdown.download(id=args.file_id, output=str(out), quiet=False)
    print(f'Model saved to {out.resolve()}')

if __name__ == '__main__':
    main()
