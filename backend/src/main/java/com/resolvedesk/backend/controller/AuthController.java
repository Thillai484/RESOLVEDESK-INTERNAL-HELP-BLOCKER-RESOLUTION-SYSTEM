package com.resolvedesk.backend.controller;

import com.resolvedesk.backend.exception.BadRequestException;
import com.resolvedesk.backend.model.dto.AuthResponse;
import com.resolvedesk.backend.model.dto.RegisterCompanyDto;
import com.resolvedesk.backend.model.dto.RegisterInvitationDto;
import com.resolvedesk.backend.model.dto.UpdateProfileDto;
import com.resolvedesk.backend.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    // Called on every app load — verifies Firebase token and returns profile
    @PostMapping("/verify")
    public ResponseEntity<AuthResponse> verify(@RequestBody Map<String, String> body) {
        String idToken = body.get("idToken");
        if (idToken == null || idToken.isBlank()) {
            throw new BadRequestException("idToken is required");
        }
        return ResponseEntity.ok(authService.verifyAndGetProfile(idToken));
    }

    // Called when a new user registers via invitation link
    // Supports Google (idToken) or email/password registration
    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterInvitationDto dto) {
        return ResponseEntity.ok(authService.registerWithInvitation(dto));
    }

    // Public invite details for the acceptance page (safe fields only)
    @GetMapping("/invitation/{token}")
    public ResponseEntity<Map<String, Object>> invitationInfo(@PathVariable String token) {
        return ResponseEntity.ok(authService.getInvitationInfo(token));
    }

    // Company administrator self-registration (email/password or Google)
    @PostMapping("/register-company")
    public ResponseEntity<AuthResponse> registerCompany(@Valid @RequestBody RegisterCompanyDto dto) {
        return ResponseEntity.ok(authService.registerCompany(dto));
    }

    /** Update own profile (name, phone). Role/status changes are admin-only. */
    @org.springframework.web.bind.annotation.PatchMapping("/profile")
    public ResponseEntity<AuthResponse> updateProfile(@RequestBody UpdateProfileDto dto) {
        return ResponseEntity.ok(authService.updateOwnProfile(dto));
    }

    // Returns the currently authenticated user's profile
    @GetMapping("/me")
    public ResponseEntity<AuthResponse> me() {
        return ResponseEntity.ok(authService.getCurrentProfile());
    }
}
