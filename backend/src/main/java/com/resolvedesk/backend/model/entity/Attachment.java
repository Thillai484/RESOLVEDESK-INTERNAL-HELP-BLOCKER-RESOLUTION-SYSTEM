package com.resolvedesk.backend.model.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "attachments")
public class Attachment {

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

    @NotBlank @Column(name = "file_name", nullable = false)
    private String fileName;

    @Column(name = "file_size")
    private Long fileSize;

    @Column(name = "file_type")
    private String fileType;

    @NotBlank @Column(name = "storage_path", nullable = false)
    private String storagePath;

    @NotBlank @Column(name = "download_url", nullable = false)
    private String downloadUrl;

    /** EVIDENCE (default proof/attachment) or RESOLUTION (mandatory PDF uploaded on completion). */
    @Column(name = "purpose", nullable = false)
    private String purpose = "EVIDENCE";

    @CreationTimestamp @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    public Attachment() {}

    public UUID getId() { return id; }
    public Request getRequest() { return request; }
    public BlockerImpact getBlocker() { return blocker; }
    public Profile getUploadedBy() { return uploadedBy; }
    public String getFileName() { return fileName; }
    public Long getFileSize() { return fileSize; }
    public String getFileType() { return fileType; }
    public String getStoragePath() { return storagePath; }
    public String getDownloadUrl() { return downloadUrl; }
    public String getPurpose() { return purpose; }
    public LocalDateTime getCreatedAt() { return createdAt; }

    public void setId(UUID id) { this.id = id; }
    public void setPurpose(String purpose) { this.purpose = purpose; }

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private final Attachment a = new Attachment();
        public Builder request(Request v)      { a.request = v; return this; }
        public Builder blocker(BlockerImpact v){ a.blocker = v; return this; }
        public Builder uploadedBy(Profile v)   { a.uploadedBy = v; return this; }
        public Builder fileName(String v)      { a.fileName = v; return this; }
        public Builder fileSize(Long v)        { a.fileSize = v; return this; }
        public Builder fileType(String v)      { a.fileType = v; return this; }
        public Builder storagePath(String v)   { a.storagePath = v; return this; }
        public Builder downloadUrl(String v)   { a.downloadUrl = v; return this; }
        public Builder purpose(String v)       { a.purpose = v != null ? v : "EVIDENCE"; return this; }
        public Attachment build() { return a; }
    }
}
