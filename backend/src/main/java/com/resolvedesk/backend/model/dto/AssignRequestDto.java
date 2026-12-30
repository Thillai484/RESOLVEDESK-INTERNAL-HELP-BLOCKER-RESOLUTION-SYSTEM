package com.resolvedesk.backend.model.dto;

import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public record AssignRequestDto(
        @NotNull UUID agentId,
        String notes
) {}
