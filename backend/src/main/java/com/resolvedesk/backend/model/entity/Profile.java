package com.resolvedesk.backend.model.entity;

import com.resolvedesk.backend.model.enums.Role;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "profiles")
public class Profile {

    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "company_id", nullable = false)
    private Company company;

    @Column(name = "firebase_uid", unique = true)
    private String firebaseUid;

    @Email @NotBlank @Column(nullable = false, unique = true)
    private String email;

    @NotBlank @Column(name = "full_name", nullable = false)
    private String fullName;

    @Column(name = "avatar_url")
    private String avatarUrl;

    @Column(name = "phone_number")
    private String phoneNumber;

    @Column(name = "employee_id")
    private String employeeId;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role = Role.EMPLOYEE;

    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;

    @Column(name = "last_login_at")
    private LocalDateTime lastLoginAt;

    @CreationTimestamp @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // EAGER: departmentNames is serialized by Jackson after the service
    // transaction — lazy loading here caused LazyInitializationException.
    @OneToMany(mappedBy = "profile", fetch = FetchType.EAGER)
    private java.util.List<UserDepartment> userDepartments = new java.util.ArrayList<>();

    public Profile() {}

    public UUID getId() { return id; }
    public Company getCompany() { return company; }
    public String getFirebaseUid() { return firebaseUid; }
    public String getEmail() { return email; }
    public String getFullName() { return fullName; }
    public String getAvatarUrl() { return avatarUrl; }
    public String getPhoneNumber() { return phoneNumber; }
    public String getEmployeeId() { return employeeId; }

    /** Department names for admin employee listings (derived, not persisted). */
    public java.util.List<String> getDepartmentNames() {
        if (userDepartments == null) return java.util.List.of();
        return userDepartments.stream()
                .map(ud -> ud.getDepartment() != null ? ud.getDepartment().getName() : null)
                .filter(java.util.Objects::nonNull)
                .toList();
    }

    /** Department IDs for admin employee editing (derived, not persisted). */
    public java.util.List<UUID> getDepartmentIds() {
        if (userDepartments == null) return java.util.List.of();
        return userDepartments.stream()
                .map(ud -> ud.getDepartment() != null ? ud.getDepartment().getId() : null)
                .filter(java.util.Objects::nonNull)
                .toList();
    }
    public Role getRole() { return role; }
    public Boolean getIsActive() { return isActive; }
    public LocalDateTime getLastLoginAt() { return lastLoginAt; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }

    public void setId(UUID id) { this.id = id; }
    public void setCompany(Company company) { this.company = company; }
    public void setFirebaseUid(String firebaseUid) { this.firebaseUid = firebaseUid; }
    public void setEmail(String email) { this.email = email; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public void setAvatarUrl(String avatarUrl) { this.avatarUrl = avatarUrl; }
    public void setPhoneNumber(String phoneNumber) { this.phoneNumber = phoneNumber; }
    public void setEmployeeId(String employeeId) { this.employeeId = employeeId; }
    public void setRole(Role role) { this.role = role; }
    public void setIsActive(Boolean isActive) { this.isActive = isActive; }
    public void setLastLoginAt(LocalDateTime lastLoginAt) { this.lastLoginAt = lastLoginAt; }

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private final Profile p = new Profile();
        public Builder company(Company v)        { p.company = v; return this; }
        public Builder firebaseUid(String v)     { p.firebaseUid = v; return this; }
        public Builder email(String v)           { p.email = v; return this; }
        public Builder fullName(String v)        { p.fullName = v; return this; }
        public Builder avatarUrl(String v)       { p.avatarUrl = v; return this; }
        public Builder phoneNumber(String v)     { p.phoneNumber = v; return this; }
        public Builder employeeId(String v)      { p.employeeId = v; return this; }
        public Builder role(Role v)              { p.role = v; return this; }
        public Builder isActive(Boolean v)       { p.isActive = v; return this; }
        public Builder lastLoginAt(LocalDateTime v){ p.lastLoginAt = v; return this; }
        public Profile build() { return p; }
    }
}
