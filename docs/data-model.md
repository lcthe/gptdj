# Data Model Draft

## User

- id
- name
- avatar_url
- locale
- created_at

## SourcePlaylist

- id
- user_id
- source_type
- source_playlist_id
- title
- cover_url
- snapshot_time

## Track

- id
- source_track_id
- title
- artist
- album
- duration_ms
- tags_json
- playable_status

## PlaybackPlan

- id
- user_id
- title
- scenario
- prompt
- plan_json
- created_at

## RadioSession

- id
- user_id
- current_track_id
- queue_json
- status
- started_at

