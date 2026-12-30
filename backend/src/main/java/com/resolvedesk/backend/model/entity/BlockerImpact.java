package com.resolvedesk.backend.model.entity;

import com.resolvedesk.backend.model.enums.BlockerStatus;
import com.resolvedesk.backend.model.enums.Priority;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "blocker_impacts")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class BlockerImpact {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "company_id", nullable = false)
    private Company company;

    @NotBlank
    @Column(nullable = false)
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
    @Builder.Default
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

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private Priority priority = Priority.MEDIUM;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private BlockerStatus status = BlockerStatus.ACTIVE;

    @Column(name = "impact_description", columnDefinition = "TEXT")
    private String impactDescription;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reported_by", nullable = false)
    private Profile reportedBy;

    @Column(name = "resolved_at")
    private LocalDateTime resolvedAt;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
