package com.resolvedesk.backend.model.dto;

import com.resolvedesk.backend.model.enums.RequestStatus;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record UpdateRequestStatusDto(
        @NotNull RequestStatus status,
        String comment,
        BigDecimal resolutionAmount
) {}
