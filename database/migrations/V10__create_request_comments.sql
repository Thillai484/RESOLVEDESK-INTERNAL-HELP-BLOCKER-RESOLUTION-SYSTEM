-- V10: Create request_comments table
CREATE TABLE request_comments (
    id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_id        UUID NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
    author_id         UUID NOT NULL REFERENCES profiles(id),
    content           TEXT NOT NULL,
    is_internal       BOOLEAN NOT NULL DEFAULT FALSE,
    parent_comment_id UUID REFERENCES request_comments(id) ON DELETE SET NULL,
    created_at        TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_comments_request ON request_comments(request_id);
CREATE INDEX idx_comments_author  ON request_comments(author_id);
