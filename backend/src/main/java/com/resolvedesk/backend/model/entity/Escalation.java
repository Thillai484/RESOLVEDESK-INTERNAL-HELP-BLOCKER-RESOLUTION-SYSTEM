package com.resolvedesk.backend.model.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "escalations")
public class Escalation {

    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "request_id", nullable = false)
    private Request request;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "escalated_to", nullable = false)
    private Profile escalatedTo;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "escalated_by")
    private Profile escalatedBy;

    private String reason;

    @Column(name = "is_resolved", nullable = false)
    private Boolean isResolved = false;

    @Column(name = "resolved_at")
    private LocalDateTime resolvedAt;

    @CreationTimestamp @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    public Escalation() {}

    public UUID getId() { return id; }
    public Request getRequest() { return request; }
    public Profile getEscalatedTo() { return escalatedTo; }
    public Profile getEscalatedBy() { return escalatedBy; }
    public String getReason() { return reason; }
    public Boolean getIsResolved() { return isResolved; }
    public LocalDateTime getResolvedAt() { return resolvedAt; }
    public LocalDateTime getCreatedAt() { return createdAt; }

    public void setId(UUID id) { this.id = id; }
    public void setIsResolved(Boolean isResolved) { this.isResolved = isResolved; }
    public void setResolvedAt(LocalDateTime resolvedAt) { this.resolvedAt = resolvedAt; }

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private final Escalation e = new Escalation();
        public Builder request(Request v)      { e.request = v; return this; }
        public Builder escalatedTo(Profile v)  { e.escalatedTo = v; return this; }
        public Builder escalatedBy(Profile v)  { e.escalatedBy = v; return this; }
        public Builder reason(String v)        { e.reason = v; return this; }
        public Builder isResolved(Boolean v)   { e.isResolved = v; return this; }
        public Escalation build() { return e; }
    }
}
