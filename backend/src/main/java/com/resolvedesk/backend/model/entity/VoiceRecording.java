package com.resolvedesk.backend.model.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "voice_recordings")
public class VoiceRecording {

    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "request_id")
    private Request request;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "blocker_id")
    private BlockerImpact blocker;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "uploaded_by", nullable = false)
    private Profile uploadedBy;

    @Column(name = "storage_path", nullable = false)
    private String storagePath;

    @Column(name = "download_url", nullable = false)
    private String downloadUrl;

    @Column(name = "duration_seconds")
    private Integer durationSeconds;

    @Column(name = "transcription", columnDefinition = "TEXT")
    private String transcription;

    @Column(name = "transcription_status")
    private String transcriptionStatus;

    @CreationTimestamp @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    public VoiceRecording() {}

    public UUID getId() { return id; }
    public Request getRequest() { return request; }
    public BlockerImpact getBlocker() { return blocker; }
    public Profile getUploadedBy() { return uploadedBy; }
    public String getStoragePath() { return storagePath; }
    public String getDownloadUrl() { return downloadUrl; }
    public Integer getDurationSeconds() { return durationSeconds; }
    public String getTranscription() { return transcription; }
    public String getTranscriptionStatus() { return transcriptionStatus; }
    public LocalDateTime getCreatedAt() { return createdAt; }

    public void setId(UUID id) { this.id = id; }
    public void setTranscription(String transcription) { this.transcription = transcription; }
    public void setTranscriptionStatus(String transcriptionStatus) { this.transcriptionStatus = transcriptionStatus; }

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private final VoiceRecording vr = new VoiceRecording();
        public Builder request(Request v)              { vr.request = v; return this; }
        public Builder blocker(BlockerImpact v)        { vr.blocker = v; return this; }
        public Builder uploadedBy(Profile v)           { vr.uploadedBy = v; return this; }
        public Builder storagePath(String v)           { vr.storagePath = v; return this; }
        public Builder downloadUrl(String v)           { vr.downloadUrl = v; return this; }
        public Builder durationSeconds(Integer v)      { vr.durationSeconds = v; return this; }
        public Builder transcriptionStatus(String v)   { vr.transcriptionStatus = v; return this; }
        public VoiceRecording build() { return vr; }
    }
}
