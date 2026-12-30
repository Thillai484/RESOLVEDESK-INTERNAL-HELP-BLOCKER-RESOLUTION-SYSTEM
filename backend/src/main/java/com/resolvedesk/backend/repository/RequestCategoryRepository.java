package com.resolvedesk.backend.repository;

import com.resolvedesk.backend.model.entity.Company;
import com.resolvedesk.backend.model.entity.RequestCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface RequestCategoryRepository extends JpaRepository<RequestCategory, UUID> {
    List<RequestCategory> findByCompanyAndIsActive(Company company, boolean isActive);
    List<RequestCategory> findByCompany(Company company);
}
