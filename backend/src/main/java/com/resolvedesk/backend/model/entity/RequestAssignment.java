package com.resolvedesk.backend.model.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "request_assignments")
public class RequestAssignment {

    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "request_id", nullable = false)
    private Request request;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assigned_to", nullable = false)
    private Profile assignedTo;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assigned_by", nullable = false)
    private Profile assignedBy;

    private String notes;

    @Column(name = "is_current", nullable = false)
    private Boolean isCurrent = true;

    @CreationTimestamp @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    public RequestAssignment() {}

    public UUID getId() { return id; }
    public Request getRequest() { return request; }
    public Profile getAssignedTo() { return assignedTo; }
    public Profile getAssignedBy() { return assignedBy; }
    public String getNotes() { return notes; }
    public Boolean getIsCurrent() { return isCurrent; }
    public LocalDateTime getCreatedAt() { return createdAt; }

    public void setId(UUID id) { this.id = id; }
    public void setRequest(Request request) { this.request = request; }
    public void setAssignedTo(Profile assignedTo) { this.assignedTo = assignedTo; }
    public void setAssignedBy(Profile assignedBy) { this.assignedBy = assignedBy; }
    public void setNotes(String notes) { this.notes = notes; }
    public void setIsCurrent(Boolean isCurrent) { this.isCurrent = isCurrent; }

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private final RequestAssignment ra = new RequestAssignment();
        public Builder request(Request v)     { ra.request = v; return this; }
        public Builder assignedTo(Profile v)  { ra.assignedTo = v; return this; }
        public Builder assignedBy(Profile v)  { ra.assignedBy = v; return this; }
        public Builder notes(String v)        { ra.notes = v; return this; }
        public Builder isCurrent(Boolean v)   { ra.isCurrent = v; return this; }
        public RequestAssignment build() { return ra; }
    }
}
