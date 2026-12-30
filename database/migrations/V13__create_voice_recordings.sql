-- V13: Create voice_recordings table
CREATE TABLE voice_recordings (
    id                   UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_id           UUID REFERENCES requests(id) ON DELETE CASCADE,
    uploaded_by          UUID NOT NULL REFERENCES profiles(id),
    storage_path         TEXT NOT NULL,
    download_url         TEXT NOT NULL,
    duration_seconds     INTEGER,
    transcription        TEXT,
    transcription_status VARCHAR(50) DEFAULT 'PENDING',
    created_at           TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_voice_request ON voice_recordings(request_id);
