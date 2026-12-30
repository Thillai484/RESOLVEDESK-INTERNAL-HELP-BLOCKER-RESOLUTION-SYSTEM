package com.resolvedesk.backend.model.dto;

import com.resolvedesk.backend.model.enums.Priority;
import com.resolvedesk.backend.model.enums.RequestStatus;
import java.time.LocalDateTime;
import java.util.UUID;

public record RequestDto(
        UUID id,
        String requestNumber,
        String title,
        String description,
        String departmentName,
        UUID departmentId,
        String categoryName,
        Priority priority,
        RequestStatus status,
        String createdByName,
        UUID createdById,
        String assignedToName,
        UUID assignedToId,
        LocalDateTime dueDate,
        LocalDateTime resolvedAt,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
