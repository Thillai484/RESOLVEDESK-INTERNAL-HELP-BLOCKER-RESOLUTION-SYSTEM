-- V12: Create attachments table
CREATE TABLE attachments (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_id   UUID REFERENCES requests(id) ON DELETE CASCADE,
    uploaded_by  UUID NOT NULL REFERENCES profiles(id),
    file_name    VARCHAR(500) NOT NULL,
    file_size    BIGINT,
    file_type    VARCHAR(100),
    storage_path TEXT NOT NULL,
    download_url TEXT NOT NULL,
    created_at   TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_attachments_request ON attachments(request_id);
