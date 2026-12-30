-- V17: Create audit_logs table
CREATE TABLE audit_logs (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id   UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    performed_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    action       VARCHAR(255) NOT NULL,
    entity_type  VARCHAR(100),
    entity_id    UUID,
    details      TEXT,
    ip_address   VARCHAR(50),
    created_at   TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_company    ON audit_logs(company_id);
CREATE INDEX idx_audit_created_at ON audit_logs(created_at DESC);
CREATE INDEX idx_audit_entity     ON audit_logs(entity_type, entity_id);
