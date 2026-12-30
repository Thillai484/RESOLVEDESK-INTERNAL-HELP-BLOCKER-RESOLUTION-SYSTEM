package com.resolvedesk.backend.model.dto;

import com.resolvedesk.backend.model.enums.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public record InviteEmployeeDto(
        @Email @NotBlank String email,
        @NotBlank String fullName,
        String phoneNumber,
        @NotNull Role role,
        UUID departmentId
) {}
