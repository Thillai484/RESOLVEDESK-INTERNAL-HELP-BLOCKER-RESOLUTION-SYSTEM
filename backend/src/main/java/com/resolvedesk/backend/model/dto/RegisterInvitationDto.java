package com.resolvedesk.backend.model.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Invitation acceptance — two modes:
 *  - Google: provide idToken (invitationToken required)
 *  - Email/password: provide email + password + invitationToken
 */
public record RegisterInvitationDto(
        String idToken,
        @NotBlank String invitationToken,
        @Email String email,
        @Size(min = 8, message = "Password must be at least 8 characters") String password,
        String fullName,
        String phoneNumber
) {}
