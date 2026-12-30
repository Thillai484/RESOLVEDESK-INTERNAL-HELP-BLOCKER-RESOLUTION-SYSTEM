package com.resolvedesk.backend.model.entity;

import com.resolvedesk.backend.model.enums.InvitationStatus;
import com.resolvedesk.backend.model.enums.Role;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "invitations")
public class Invitation {

    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "company_id", nullable = false)
    private Company company;

    @Email @NotBlank @Column(nullable = false)
    private String email;

    @NotBlank @Column(name = "full_name", nullable = false)
    private String fullName;

    @Column(name = "phone_number", length = 50)
    private String phoneNumber;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role = Role.EMPLOYEE;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "department_id")
    private Department department;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "invited_by", nullable = false)
    private Profile invitedBy;

    @Column(name = "token", unique = true, nullable = false)
    private String token;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private InvitationStatus status = InvitationStatus.PENDING;

    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;

    @Column(name = "accepted_at")
    private LocalDateTime acceptedAt;

    @CreationTimestamp @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    public Invitation() {}

    public UUID getId() { return id; }
    public Company getCompany() { return company; }
    public String getEmail() { return email; }
    public String getFullName() { return fullName; }
    public String getPhoneNumber() { return phoneNumber; }
    public Role getRole() { return role; }
    public Department getDepartment() { return department; }
    public Profile getInvitedBy() { return invitedBy; }
    public String getToken() { return token; }
    public InvitationStatus getStatus() { return status; }
    public LocalDateTime getExpiresAt() { return expiresAt; }
    public LocalDateTime getAcceptedAt() { return acceptedAt; }
    public LocalDateTime getCreatedAt() { return createdAt; }

    public void setId(UUID id) { this.id = id; }
    public void setStatus(InvitationStatus status) { this.status = status; }
    public void setToken(String token) { this.token = token; }
    public void setExpiresAt(LocalDateTime expiresAt) { this.expiresAt = expiresAt; }
    public void setPhoneNumber(String phoneNumber) { this.phoneNumber = phoneNumber; }
    public void setAcceptedAt(LocalDateTime acceptedAt) { this.acceptedAt = acceptedAt; }

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private final Invitation i = new Invitation();
        public Builder company(Company v)          { i.company = v; return this; }
        public Builder email(String v)             { i.email = v; return this; }
        public Builder fullName(String v)          { i.fullName = v; return this; }
        public Builder phoneNumber(String v)       { i.phoneNumber = v; return this; }
        public Builder role(Role v)                { i.role = v; return this; }
        public Builder department(Department v)    { i.department = v; return this; }
        public Builder invitedBy(Profile v)        { i.invitedBy = v; return this; }
        public Builder token(String v)             { i.token = v; return this; }
        public Builder status(InvitationStatus v)  { i.status = v; return this; }
        public Builder expiresAt(LocalDateTime v)  { i.expiresAt = v; return this; }
        public Invitation build() { return i; }
    }
}
