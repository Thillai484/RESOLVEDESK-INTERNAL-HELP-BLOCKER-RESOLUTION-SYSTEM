-- V16: Create notifications table
CREATE TYPE notification_type AS ENUM (
    'REQUEST_CREATED', 'REQUEST_ASSIGNED', 'STATUS_CHANGED',
    'COMMENT_ADDED', 'REQUEST_RESOLVED', 'REQUEST_REOPENED',
    'BLOCKER_ESCALATED', 'SLA_WARNING', 'SLA_BREACHED', 'INVITATION_SENT'
);

CREATE TABLE notifications (
    id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    recipient_id   UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    type           notification_type NOT NULL,
    title          VARCHAR(500) NOT NULL,
    message        TEXT,
    reference_id   UUID,
    reference_type VARCHAR(100),
    is_read        BOOLEAN NOT NULL DEFAULT FALSE,
    read_at        TIMESTAMP,
    created_at     TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_recipient ON notifications(recipient_id);
CREATE INDEX idx_notifications_is_read   ON notifications(is_read);
CREATE INDEX idx_notifications_created   ON notifications(created_at DESC);
