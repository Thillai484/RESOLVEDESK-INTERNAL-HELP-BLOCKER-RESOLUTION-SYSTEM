-- V6: Create invitations table
CREATE TYPE invitation_status AS ENUM ('PENDING', 'ACCEPTED', 'EXPIRED', 'REVOKED');

CREATE TABLE invitations (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id    UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    email         VARCHAR(255) NOT NULL,
    full_name     VARCHAR(255) NOT NULL,
    role          user_role NOT NULL DEFAULT 'EMPLOYEE',
    department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
    invited_by    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    token         VARCHAR(512) NOT NULL UNIQUE,
    status        invitation_status NOT NULL DEFAULT 'PENDING',
    expires_at    TIMESTAMP NOT NULL,
    accepted_at   TIMESTAMP,
    created_at    TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_invitations_email   ON invitations(email);
CREATE INDEX idx_invitations_token   ON invitations(token);
CREATE INDEX idx_invitations_company ON invitations(company_id);
CREATE INDEX idx_invitations_status  ON invitations(status);
