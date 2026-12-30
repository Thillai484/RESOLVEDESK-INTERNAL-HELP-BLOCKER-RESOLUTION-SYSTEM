-- V4: Add FK from departments.manager_id -> profiles.id
ALTER TABLE departments
    ADD CONSTRAINT fk_departments_manager
    FOREIGN KEY (manager_id) REFERENCES profiles(id) ON DELETE SET NULL;
