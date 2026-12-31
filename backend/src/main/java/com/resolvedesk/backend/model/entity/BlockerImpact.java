package com.resolvedesk.backend.model.entity;

import com.resolvedesk.backend.model.enums.BlockerStatus;
import com.resolvedesk.backend.model.enums.Priority;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import jakarta.validation.constraints.NotBlank;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "blocker_impacts")
public class BlockerImpact {

    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "company_id", nullable = false)
    private Company company;

    @NotBlank @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "related_request_id")
    private Request relatedRequest;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "affected_department_id")
    private Department affectedDepartment;

    @Column(name = "affected_employees_count")
    private Integer affectedEmployeesCount = 0;

    @Column(name = "affected_project")
    private String affectedProject;

    @Column(name = "affected_process")
    private String affectedProcess;

    @Column(name = "start_date")
    private LocalDate startDate;

    @Column(name = "duration_days")
    private Integer durationDays;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "responsible_owner_id")
    private Profile responsibleOwner;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Priority priority = Priority.MEDIUM;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private BlockerStatus status = BlockerStatus.ACTIVE;

    @Column(name = "impact_description", columnDefinition = "TEXT")
    private String impactDescription;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reported_by", nullable = false)
    private Profile reportedBy;

    @Column(name = "resolved_at")
    private LocalDateTime resolvedAt;

    @Column(name = "resolution_amount", precision = 12, scale = 2)
    private BigDecimal resolutionAmount;

    @CreationTimestamp @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public BlockerImpact() {}

    public UUID getId() { return id; }
    public Company getCompany() { return company; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public Request getRelatedRequest() { return relatedRequest; }
    public Department getAffectedDepartment() { return affectedDepartment; }
    public Integer getAffectedEmployeesCount() { return affectedEmployeesCount; }
    public String getAffectedProject() { return affectedProject; }
    public String getAffectedProcess() { return affectedProcess; }
    public LocalDate getStartDate() { return startDate; }
    public Integer getDurationDays() { return durationDays; }
    public Profile getResponsibleOwner() { return responsibleOwner; }
    public Priority getPriority() { return priority; }
    public BlockerStatus getStatus() { return status; }
    public String getImpactDescription() { return impactDescription; }
    public Profile getReportedBy() { return reportedBy; }
    public LocalDateTime getResolvedAt() { return resolvedAt; }
    public BigDecimal getResolutionAmount() { return resolutionAmount; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }

    public void setId(UUID id) { this.id = id; }
    public void setStatus(BlockerStatus status) { this.status = status; }
    public void setResolvedAt(LocalDateTime resolvedAt) { this.resolvedAt = resolvedAt; }
    public void setResolutionAmount(BigDecimal resolutionAmount) { this.resolutionAmount = resolutionAmount; }

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private final BlockerImpact b = new BlockerImpact();
        public Builder company(Company v)                { b.company = v; return this; }
        public Builder title(String v)                   { b.title = v; return this; }
        public Builder description(String v)             { b.description = v; return this; }
        public Builder relatedRequest(Request v)         { b.relatedRequest = v; return this; }
        public Builder affectedDepartment(Department v)  { b.affectedDepartment = v; return this; }
        public Builder affectedEmployeesCount(Integer v) { b.affectedEmployeesCount = v; return this; }
        public Builder affectedProject(String v)         { b.affectedProject = v; return this; }
        public Builder affectedProcess(String v)         { b.affectedProcess = v; return this; }
        public Builder startDate(LocalDate v)            { b.startDate = v; return this; }
        public Builder durationDays(Integer v)           { b.durationDays = v; return this; }
        public Builder responsibleOwner(Profile v)       { b.responsibleOwner = v; return this; }
        public Builder priority(Priority v)              { b.priority = v; return this; }
        public Builder status(BlockerStatus v)           { b.status = v; return this; }
        public Builder impactDescription(String v)       { b.impactDescription = v; return this; }
        public Builder reportedBy(Profile v)             { b.reportedBy = v; return this; }
        public BlockerImpact build() { return b; }
    }
}
