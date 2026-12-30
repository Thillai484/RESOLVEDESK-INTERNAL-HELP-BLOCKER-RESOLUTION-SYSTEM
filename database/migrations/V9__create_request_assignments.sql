-- V9: Create request_assignments table
CREATE TABLE request_assignments (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_id  UUID NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
    assigned_to UUID NOT NULL REFERENCES profiles(id),
    assigned_by UUID NOT NULL REFERENCES profiles(id),
    notes       TEXT,
    is_current  BOOLEAN NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_assignments_request    ON request_assignments(request_id);
CREATE INDEX idx_assignments_assigned   ON request_assignments(assigned_to);
CREATE INDEX idx_assignments_is_current ON request_assignments(is_current);
