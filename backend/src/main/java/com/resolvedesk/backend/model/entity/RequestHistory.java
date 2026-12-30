package com.resolvedesk.backend.model.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "request_history")
public class RequestHistory {

    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "request_id", nullable = false)
    private Request request;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "changed_by", nullable = false)
    private Profile changedBy;

    @Column(name = "field_name", nullable = false)
    private String fieldName;

    @Column(name = "old_value")
    private String oldValue;

    @Column(name = "new_value")
    private String newValue;

    private String description;

    @CreationTimestamp @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    public RequestHistory() {}

    public UUID getId() { return id; }
    public Request getRequest() { return request; }
    public Profile getChangedBy() { return changedBy; }
    public String getFieldName() { return fieldName; }
    public String getOldValue() { return oldValue; }
    public String getNewValue() { return newValue; }
    public String getDescription() { return description; }
    public LocalDateTime getCreatedAt() { return createdAt; }

    public void setId(UUID id) { this.id = id; }

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private final RequestHistory rh = new RequestHistory();
        public Builder request(Request v)     { rh.request = v; return this; }
        public Builder changedBy(Profile v)   { rh.changedBy = v; return this; }
        public Builder fieldName(String v)    { rh.fieldName = v; return this; }
        public Builder oldValue(String v)     { rh.oldValue = v; return this; }
        public Builder newValue(String v)     { rh.newValue = v; return this; }
        public Builder description(String v)  { rh.description = v; return this; }
        public RequestHistory build() { return rh; }
    }
}
