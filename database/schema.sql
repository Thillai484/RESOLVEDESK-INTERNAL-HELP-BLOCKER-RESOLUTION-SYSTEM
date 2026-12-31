-- =============================================================================
-- ResolveDesk — Complete Database Schema
-- Run this entire file once against your Supabase PostgreSQL database.
-- =============================================================================

-- ─── Extensions ───────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";


-- =============================================================================
-- ENUMS
-- =============================================================================

-- Enums are stored as VARCHAR columns (Hibernate EnumType.STRING).
-- Allowed values are enforced by the application layer.
-- user_role:         EMPLOYEE, SUPPORT_AGENT, MANAGER, ADMIN
-- invitation_status: PENDING, ACCEPTED, EXPIRED, REVOKED, FAILED
-- priority_level:    LOW, MEDIUM, HIGH, CRITICAL
-- request_status:    NEW, ASSIGNED, IN_PROGRESS, WAITING_FOR_EMPLOYEE,
--                    RESOLVED, CLOSED, REOPENED, CANCELLED
-- blocker_status:    ACTIVE, MITIGATED, RESOLVED, ESCALATED


-- =============================================================================
-- TABLE 1: companies
-- =============================================================================

CREATE TABLE companies (
    id            UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    name          VARCHAR(255) NOT NULL UNIQUE,
    domain        VARCHAR(255),
    contact_email VARCHAR(255),
    phone         VARCHAR(50),
    address       TEXT,
    timezone      VARCHAR(64)  DEFAULT 'Asia/Kolkata',
    date_format   VARCHAR(32)  DEFAULT 'DD/MM/YYYY',
    logo_url      TEXT,
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_companies_name ON companies(name);


-- =============================================================================
-- TABLE 2: departments  (manager_id FK added after profiles)
-- =============================================================================

CREATE TABLE departments (
    id          UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id  UUID         NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    name        VARCHAR(255) NOT NULL,
    description TEXT,
    manager_id  UUID,        -- FK constraint added below after profiles table
    is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMP    NOT NULL DEFAULT NOW(),
    UNIQUE(company_id, name)
);

CREATE INDEX idx_departments_company ON departments(company_id);


-- =============================================================================
-- TABLE 3: profiles
-- =============================================================================

CREATE TABLE profiles (
    id            UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id    UUID         NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    firebase_uid  VARCHAR(255) UNIQUE,
    email         VARCHAR(255) NOT NULL UNIQUE,
    full_name     VARCHAR(255) NOT NULL,
    avatar_url    TEXT,
    phone_number  VARCHAR(50),
    employee_id   VARCHAR(100),
    role          VARCHAR(50)    NOT NULL DEFAULT 'EMPLOYEE',
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    last_login_at TIMESTAMP,
    created_at    TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_profiles_company  ON profiles(company_id);
CREATE INDEX idx_profiles_email    ON profiles(email);
CREATE INDEX idx_profiles_firebase ON profiles(firebase_uid);
CREATE INDEX idx_profiles_role     ON profiles(role);
-- Business rule: exactly one ACTIVE System Administrator per company.
-- Prevents simultaneous admin registrations from creating duplicates.
CREATE UNIQUE INDEX profiles_one_active_admin_per_company
    ON profiles(company_id) WHERE role = 'ADMIN' AND is_active;


-- Add manager_id FK now that profiles exists
ALTER TABLE departments
    ADD CONSTRAINT fk_departments_manager
    FOREIGN KEY (manager_id) REFERENCES profiles(id) ON DELETE SET NULL;


-- =============================================================================
-- TABLE 4: user_departments  (profiles ↔ departments many-to-many)
-- =============================================================================

CREATE TABLE user_departments (
    id            UUID      PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_id    UUID      NOT NULL REFERENCES profiles(id)    ON DELETE CASCADE,
    department_id UUID      NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
    is_primary    BOOLEAN   NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE(profile_id, department_id)
);

CREATE INDEX idx_user_departments_profile    ON user_departments(profile_id);
CREATE INDEX idx_user_departments_department ON user_departments(department_id);


-- =============================================================================
-- TABLE 5: invitations
-- =============================================================================

CREATE TABLE invitations (
    id            UUID              PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id    UUID              NOT NULL REFERENCES companies(id)   ON DELETE CASCADE,
    email         VARCHAR(255)      NOT NULL,
    full_name     VARCHAR(255)      NOT NULL,
    phone_number  VARCHAR(50),
    role          VARCHAR(50)         NOT NULL DEFAULT 'EMPLOYEE',
    department_id UUID              REFERENCES departments(id) ON DELETE SET NULL,
    invited_by    UUID              NOT NULL REFERENCES profiles(id)    ON DELETE CASCADE,
    token         VARCHAR(512)      NOT NULL UNIQUE,
    status        VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    expires_at    TIMESTAMP         NOT NULL,
    accepted_at   TIMESTAMP,
    created_at    TIMESTAMP         NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_invitations_email   ON invitations(email);
CREATE INDEX idx_invitations_token   ON invitations(token);
CREATE INDEX idx_invitations_company ON invitations(company_id);
CREATE INDEX idx_invitations_status  ON invitations(status);


-- =============================================================================
-- TABLE 6: request_categories
-- =============================================================================

CREATE TABLE request_categories (
    id          UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id  UUID         NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    name        VARCHAR(255) NOT NULL,
    description TEXT,
    is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMP    NOT NULL DEFAULT NOW(),
    UNIQUE(company_id, name)
);

CREATE INDEX idx_request_categories_company ON request_categories(company_id);


-- =============================================================================
-- TABLE 7: requests
-- =============================================================================

CREATE TABLE requests (
    id             UUID           PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id     UUID           NOT NULL REFERENCES companies(id)          ON DELETE CASCADE,
    request_number VARCHAR(50)    NOT NULL UNIQUE,
    title          VARCHAR(500)   NOT NULL,
    description    TEXT,
    department_id  UUID           NOT NULL REFERENCES departments(id),
    category_id    UUID           REFERENCES request_categories(id)          ON DELETE SET NULL,
    priority       VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
    status         VARCHAR(30) NOT NULL DEFAULT 'NEW',
    created_by     UUID           NOT NULL REFERENCES profiles(id),
    assigned_to    UUID           REFERENCES profiles(id)                    ON DELETE SET NULL,
    due_date       TIMESTAMP,
    resolved_at    TIMESTAMP,
    closed_at      TIMESTAMP,
    resolution_amount NUMERIC(12,2),
    created_at     TIMESTAMP      NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMP      NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_requests_company    ON requests(company_id);
CREATE INDEX idx_requests_status     ON requests(status);
CREATE INDEX idx_requests_priority   ON requests(priority);
CREATE INDEX idx_requests_created_by ON requests(created_by);
CREATE INDEX idx_requests_assigned   ON requests(assigned_to);
CREATE INDEX idx_requests_department ON requests(department_id);
CREATE INDEX idx_requests_created_at ON requests(created_at DESC);
CREATE INDEX idx_requests_number     ON requests(request_number);


-- =============================================================================
-- TABLE 8: request_assignments
-- =============================================================================

CREATE TABLE request_assignments (
    id          UUID      PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_id  UUID      NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
    assigned_to UUID      NOT NULL REFERENCES profiles(id),
    assigned_by UUID      NOT NULL REFERENCES profiles(id),
    notes       TEXT,
    is_current  BOOLEAN   NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_assignments_request    ON request_assignments(request_id);
CREATE INDEX idx_assignments_assigned   ON request_assignments(assigned_to);
CREATE INDEX idx_assignments_is_current ON request_assignments(is_current);


-- =============================================================================
-- TABLE 9: request_comments
-- =============================================================================

CREATE TABLE request_comments (
    id                UUID      PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_id        UUID      NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
    author_id         UUID      NOT NULL REFERENCES profiles(id),
    content           TEXT      NOT NULL,
    is_internal       BOOLEAN   NOT NULL DEFAULT FALSE,
    parent_comment_id UUID      REFERENCES request_comments(id) ON DELETE SET NULL,
    created_at        TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_comments_request ON request_comments(request_id);
CREATE INDEX idx_comments_author  ON request_comments(author_id);


-- =============================================================================
-- TABLE 10: request_history  (activity timeline)
-- =============================================================================

CREATE TABLE request_history (
    id          UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_id  UUID         NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
    changed_by  UUID         NOT NULL REFERENCES profiles(id),
    field_name  VARCHAR(100) NOT NULL,
    old_value   TEXT,
    new_value   TEXT,
    description TEXT,
    created_at  TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_history_request    ON request_history(request_id);
CREATE INDEX idx_history_created_at ON request_history(created_at DESC);


-- =============================================================================
-- TABLE 11: attachments
-- =============================================================================

CREATE TABLE attachments (
    id           UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_id   UUID         REFERENCES requests(id) ON DELETE CASCADE,
    blocker_id   UUID         REFERENCES blocker_impacts(id) ON DELETE CASCADE,
    uploaded_by  UUID         NOT NULL REFERENCES profiles(id),
    file_name    VARCHAR(500) NOT NULL,
    file_size    BIGINT,
    file_type    VARCHAR(100),
    storage_path TEXT         NOT NULL,
    download_url TEXT         NOT NULL,
    purpose      VARCHAR(30)  NOT NULL DEFAULT 'EVIDENCE',
    created_at   TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_attachments_request ON attachments(request_id);
CREATE INDEX idx_attachments_blocker ON attachments(blocker_id);


-- =============================================================================
-- TABLE 12: voice_recordings
-- =============================================================================

CREATE TABLE voice_recordings (
    id                   UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_id           UUID         REFERENCES requests(id) ON DELETE CASCADE,
    blocker_id           UUID         REFERENCES blocker_impacts(id) ON DELETE CASCADE,
    uploaded_by          UUID         NOT NULL REFERENCES profiles(id),
    storage_path         TEXT         NOT NULL,
    download_url         TEXT         NOT NULL,
    duration_seconds     INTEGER,
    transcription        TEXT,
    transcription_status VARCHAR(50)  DEFAULT 'PENDING',
    created_at           TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_voice_request ON voice_recordings(request_id);
CREATE INDEX idx_voice_blocker ON voice_recordings(blocker_id);


-- =============================================================================
-- TABLE 13: sla_policies
-- =============================================================================

CREATE TABLE sla_policies (
    id                    UUID           PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id            UUID           NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    name                  VARCHAR(255)   NOT NULL,
    priority              VARCHAR(20) NOT NULL,
    response_time_hours   INTEGER        NOT NULL,
    resolution_time_hours INTEGER        NOT NULL,
    working_hours_only    BOOLEAN        NOT NULL DEFAULT TRUE,
    is_active             BOOLEAN        NOT NULL DEFAULT TRUE,
    created_at            TIMESTAMP      NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMP      NOT NULL DEFAULT NOW(),
    UNIQUE(company_id, priority)
);

CREATE INDEX idx_sla_company  ON sla_policies(company_id);
CREATE INDEX idx_sla_priority ON sla_policies(priority);


-- =============================================================================
-- TABLE 14: escalations
-- =============================================================================

CREATE TABLE escalations (
    id           UUID      PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_id   UUID      NOT NULL REFERENCES requests(id)  ON DELETE CASCADE,
    escalated_to UUID      NOT NULL REFERENCES profiles(id),
    escalated_by UUID      REFERENCES profiles(id)           ON DELETE SET NULL,
    reason       TEXT,
    is_resolved  BOOLEAN   NOT NULL DEFAULT FALSE,
    resolved_at  TIMESTAMP,
    created_at   TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_escalations_request ON escalations(request_id);
CREATE INDEX idx_escalations_to      ON escalations(escalated_to);


-- =============================================================================
-- TABLE 15: notifications
-- =============================================================================

CREATE TABLE notifications (
    id             UUID              PRIMARY KEY DEFAULT uuid_generate_v4(),
    recipient_id   UUID              NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    type           VARCHAR(40) NOT NULL,
    title          VARCHAR(500)      NOT NULL,
    message        TEXT,
    reference_id   UUID,
    reference_type VARCHAR(100),
    is_read        BOOLEAN           NOT NULL DEFAULT FALSE,
    read_at        TIMESTAMP,
    created_at     TIMESTAMP         NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_recipient ON notifications(recipient_id);
CREATE INDEX idx_notifications_is_read   ON notifications(is_read);
CREATE INDEX idx_notifications_created   ON notifications(created_at DESC);


-- =============================================================================
-- TABLE 16: audit_logs
-- =============================================================================

CREATE TABLE audit_logs (
    id           UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id   UUID         NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    performed_by UUID         REFERENCES profiles(id) ON DELETE SET NULL,
    action       VARCHAR(255) NOT NULL,
    entity_type  VARCHAR(100),
    entity_id    UUID,
    details      TEXT,
    ip_address   VARCHAR(50),
    created_at   TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_company    ON audit_logs(company_id);
CREATE INDEX idx_audit_created_at ON audit_logs(created_at DESC);
CREATE INDEX idx_audit_entity     ON audit_logs(entity_type, entity_id);


-- =============================================================================
-- TABLE 17: blocker_impacts
-- =============================================================================

CREATE TABLE blocker_impacts (
    id                       UUID           PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id               UUID           NOT NULL REFERENCES companies(id)   ON DELETE CASCADE,
    title                    VARCHAR(500)   NOT NULL,
    description              TEXT,
    related_request_id       UUID           REFERENCES requests(id)             ON DELETE SET NULL,
    affected_department_id   UUID           REFERENCES departments(id)          ON DELETE SET NULL,
    affected_employees_count INTEGER        NOT NULL DEFAULT 0,
    affected_project         VARCHAR(255),
    affected_process         VARCHAR(255),
    start_date               DATE,
    duration_days            INTEGER,
    responsible_owner_id     UUID           REFERENCES profiles(id)             ON DELETE SET NULL,
    priority                 VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
    status                   VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    impact_description       TEXT,
    reported_by              UUID           NOT NULL REFERENCES profiles(id),
    resolved_at              TIMESTAMP,
    resolution_amount        NUMERIC(12,2),
    created_at               TIMESTAMP      NOT NULL DEFAULT NOW(),
    updated_at               TIMESTAMP      NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_blockers_company    ON blocker_impacts(company_id);
CREATE INDEX idx_blockers_status     ON blocker_impacts(status);
CREATE INDEX idx_blockers_priority   ON blocker_impacts(priority);
CREATE INDEX idx_blockers_department ON blocker_impacts(affected_department_id);


-- =============================================================================
-- TABLE 18: device_tokens  (Firebase FCM)
-- =============================================================================

CREATE TABLE device_tokens (
    id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_id  UUID        NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    fcm_token   TEXT        NOT NULL UNIQUE,
    device_type VARCHAR(50),
    is_active   BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMP   NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMP   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_device_tokens_profile ON device_tokens(profile_id);
CREATE INDEX idx_device_tokens_active  ON device_tokens(is_active);


-- =============================================================================
-- TABLE 19: roles  (lookup / reference table)
-- =============================================================================

CREATE TABLE roles (
    id          SERIAL       PRIMARY KEY,
    name        VARCHAR(50)    NOT NULL UNIQUE,
    description VARCHAR(255)
);

INSERT INTO roles (name, description) VALUES
    ('EMPLOYEE',      'Regular employee — can create and track requests'),
    ('SUPPORT_AGENT', 'Support agent — resolves assigned requests'),
    ('MANAGER',       'Department manager — monitors team performance'),
    ('ADMIN',         'System administrator — full platform access');


-- =============================================================================
-- SEED DATA — Default company, departments, categories, SLA policies
-- Update the company name / domain before running in production.
-- =============================================================================

INSERT INTO companies (id, name, domain, is_active)
VALUES (
    uuid_generate_v4(),
    'ResolveDesk Corp',
    'resolvedesk.com',
    TRUE
);

-- Default departments
INSERT INTO departments (company_id, name, description)
SELECT id, 'IT Support',     'Information Technology Support'   FROM companies WHERE name = 'ResolveDesk Corp';
INSERT INTO departments (company_id, name, description)
SELECT id, 'HR',             'Human Resources'                  FROM companies WHERE name = 'ResolveDesk Corp';
INSERT INTO departments (company_id, name, description)
SELECT id, 'Finance',        'Finance and Accounts'             FROM companies WHERE name = 'ResolveDesk Corp';
INSERT INTO departments (company_id, name, description)
SELECT id, 'Operations',     'Operations and Facilities'        FROM companies WHERE name = 'ResolveDesk Corp';
INSERT INTO departments (company_id, name, description)
SELECT id, 'Administration', 'General Administration'           FROM companies WHERE name = 'ResolveDesk Corp';

-- Default request categories
INSERT INTO request_categories (company_id, name, description)
SELECT id, 'Hardware Issue',   'Physical hardware problems'          FROM companies WHERE name = 'ResolveDesk Corp';
INSERT INTO request_categories (company_id, name, description)
SELECT id, 'Software Issue',   'Application or software problems'    FROM companies WHERE name = 'ResolveDesk Corp';
INSERT INTO request_categories (company_id, name, description)
SELECT id, 'Network / Access', 'Network connectivity or access'      FROM companies WHERE name = 'ResolveDesk Corp';
INSERT INTO request_categories (company_id, name, description)
SELECT id, 'HR Request',       'HR related requests'                 FROM companies WHERE name = 'ResolveDesk Corp';
INSERT INTO request_categories (company_id, name, description)
SELECT id, 'Facilities',       'Office and facilities requests'      FROM companies WHERE name = 'ResolveDesk Corp';
INSERT INTO request_categories (company_id, name, description)
SELECT id, 'General Inquiry',  'General questions and inquiries'     FROM companies WHERE name = 'ResolveDesk Corp';

-- Default SLA policies
INSERT INTO sla_policies (company_id, name, priority, response_time_hours, resolution_time_hours, working_hours_only)
SELECT id, 'Low Priority SLA',      'LOW',      8, 72, TRUE  FROM companies WHERE name = 'ResolveDesk Corp';
INSERT INTO sla_policies (company_id, name, priority, response_time_hours, resolution_time_hours, working_hours_only)
SELECT id, 'Medium Priority SLA',   'MEDIUM',   4, 48, TRUE  FROM companies WHERE name = 'ResolveDesk Corp';
INSERT INTO sla_policies (company_id, name, priority, response_time_hours, resolution_time_hours, working_hours_only)
SELECT id, 'High Priority SLA',     'HIGH',     2, 24, FALSE FROM companies WHERE name = 'ResolveDesk Corp';
INSERT INTO sla_policies (company_id, name, priority, response_time_hours, resolution_time_hours, working_hours_only)
SELECT id, 'Critical Priority SLA', 'CRITICAL', 1,  4, FALSE FROM companies WHERE name = 'ResolveDesk Corp';
