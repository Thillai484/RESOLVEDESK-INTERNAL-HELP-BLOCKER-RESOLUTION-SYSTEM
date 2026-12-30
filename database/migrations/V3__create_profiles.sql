-- V3: Create profiles table
CREATE TYPE user_role AS ENUM ('EMPLOYEE', 'SUPPORT_AGENT', 'MANAGER', 'ADMIN');

CREATE TABLE profiles (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id      UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    firebase_uid    VARCHAR(255) UNIQUE,
    email           VARCHAR(255) NOT NULL UNIQUE,
    full_name       VARCHAR(255) NOT NULL,
    avatar_url      TEXT,
    phone_number    VARCHAR(50),
    employee_id     VARCHAR(100),
    role            user_role NOT NULL DEFAULT 'EMPLOYEE',
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at   TIMESTAMP,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_profiles_company    ON profiles(company_id);
CREATE INDEX idx_profiles_email      ON profiles(email);
CREATE INDEX idx_profiles_firebase   ON profiles(firebase_uid);
CREATE INDEX idx_profiles_role       ON profiles(role);
