package com.resolvedesk.backend.model.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "voice_recordings")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class VoiceRecording {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "request_id")
    private Request request;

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

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}
