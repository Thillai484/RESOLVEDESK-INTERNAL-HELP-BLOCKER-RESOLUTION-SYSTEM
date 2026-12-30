package com.resolvedesk.backend.model.entity;

import com.resolvedesk.backend.model.enums.Priority;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import jakarta.validation.constraints.NotBlank;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "sla_policies")
public class SlaPolicy {

    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "company_id", nullable = false)
    private Company company;

    @NotBlank @Column(nullable = false)
    private String name;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Priority priority;

    @Column(name = "response_time_hours", nullable = false)
    private Integer responseTimeHours;

    @Column(name = "resolution_time_hours", nullable = false)
    private Integer resolutionTimeHours;

    @Column(name = "working_hours_only", nullable = false)
    private Boolean workingHoursOnly = true;

    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;

    @CreationTimestamp @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public SlaPolicy() {}

    public UUID getId() { return id; }
    public Company getCompany() { return company; }
    public String getName() { return name; }
    public Priority getPriority() { return priority; }
    public Integer getResponseTimeHours() { return responseTimeHours; }
    public Integer getResolutionTimeHours() { return resolutionTimeHours; }
    public Boolean getWorkingHoursOnly() { return workingHoursOnly; }
    public Boolean getIsActive() { return isActive; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }

    public void setId(UUID id) { this.id = id; }
    public void setCompany(Company company) { this.company = company; }
    public void setName(String name) { this.name = name; }
    public void setPriority(Priority priority) { this.priority = priority; }
    public void setResponseTimeHours(Integer responseTimeHours) { this.responseTimeHours = responseTimeHours; }
    public void setResolutionTimeHours(Integer resolutionTimeHours) { this.resolutionTimeHours = resolutionTimeHours; }
    public void setWorkingHoursOnly(Boolean workingHoursOnly) { this.workingHoursOnly = workingHoursOnly; }
    public void setIsActive(Boolean isActive) { this.isActive = isActive; }

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private final SlaPolicy s = new SlaPolicy();
        public Builder company(Company v)             { s.company = v; return this; }
        public Builder name(String v)                 { s.name = v; return this; }
        public Builder priority(Priority v)           { s.priority = v; return this; }
        public Builder responseTimeHours(Integer v)   { s.responseTimeHours = v; return this; }
        public Builder resolutionTimeHours(Integer v) { s.resolutionTimeHours = v; return this; }
        public Builder workingHoursOnly(Boolean v)    { s.workingHoursOnly = v; return this; }
        public Builder isActive(Boolean v)            { s.isActive = v; return this; }
        public SlaPolicy build() { return s; }
    }
}
