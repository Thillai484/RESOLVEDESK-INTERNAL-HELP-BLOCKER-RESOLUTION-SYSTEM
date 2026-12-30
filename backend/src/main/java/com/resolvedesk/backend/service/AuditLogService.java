package com.resolvedesk.backend.service;

import com.resolvedesk.backend.model.entity.AuditLog;
import com.resolvedesk.backend.model.entity.Company;
import com.resolvedesk.backend.model.entity.Profile;
import com.resolvedesk.backend.repository.AuditLogRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;

    public AuditLogService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Async
    public void log(Company company, Profile actor, String action, String entityType, UUID entityId, String details) {
        auditLogRepository.save(AuditLog.builder()
                .company(company)
                .performedBy(actor)
                .action(action)
                .entityType(entityType)
                .entityId(entityId)
                .details(details)
                .build());
    }

    public Page<AuditLog> getAll(Company company, Pageable pageable) {
        return auditLogRepository.findByCompanyOrderByCreatedAtDesc(company, pageable);
    }
}
