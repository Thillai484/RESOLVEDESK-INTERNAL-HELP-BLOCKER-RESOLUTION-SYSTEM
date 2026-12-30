package com.resolvedesk.backend.controller;

import com.resolvedesk.backend.model.entity.Profile;
import com.resolvedesk.backend.model.enums.Role;
import com.resolvedesk.backend.repository.ProfileRepository;
import com.resolvedesk.backend.security.CurrentUser;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/**
 * Lightweight directory endpoints available to any authenticated user.
 * Used e.g. to populate the "assign to" agent picker without admin rights.
 */
@RestController
@RequestMapping("/directory")
public class DirectoryController {

    private final ProfileRepository profileRepository;

    public DirectoryController(ProfileRepository profileRepository) {
        this.profileRepository = profileRepository;
    }

    /** Active support agents in the caller's company (id + name + email only). */
    @GetMapping("/agents")
    public ResponseEntity<List<Map<String, Object>>> agents() {
        List<Profile> agents = profileRepository.findByCompanyAndRoleAndIsActive(
                CurrentUser.get().getCompany(), Role.SUPPORT_AGENT, true);
        List<Map<String, Object>> result = agents.stream().map(p -> Map.<String, Object>of(
                "id", p.getId(),
                "fullName", p.getFullName(),
                "email", p.getEmail()
        )).toList();
        return ResponseEntity.ok(result);
    }
}
