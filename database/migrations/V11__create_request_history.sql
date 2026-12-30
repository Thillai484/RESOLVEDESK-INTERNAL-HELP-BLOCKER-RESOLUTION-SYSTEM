-- V11: Create request_history (activity timeline)
CREATE TABLE request_history (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_id  UUID NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
    changed_by  UUID NOT NULL REFERENCES profiles(id),
    field_name  VARCHAR(100) NOT NULL,
    old_value   TEXT,
    new_value   TEXT,
    description TEXT,
    created_at  TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_history_request    ON request_history(request_id);
CREATE INDEX idx_history_created_at ON request_history(created_at DESC);
