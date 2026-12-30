package com.resolvedesk.backend.model.dto;

import com.resolvedesk.backend.model.enums.Role;
import java.util.UUID;

public record UpdateProfileDto(
        String fullName,
        String phoneNumber,
        String employeeId,
        String avatarUrl,
        Role role,
        UUID departmentId,
        Boolean isActive
) {}
