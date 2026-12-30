-- V5: Create user_departments (many-to-many profiles <-> departments)
CREATE TABLE user_departments (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    department_id UUID NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
    is_primary    BOOLEAN NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE(profile_id, department_id)
);

CREATE INDEX idx_user_departments_profile    ON user_departments(profile_id);
CREATE INDEX idx_user_departments_department ON user_departments(department_id);
