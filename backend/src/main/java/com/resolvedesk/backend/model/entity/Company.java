package com.resolvedesk.backend.model.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "companies")
public class Company {

    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @NotBlank @Column(nullable = false, unique = true)
    private String name;

    private String domain;

    @Column(name = "logo_url")
    private String logoUrl;

    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;

    @CreationTimestamp @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public Company() {}

    // Getters
    public UUID getId() { return id; }
    public String getName() { return name; }
    public String getDomain() { return domain; }
    public String getLogoUrl() { return logoUrl; }
    public Boolean getIsActive() { return isActive; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }

    // Setters
    public void setId(UUID id) { this.id = id; }
    public void setName(String name) { this.name = name; }
    public void setDomain(String domain) { this.domain = domain; }
    public void setLogoUrl(String logoUrl) { this.logoUrl = logoUrl; }
    public void setIsActive(Boolean isActive) { this.isActive = isActive; }

    // Builder
    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private final Company c = new Company();
        public Builder name(String v)     { c.name = v; return this; }
        public Builder domain(String v)   { c.domain = v; return this; }
        public Builder logoUrl(String v)  { c.logoUrl = v; return this; }
        public Builder isActive(Boolean v){ c.isActive = v; return this; }
        public Company build() { return c; }
    }
}
