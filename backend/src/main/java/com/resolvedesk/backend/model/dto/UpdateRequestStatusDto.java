package com.resolvedesk.backend.model.dto;

import com.resolvedesk.backend.model.enums.RequestStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateRequestStatusDto(
        @NotNull RequestStatus status,
        String comment
) {}
