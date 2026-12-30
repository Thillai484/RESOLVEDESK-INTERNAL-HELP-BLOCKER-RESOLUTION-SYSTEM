package com.resolvedesk.backend.model.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "user_departments",
       uniqueConstraints = @UniqueConstraint(columnNames = {"profile_id", "department_id"}))
public class UserDepartment {

    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "profile_id", nullable = false)
    private Profile profile;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "department_id", nullable = false)
    private Department department;

    @Column(name = "is_primary", nullable = false)
    private Boolean isPrimary = true;

    @CreationTimestamp @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    public UserDepartment() {}

    public UUID getId() { return id; }
    public Profile getProfile() { return profile; }
    public Department getDepartment() { return department; }
    public Boolean getIsPrimary() { return isPrimary; }
    public LocalDateTime getCreatedAt() { return createdAt; }

    public void setId(UUID id) { this.id = id; }

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private final UserDepartment ud = new UserDepartment();
        public Builder profile(Profile v)      { ud.profile = v; return this; }
        public Builder department(Department v){ ud.department = v; return this; }
        public Builder isPrimary(Boolean v)    { ud.isPrimary = v; return this; }
        public UserDepartment build() { return ud; }
    }
}
