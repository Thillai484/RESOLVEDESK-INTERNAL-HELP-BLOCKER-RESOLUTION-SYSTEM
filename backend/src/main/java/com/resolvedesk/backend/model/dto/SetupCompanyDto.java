package com.resolvedesk.backend.model.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record SetupCompanyDto(
        @NotBlank String companyName,
        String domain,
        @Email @NotBlank String adminEmail,
        @NotBlank String adminName,
        @NotBlank String bootstrapKey
) {}
