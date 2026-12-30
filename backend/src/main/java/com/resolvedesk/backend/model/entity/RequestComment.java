package com.resolvedesk.backend.model.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "request_comments")
public class RequestComment {

    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "request_id", nullable = false)
    private Request request;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "author_id", nullable = false)
    private Profile author;

    @NotBlank @Column(columnDefinition = "TEXT", nullable = false)
    private String content;

    @Column(name = "is_internal", nullable = false)
    private Boolean isInternal = false;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_comment_id")
    private RequestComment parentComment;

    @CreationTimestamp @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public RequestComment() {}

    public UUID getId() { return id; }
    public Request getRequest() { return request; }
    public Profile getAuthor() { return author; }
    public String getContent() { return content; }
    public Boolean getIsInternal() { return isInternal; }
    public RequestComment getParentComment() { return parentComment; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }

    public void setId(UUID id) { this.id = id; }
    public void setRequest(Request request) { this.request = request; }
    public void setAuthor(Profile author) { this.author = author; }
    public void setContent(String content) { this.content = content; }
    public void setIsInternal(Boolean isInternal) { this.isInternal = isInternal; }
    public void setParentComment(RequestComment parentComment) { this.parentComment = parentComment; }

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private final RequestComment rc = new RequestComment();
        public Builder request(Request v)              { rc.request = v; return this; }
        public Builder author(Profile v)               { rc.author = v; return this; }
        public Builder content(String v)               { rc.content = v; return this; }
        public Builder isInternal(Boolean v)           { rc.isInternal = v; return this; }
        public Builder parentComment(RequestComment v) { rc.parentComment = v; return this; }
        public RequestComment build() { return rc; }
    }
}
