-- V15: Create escalations table
CREATE TABLE escalations (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_id   UUID NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
    escalated_to UUID NOT NULL REFERENCES profiles(id),
    escalated_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    reason       TEXT,
    is_resolved  BOOLEAN NOT NULL DEFAULT FALSE,
    resolved_at  TIMESTAMP,
    created_at   TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_escalations_request ON escalations(request_id);
CREATE INDEX idx_escalations_to      ON escalations(escalated_to);
