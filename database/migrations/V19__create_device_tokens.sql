-- V19: Create device_tokens table (Firebase FCM)
CREATE TABLE device_tokens (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_id  UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    fcm_token   TEXT NOT NULL UNIQUE,
    device_type VARCHAR(50),
    is_active   BOOLEAN NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_device_tokens_profile ON device_tokens(profile_id);
CREATE INDEX idx_device_tokens_active  ON device_tokens(is_active);
