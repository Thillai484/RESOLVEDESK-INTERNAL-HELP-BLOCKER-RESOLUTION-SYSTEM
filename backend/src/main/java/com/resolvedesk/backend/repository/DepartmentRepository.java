package com.resolvedesk.backend.repository;

import com.resolvedesk.backend.model.entity.Company;
import com.resolvedesk.backend.model.entity.Department;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface DepartmentRepository extends JpaRepository<Department, UUID> {
    List<Department> findByCompanyAndIsActive(Company company, boolean isActive);
    List<Department> findByCompany(Company company);
    Optional<Department> findByCompanyAndName(Company company, String name);
    long countByCompanyAndIsActive(Company company, boolean isActive);
}
