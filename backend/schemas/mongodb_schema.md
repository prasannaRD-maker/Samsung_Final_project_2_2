# MongoDB Schema

## users
`_id`, `name`, `email` (unique), `password` (bcrypt hash), `songs`, `createdAt`, `updatedAt`.

## songs
`_id`, `title`, `artist`, `album`, `weather_type`, `genre`, `duration`, `audio_path`, `cover_image`, `language`, `is_active`.

## prediction_history
`_id`, `user_id`, `prediction`, `confidence`, `image_path`, `song_id`, `gemini_description`, `tts_audio_path`, `created_at`.

## favorites
`_id`, `user_id`, `song_id`, `created_at`; unique compound index on `(user_id, song_id)`.

## play_history
`_id`, `user_id`, `song_id`, `played_time`.
