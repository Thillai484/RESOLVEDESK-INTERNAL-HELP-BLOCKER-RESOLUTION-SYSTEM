package com.resolvedesk.backend.model.entity;

import com.resolvedesk.backend.model.enums.Priority;
import com.resolvedesk.backend.model.enums.RequestStatus;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import jakarta.validation.constraints.NotBlank;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "requests")
public class Request {

    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "company_id", nullable = false)
    private Company company;

    @Column(name = "request_number", unique = true, nullable = false)
    private String requestNumber;

    @NotBlank @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "department_id", nullable = false)
    private Department department;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id")
    private RequestCategory category;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Priority priority = Priority.MEDIUM;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private RequestStatus status = RequestStatus.NEW;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by", nullable = false)
    private Profile createdBy;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assigned_to")
    private Profile assignedTo;

    @Column(name = "due_date")
    private LocalDateTime dueDate;

    @Column(name = "resolved_at")
    private LocalDateTime resolvedAt;

    @Column(name = "closed_at")
    private LocalDateTime closedAt;

    @Column(name = "resolution_amount", precision = 12, scale = 2)
    private BigDecimal resolutionAmount;

    @CreationTimestamp @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public Request() {}

    public UUID getId() { return id; }
    public Company getCompany() { return company; }
    public String getRequestNumber() { return requestNumber; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public Department getDepartment() { return department; }
    public RequestCategory getCategory() { return category; }
    public Priority getPriority() { return priority; }
    public RequestStatus getStatus() { return status; }
    public Profile getCreatedBy() { return createdBy; }
    public Profile getAssignedTo() { return assignedTo; }
    public LocalDateTime getDueDate() { return dueDate; }
    public LocalDateTime getResolvedAt() { return resolvedAt; }
    public LocalDateTime getClosedAt() { return closedAt; }
    public BigDecimal getResolutionAmount() { return resolutionAmount; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }

    public void setId(UUID id) { this.id = id; }
    public void setCompany(Company company) { this.company = company; }
    public void setRequestNumber(String requestNumber) { this.requestNumber = requestNumber; }
    public void setTitle(String title) { this.title = title; }
    public void setDescription(String description) { this.description = description; }
    public void setDepartment(Department department) { this.department = department; }
    public void setCategory(RequestCategory category) { this.category = category; }
    public void setPriority(Priority priority) { this.priority = priority; }
    public void setStatus(RequestStatus status) { this.status = status; }
    public void setCreatedBy(Profile createdBy) { this.createdBy = createdBy; }
    public void setAssignedTo(Profile assignedTo) { this.assignedTo = assignedTo; }
    public void setDueDate(LocalDateTime dueDate) { this.dueDate = dueDate; }
    public void setResolvedAt(LocalDateTime resolvedAt) { this.resolvedAt = resolvedAt; }
    public void setClosedAt(LocalDateTime closedAt) { this.closedAt = closedAt; }
    public void setResolutionAmount(BigDecimal resolutionAmount) { this.resolutionAmount = resolutionAmount; }

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private final Request r = new Request();
        public Builder company(Company v)           { r.company = v; return this; }
        public Builder requestNumber(String v)      { r.requestNumber = v; return this; }
        public Builder title(String v)              { r.title = v; return this; }
        public Builder description(String v)        { r.description = v; return this; }
        public Builder department(Department v)     { r.department = v; return this; }
        public Builder category(RequestCategory v)  { r.category = v; return this; }
        public Builder priority(Priority v)         { r.priority = v; return this; }
        public Builder status(RequestStatus v)      { r.status = v; return this; }
        public Builder createdBy(Profile v)         { r.createdBy = v; return this; }
        public Builder assignedTo(Profile v)        { r.assignedTo = v; return this; }
        public Builder dueDate(LocalDateTime v)     { r.dueDate = v; return this; }
        public Request build() { return r; }
    }
}
