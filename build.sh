#!/usr/bin/env bash
# Exit on error
set -o errexit

echo "📦 1. Installing Frontend Dependencies..."
npm install

echo "🏗️ 2. Building React Application..."
npm run build

echo "🐍 3. Installing Backend Dependencies..."
pip install -r backend/requirements.txt

echo "🧠 4. Downloading ML Model weights..."
# This script uses gdown to fetch the 242MB ResNet50 model from Google Drive
# We patched it to bypass SSL verify to ensure it works across all environments
python backend/download_model.py

echo "✅ Build Complete!"
