package com.resolvedesk.backend.model.dto;

import com.resolvedesk.backend.model.enums.Role;
import java.util.UUID;

public record AuthResponse(
        UUID id,
        String email,
        String fullName,
        String avatarUrl,
        Role role,
        UUID companyId,
        String companyName,
        boolean isActive,
        String phoneNumber,
        String employeeId
) {}
