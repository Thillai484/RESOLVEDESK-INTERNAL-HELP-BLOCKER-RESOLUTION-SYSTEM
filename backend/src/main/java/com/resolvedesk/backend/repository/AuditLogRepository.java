package com.resolvedesk.backend.repository;

import com.resolvedesk.backend.model.entity.AuditLog;
import com.resolvedesk.backend.model.entity.Company;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface AuditLogRepository extends JpaRepository<AuditLog, UUID> {
    Page<AuditLog> findByCompanyOrderByCreatedAtDesc(Company company, Pageable pageable);
}
