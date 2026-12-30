package com.resolvedesk.backend.model.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "audit_logs")
public class AuditLog {

    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "company_id", nullable = false)
    private Company company;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "performed_by")
    private Profile performedBy;

    @Column(name = "action", nullable = false)
    private String action;

    @Column(name = "entity_type")
    private String entityType;

    @Column(name = "entity_id")
    private UUID entityId;

    @Column(name = "details", columnDefinition = "TEXT")
    private String details;

    @Column(name = "ip_address")
    private String ipAddress;

    @CreationTimestamp @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    public AuditLog() {}

    public UUID getId() { return id; }
    public Company getCompany() { return company; }
    public Profile getPerformedBy() { return performedBy; }
    public String getAction() { return action; }
    public String getEntityType() { return entityType; }
    public UUID getEntityId() { return entityId; }
    public String getDetails() { return details; }
    public String getIpAddress() { return ipAddress; }
    public LocalDateTime getCreatedAt() { return createdAt; }

    public void setId(UUID id) { this.id = id; }

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private final AuditLog a = new AuditLog();
        public Builder company(Company v)      { a.company = v; return this; }
        public Builder performedBy(Profile v)  { a.performedBy = v; return this; }
        public Builder action(String v)        { a.action = v; return this; }
        public Builder entityType(String v)    { a.entityType = v; return this; }
        public Builder entityId(UUID v)        { a.entityId = v; return this; }
        public Builder details(String v)       { a.details = v; return this; }
        public Builder ipAddress(String v)     { a.ipAddress = v; return this; }
        public AuditLog build() { return a; }
    }
}
