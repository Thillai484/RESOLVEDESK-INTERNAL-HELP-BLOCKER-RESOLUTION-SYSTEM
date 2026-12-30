-- V18: Create blocker_impacts table
CREATE TYPE blocker_status AS ENUM ('ACTIVE', 'MITIGATED', 'RESOLVED', 'ESCALATED');

CREATE TABLE blocker_impacts (
    id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id              UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    title                   VARCHAR(500) NOT NULL,
    description             TEXT,
    related_request_id      UUID REFERENCES requests(id) ON DELETE SET NULL,
    affected_department_id  UUID REFERENCES departments(id) ON DELETE SET NULL,
    affected_employees_count INTEGER NOT NULL DEFAULT 0,
    affected_project        VARCHAR(255),
    affected_process        VARCHAR(255),
    start_date              DATE,
    duration_days           INTEGER,
    responsible_owner_id    UUID REFERENCES profiles(id) ON DELETE SET NULL,
    priority                priority_level NOT NULL DEFAULT 'MEDIUM',
    status                  blocker_status NOT NULL DEFAULT 'ACTIVE',
    impact_description      TEXT,
    reported_by             UUID NOT NULL REFERENCES profiles(id),
    resolved_at             TIMESTAMP,
    created_at              TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_blockers_company    ON blocker_impacts(company_id);
CREATE INDEX idx_blockers_status     ON blocker_impacts(status);
CREATE INDEX idx_blockers_priority   ON blocker_impacts(priority);
CREATE INDEX idx_blockers_department ON blocker_impacts(affected_department_id);
