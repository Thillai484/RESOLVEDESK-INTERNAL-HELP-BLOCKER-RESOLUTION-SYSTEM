package com.resolvedesk.backend.repository;

import com.resolvedesk.backend.model.entity.Company;
import com.resolvedesk.backend.model.entity.SlaPolicy;
import com.resolvedesk.backend.model.enums.Priority;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface SlaPolicyRepository extends JpaRepository<SlaPolicy, UUID> {
    List<SlaPolicy> findByCompanyAndIsActive(Company company, boolean isActive);
    Optional<SlaPolicy> findByCompanyAndPriorityAndIsActive(Company company, Priority priority, boolean isActive);
}
