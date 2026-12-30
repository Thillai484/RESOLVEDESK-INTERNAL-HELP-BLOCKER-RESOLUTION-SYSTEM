package com.resolvedesk.backend.model.dto;

import jakarta.validation.constraints.NotBlank;
import java.util.UUID;

public record AddCommentDto(
        @NotBlank String content,
        boolean isInternal,
        UUID parentCommentId
) {}
