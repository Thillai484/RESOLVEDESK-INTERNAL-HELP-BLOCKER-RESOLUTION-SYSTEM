package com.resolvedesk.backend.model.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterCompanyDto(
        @NotBlank String fullName,
        @Email @NotBlank String email,
        String phoneNumber,
        @Size(min = 8, message = "Password must be at least 8 characters") String password,
        String confirmPassword,
        @NotBlank String companyName,
        // Present when registering via "Sign up with Google" (Firebase ID token)
        String idToken
) {}
