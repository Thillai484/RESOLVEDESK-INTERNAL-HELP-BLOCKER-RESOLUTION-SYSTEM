-- V14: Create sla_policies table
CREATE TABLE sla_policies (
    id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id            UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    name                  VARCHAR(255) NOT NULL,
    priority              priority_level NOT NULL,
    response_time_hours   INTEGER NOT NULL,
    resolution_time_hours INTEGER NOT NULL,
    working_hours_only    BOOLEAN NOT NULL DEFAULT TRUE,
    is_active             BOOLEAN NOT NULL DEFAULT TRUE,
    created_at            TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE(company_id, priority)
);

CREATE INDEX idx_sla_company   ON sla_policies(company_id);
CREATE INDEX idx_sla_priority  ON sla_policies(priority);
