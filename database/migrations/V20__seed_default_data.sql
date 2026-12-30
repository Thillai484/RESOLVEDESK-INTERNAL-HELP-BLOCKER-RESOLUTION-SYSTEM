-- V20: Seed default company and SLA policies
-- Replace 'your-company-name' with your actual company name before running

INSERT INTO companies (id, name, domain, is_active)
VALUES (
    uuid_generate_v4(),
    'ResolveDesk Corp',
    'resolvedesk.com',
    TRUE
);

-- Default SLA policies for the first company
INSERT INTO sla_policies (company_id, name, priority, response_time_hours, resolution_time_hours, working_hours_only)
SELECT
    id,
    'Low Priority SLA',   'LOW',      8,  72, TRUE
FROM companies WHERE name = 'ResolveDesk Corp';

INSERT INTO sla_policies (company_id, name, priority, response_time_hours, resolution_time_hours, working_hours_only)
SELECT
    id,
    'Medium Priority SLA', 'MEDIUM',  4,  48, TRUE
FROM companies WHERE name = 'ResolveDesk Corp';

INSERT INTO sla_policies (company_id, name, priority, response_time_hours, resolution_time_hours, working_hours_only)
SELECT
    id,
    'High Priority SLA',   'HIGH',    2,  24, FALSE
FROM companies WHERE name = 'ResolveDesk Corp';

INSERT INTO sla_policies (company_id, name, priority, response_time_hours, resolution_time_hours, working_hours_only)
SELECT
    id,
    'Critical Priority SLA','CRITICAL',1, 4, FALSE
FROM companies WHERE name = 'ResolveDesk Corp';

-- Default departments
INSERT INTO departments (company_id, name, description)
SELECT id, 'IT Support',       'Information Technology Support'   FROM companies WHERE name = 'ResolveDesk Corp';
INSERT INTO departments (company_id, name, description)
SELECT id, 'HR',               'Human Resources'                  FROM companies WHERE name = 'ResolveDesk Corp';
INSERT INTO departments (company_id, name, description)
SELECT id, 'Finance',          'Finance and Accounts'             FROM companies WHERE name = 'ResolveDesk Corp';
INSERT INTO departments (company_id, name, description)
SELECT id, 'Operations',       'Operations and Facilities'        FROM companies WHERE name = 'ResolveDesk Corp';
INSERT INTO departments (company_id, name, description)
SELECT id, 'Administration',   'General Administration'           FROM companies WHERE name = 'ResolveDesk Corp';

-- Default request categories
INSERT INTO request_categories (company_id, name, description)
SELECT id, 'Hardware Issue',       'Physical hardware problems'          FROM companies WHERE name = 'ResolveDesk Corp';
INSERT INTO request_categories (company_id, name, description)
SELECT id, 'Software Issue',       'Application or software problems'    FROM companies WHERE name = 'ResolveDesk Corp';
INSERT INTO request_categories (company_id, name, description)
SELECT id, 'Network / Access',     'Network connectivity or access'      FROM companies WHERE name = 'ResolveDesk Corp';
INSERT INTO request_categories (company_id, name, description)
SELECT id, 'HR Request',           'HR related requests'                 FROM companies WHERE name = 'ResolveDesk Corp';
INSERT INTO request_categories (company_id, name, description)
SELECT id, 'Facilities',           'Office and facilities requests'      FROM companies WHERE name = 'ResolveDesk Corp';
INSERT INTO request_categories (company_id, name, description)
SELECT id, 'General Inquiry',      'General questions and inquiries'     FROM companies WHERE name = 'ResolveDesk Corp';
