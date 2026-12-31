package com.resolvedesk.backend.model.dto;

import com.resolvedesk.backend.model.enums.Priority;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public record CreateRequestDto(
        @NotBlank String title,
        String description,
        @NotNull UUID departmentId,
        UUID categoryId,
        @NotNull Priority priority,
        UUID assignToId
) {}
