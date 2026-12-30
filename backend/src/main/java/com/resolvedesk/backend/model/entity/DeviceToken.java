package com.resolvedesk.backend.model.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "device_tokens")
public class DeviceToken {

    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "profile_id", nullable = false)
    private Profile profile;

    @Column(name = "fcm_token", nullable = false, unique = true)
    private String fcmToken;

    @Column(name = "device_type")
    private String deviceType;

    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;

    @CreationTimestamp @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public DeviceToken() {}

    public UUID getId() { return id; }
    public Profile getProfile() { return profile; }
    public String getFcmToken() { return fcmToken; }
    public String getDeviceType() { return deviceType; }
    public Boolean getIsActive() { return isActive; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }

    public void setId(UUID id) { this.id = id; }
    public void setProfile(Profile profile) { this.profile = profile; }
    public void setIsActive(Boolean isActive) { this.isActive = isActive; }

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private final DeviceToken dt = new DeviceToken();
        public Builder profile(Profile v)      { dt.profile = v; return this; }
        public Builder fcmToken(String v)      { dt.fcmToken = v; return this; }
        public Builder deviceType(String v)    { dt.deviceType = v; return this; }
        public Builder isActive(Boolean v)     { dt.isActive = v; return this; }
        public DeviceToken build() { return dt; }
    }
}
