-- V8: Create requests table
CREATE TYPE request_status AS ENUM (
    'NEW', 'ASSIGNED', 'IN_PROGRESS',
    'WAITING_FOR_EMPLOYEE', 'RESOLVED',
    'CLOSED', 'REOPENED', 'CANCELLED'
);

CREATE TYPE priority_level AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

CREATE TABLE requests (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id      UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    request_number  VARCHAR(50) NOT NULL UNIQUE,
    title           VARCHAR(500) NOT NULL,
    description     TEXT,
    department_id   UUID NOT NULL REFERENCES departments(id),
    category_id     UUID REFERENCES request_categories(id) ON DELETE SET NULL,
    priority        priority_level NOT NULL DEFAULT 'MEDIUM',
    status          request_status NOT NULL DEFAULT 'NEW',
    created_by      UUID NOT NULL REFERENCES profiles(id),
    assigned_to     UUID REFERENCES profiles(id) ON DELETE SET NULL,
    due_date        TIMESTAMP,
    resolved_at     TIMESTAMP,
    closed_at       TIMESTAMP,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_requests_company    ON requests(company_id);
CREATE INDEX idx_requests_status     ON requests(status);
CREATE INDEX idx_requests_priority   ON requests(priority);
CREATE INDEX idx_requests_created_by ON requests(created_by);
CREATE INDEX idx_requests_assigned   ON requests(assigned_to);
CREATE INDEX idx_requests_department ON requests(department_id);
CREATE INDEX idx_requests_created_at ON requests(created_at DESC);
CREATE INDEX idx_requests_number     ON requests(request_number);
