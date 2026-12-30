package com.resolvedesk.backend.controller;

import com.resolvedesk.backend.model.dto.AuthResponse;
import com.resolvedesk.backend.security.CurrentUser;
import com.resolvedesk.backend.service.AuthService;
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
        return ResponseEntity.ok(authService.verifyAndGetProfile(idToken));
    }

    // Called when a new user registers via invitation link
    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@RequestBody Map<String, String> body) {
        String idToken         = body.get("idToken");
        String invitationToken = body.get("invitationToken");
        return ResponseEntity.ok(authService.registerWithInvitation(idToken, invitationToken));
    }

    // Returns the currently authenticated user's profile
    @GetMapping("/me")
    public ResponseEntity<AuthResponse> me() {
        var profile = CurrentUser.get();
        return ResponseEntity.ok(new AuthResponse(
                profile.getId(), profile.getEmail(), profile.getFullName(),
                profile.getAvatarUrl(), profile.getRole(),
                profile.getCompany().getId(), profile.getCompany().getName(),
                profile.getIsActive()
        ));
    }
}
