package com.resolvedesk.backend.model.dto;

import com.resolvedesk.backend.model.enums.Priority;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.util.UUID;

public record CreateBlockerDto(
        @NotBlank String title,
        String description,
        UUID relatedRequestId,
        @NotNull UUID affectedDepartmentId,
        Integer affectedEmployeesCount,
        String affectedProject,
        String affectedProcess,
        LocalDate startDate,
        Integer durationDays,
        UUID responsibleOwnerId,
        @NotNull Priority priority,
        String impactDescription
) {}
