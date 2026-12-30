package com.resolvedesk.backend.model.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;

public record UpdateCompanyDto(
        @Size(max = 255) String name,
        @Email String contactEmail,
        @Size(max = 50) String phone,
        String address,
        @Size(max = 64) String timezone,
        @Size(max = 32) String dateFormat,
        String logoUrl,
        String domain
) {}
