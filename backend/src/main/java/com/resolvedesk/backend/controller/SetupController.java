package com.resolvedesk.backend.controller;

import com.resolvedesk.backend.exception.BadRequestException;
import com.resolvedesk.backend.model.dto.AuthResponse;
import com.resolvedesk.backend.model.dto.SetupCompanyDto;
import com.resolvedesk.backend.model.entity.Company;
import com.resolvedesk.backend.model.entity.Profile;
import com.resolvedesk.backend.model.enums.Role;
import com.resolvedesk.backend.repository.CompanyRepository;
import com.resolvedesk.backend.repository.ProfileRepository;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Optional;

/**
 * One-time provisioning endpoint: creates a company and its first ADMIN.
 * Guarded by APP_BOOTSTRAP_KEY — disabled entirely when the key is not set.
 * The admin then signs in with Google; the backend links the Firebase UID
 * to the pre-created profile by email (see AuthService.verifyAndGetProfile).
 */
@RestController
@RequestMapping("/setup")
public class SetupController {

    private final CompanyRepository companyRepository;
    private final ProfileRepository profileRepository;

    @Value("${app.bootstrap-key:}")
    private String bootstrapKey;

    public SetupController(CompanyRepository companyRepository,
                           ProfileRepository profileRepository) {
        this.companyRepository = companyRepository;
        this.profileRepository = profileRepository;
    }

    @PostMapping("/company")
    public ResponseEntity<AuthResponse> setupCompany(@Valid @RequestBody SetupCompanyDto dto) {
        if (bootstrapKey == null || bootstrapKey.isBlank()) {
            throw new BadRequestException("Company provisioning is disabled on this server");
        }
        if (!bootstrapKey.equals(dto.bootstrapKey())) {
            throw new BadRequestException("Invalid bootstrap key");
        }

        Optional<Company> existing = companyRepository.findByNameIgnoreCase(dto.companyName().trim());
        if (existing.isPresent()) {
            throw new BadRequestException("A company with this name already exists");
        }
        if (profileRepository.findByEmailIgnoreCase(dto.adminEmail()).isPresent()) {
            throw new BadRequestException("An account with this email already exists");
        }

        Company company = Company.builder()
                .name(dto.companyName().trim())
                .domain(dto.domain())
                .isActive(true)
                .build();
        companyRepository.save(company);

        Profile admin = Profile.builder()
                .company(company)
                .email(dto.adminEmail().trim())
                .fullName(dto.adminName().trim())
                .role(Role.ADMIN)
                .isActive(true)
                .build();
        profileRepository.save(admin);

        return ResponseEntity.status(HttpStatus.CREATED).body(new AuthResponse(
                admin.getId(), admin.getEmail(), admin.getFullName(), null,
                admin.getRole(), company.getId(), company.getName(), true,
                null, null));
    }
}
