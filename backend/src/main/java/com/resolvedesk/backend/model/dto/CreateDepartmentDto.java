package com.resolvedesk.backend.model.dto;

import jakarta.validation.constraints.NotBlank;
import java.util.UUID;

public record CreateDepartmentDto(
        @NotBlank String name,
        String description,
        UUID managerId
) {}
