package com.resolvedesk.backend.service;

import com.resolvedesk.backend.exception.BadRequestException;
import com.resolvedesk.backend.exception.ResourceNotFoundException;
import com.resolvedesk.backend.model.dto.AuthResponse;
import com.resolvedesk.backend.model.dto.RegisterCompanyDto;
import com.resolvedesk.backend.model.dto.RegisterInvitationDto;
import com.resolvedesk.backend.model.dto.UpdateProfileDto;
import com.resolvedesk.backend.model.entity.Company;
import com.resolvedesk.backend.model.entity.Invitation;
import com.resolvedesk.backend.model.entity.Profile;
import com.resolvedesk.backend.model.enums.InvitationStatus;
import com.resolvedesk.backend.model.enums.Role;
import com.resolvedesk.backend.repository.CompanyRepository;
import com.resolvedesk.backend.repository.DepartmentRepository;
import com.resolvedesk.backend.repository.InvitationRepository;
import com.resolvedesk.backend.repository.ProfileRepository;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseAuthException;
import com.google.firebase.auth.FirebaseToken;
import com.google.firebase.auth.UserRecord;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final ProfileRepository profileRepository;
    private final InvitationRepository invitationRepository;
    private final CompanyRepository companyRepository;
    private final DepartmentRepository departmentRepository;

    public AuthService(ProfileRepository profileRepository,
                       InvitationRepository invitationRepository,
                       CompanyRepository companyRepository,
                       DepartmentRepository departmentRepository) {
        this.profileRepository = profileRepository;
        this.invitationRepository = invitationRepository;
        this.companyRepository = companyRepository;
        this.departmentRepository = departmentRepository;
    }

    @Transactional
    public AuthResponse verifyAndGetProfile(String idToken) {
        FirebaseToken decoded = verifyToken(idToken);
        String uid = decoded.getUid();
        String email = decoded.getEmail();

        Profile profile = profileRepository.findByFirebaseUid(uid)
                .or(() -> profileRepository.findByEmailIgnoreCase(email))
                .orElseThrow(() -> new BadRequestException("No account found. Please contact your administrator to get an invitation."));

        if (!profile.getIsActive()) {
            throw new BadRequestException("Your account has been deactivated. Contact your administrator.");
        }

        // Update Firebase UID and last login
        if (profile.getFirebaseUid() == null) {
            profile.setFirebaseUid(uid);
        }
        profile.setLastLoginAt(LocalDateTime.now());
        if (profile.getAvatarUrl() == null && decoded.getPicture() != null) {
            profile.setAvatarUrl(decoded.getPicture());
        }
        profileRepository.save(profile);

        Company company = profile.getCompany();
        return new AuthResponse(
                profile.getId(), profile.getEmail(), profile.getFullName(),
                profile.getAvatarUrl(), profile.getRole(),
                company.getId(), company.getName(), profile.getIsActive(),
                profile.getPhoneNumber(), profile.getEmployeeId()
        );
    }

    /** Public invite details for the acceptance page — safe fields only. */
    @Transactional(readOnly = true)
    public Map<String, Object> getInvitationInfo(String token) {
        Invitation invitation = findUsableInvitation(token);
        Map<String, Object> info = new HashMap<>();
        info.put("email", invitation.getEmail());
        info.put("fullName", invitation.getFullName());
        info.put("role", invitation.getRole().name());
        info.put("companyName", invitation.getCompany().getName());
        info.put("expiresAt", invitation.getExpiresAt());
        info.put("hasPhone", invitation.getPhoneNumber() != null);
        return info;
    }

    @Transactional
    public AuthResponse registerWithInvitation(RegisterInvitationDto dto) {
        Invitation invitation = findUsableInvitation(dto.invitationToken());

        // Resolve identity: Google (idToken) or email/password (create Firebase user)
        String uid, email, fullName, avatarUrl, phoneNumber;
        if (dto.idToken() != null && !dto.idToken().isBlank()) {
            FirebaseToken decoded = verifyToken(dto.idToken());
            uid = decoded.getUid();
            email = decoded.getEmail();
            fullName = decoded.getName() != null ? decoded.getName() : invitation.getFullName();
            avatarUrl = decoded.getPicture();
            phoneNumber = dto.phoneNumber();
        } else {
            if (dto.email() == null || dto.password() == null) {
                throw new BadRequestException("Email and password are required");
            }
            email = dto.email().trim();
            // Email must match the invited address BEFORE we create any Firebase user
            if (!invitation.getEmail().equalsIgnoreCase(email)) {
                throw new BadRequestException("This invitation was sent to a different email address");
            }
            fullName = dto.fullName() != null && !dto.fullName().isBlank()
                    ? dto.fullName().trim() : invitation.getFullName();
            uid = createFirebaseUser(email, dto.password(), fullName);
            avatarUrl = null;
            phoneNumber = dto.phoneNumber();
        }

        if (!invitation.getEmail().equalsIgnoreCase(email)) {
            throw new BadRequestException("This invitation was sent to a different email address");
        }
        if (phoneNumber == null || phoneNumber.isBlank()) {
            phoneNumber = invitation.getPhoneNumber();
        }

        // Check if profile already exists
        Optional<Profile> existing = profileRepository.findByEmailIgnoreCase(email);
        if (existing.isPresent()) {
            Profile p = existing.get();
            if (p.getFirebaseUid() == null && uid != null) p.setFirebaseUid(uid);
            p.setLastLoginAt(LocalDateTime.now());
            profileRepository.save(p);
            acceptInvitation(invitation);
            return toAuthResponse(p);
        }

        // Create new profile — role/company/department come ONLY from the invitation
        Profile profile = Profile.builder()
                .company(invitation.getCompany())
                .firebaseUid(uid)
                .email(email)
                .fullName(fullName)
                .avatarUrl(avatarUrl)
                .phoneNumber(phoneNumber)
                .role(invitation.getRole())
                .isActive(true)
                .lastLoginAt(LocalDateTime.now())
                .build();
        profileRepository.save(profile);

        acceptInvitation(invitation);
        return toAuthResponse(profile);
    }

    /**
     * Company administrator self-registration.
     * Google mode: idToken present. Password mode: email+password+confirmPassword.
     * Enforces one active ADMIN per company (DB partial unique index is the
     * ultimate guard against concurrent registrations).
     */
    @Transactional
    public AuthResponse registerCompany(RegisterCompanyDto dto) {
        String email, fullName, avatarUrl = null, uid = null, phoneNumber = dto.phoneNumber();

        if (dto.idToken() != null && !dto.idToken().isBlank()) {
            FirebaseToken decoded = verifyToken(dto.idToken());
            uid = decoded.getUid();
            email = decoded.getEmail();
            fullName = decoded.getName() != null ? decoded.getName() : dto.fullName();
            avatarUrl = decoded.getPicture();
        } else {
            if (dto.password() == null || dto.confirmPassword() == null
                    || !dto.password().equals(dto.confirmPassword())) {
                throw new BadRequestException("Password and confirm password do not match");
            }
            if (dto.password().length() < 8) {
                throw new BadRequestException("Password must be at least 8 characters");
            }
            email = dto.email().trim();
            fullName = dto.fullName().trim();
        }

        if (profileRepository.findByEmailIgnoreCase(email).isPresent()) {
            throw new BadRequestException("An account with this email already exists");
        }

        String companyName = dto.companyName().trim();
        Company company = companyRepository.findByNameIgnoreCase(companyName).orElse(null);
        boolean isNewCompany = company == null;
        if (isNewCompany) {
            company = Company.builder().name(companyName).isActive(true).build();
            try {
                companyRepository.saveAndFlush(company);
            } catch (DataIntegrityViolationException e) {
                throw new BadRequestException("This company name is already registered");
            }
        } else if (company.getIsActive()
                && profileRepository.existsByCompanyAndRoleAndIsActiveTrue(company, Role.ADMIN)) {
            throw new BadRequestException(
                    "This company already has an administrator. Contact them for an invitation.");
        }

        // Password mode: create the Firebase user (email/password credential).
        // If the email already exists in Firebase, the profile still links on first login.
        if (uid == null) {
            uid = createFirebaseUser(email, dto.password(), fullName);
        }

        Profile admin = Profile.builder()
                .company(company)
                .firebaseUid(uid)
                .email(email)
                .fullName(fullName)
                .avatarUrl(avatarUrl)
                .phoneNumber(phoneNumber)
                .role(Role.ADMIN)
                .isActive(true)
                .lastLoginAt(LocalDateTime.now())
                .build();
        try {
            profileRepository.saveAndFlush(admin);
        } catch (DataIntegrityViolationException e) {
            throw new BadRequestException(
                    "Registration conflict — this company may already have an administrator. Please try again.");
        }
        if (isNewCompany) {
            seedDefaultDepartments(company);
        }
        log.info("Company '{}' registered with admin {}", company.getName(), email);
        return toAuthResponse(admin);
    }

    /** Starter departments so new companies aren't empty. */
    private void seedDefaultDepartments(Company company) {
        String[][] depts = {
            {"IT Support",       "Technical support and infrastructure"},
            {"Human Resources",  "People operations and administration"},
            {"Finance",          "Accounting, payroll and budgeting"},
            {"Operations",       "Day-to-day business operations"},
            {"Sales",            "Sales and business development"},
            {"Customer Success", "Customer support and retention"},
        };
        for (String[] d : depts) {
            departmentRepository.save(
                com.resolvedesk.backend.model.entity.Department.builder()
                    .company(company).name(d[0]).description(d[1]).isActive(true).build());
        }
    }

    /** Validates token, status and expiry; flips expired invites to EXPIRED. */
    private Invitation findUsableInvitation(String token) {
        Invitation invitation = invitationRepository.findByToken(token)
                .orElseThrow(() -> new BadRequestException("Invalid invitation token"));
        // PENDING/SENT = usable; FAILED = delivery failed but the token is still
        // valid if the admin shares the link manually.
        if (invitation.getStatus() != InvitationStatus.PENDING
                && invitation.getStatus() != InvitationStatus.SENT
                && invitation.getStatus() != InvitationStatus.FAILED) {
            throw new BadRequestException("Invitation has already been used or expired");
        }
        if (invitation.getExpiresAt().isBefore(LocalDateTime.now())) {
            invitation.setStatus(InvitationStatus.EXPIRED);
            invitationRepository.save(invitation);
            throw new BadRequestException("Invitation has expired");
        }
        return invitation;
    }

    /** Creates a Firebase email/password user; returns uid or null if email exists. */
    private String createFirebaseUser(String email, String password, String displayName) {
        try {
            return FirebaseAuth.getInstance().createUser(new UserRecord.CreateRequest()
                    .setEmail(email)
                    .setPassword(password)
                    .setDisplayName(displayName)
                    .setEmailVerified(false)).getUid();
        } catch (FirebaseAuthException e) {
            if (e.getMessage() != null && e.getMessage().contains("EMAIL_EXISTS")) {
                log.info("Firebase user already exists for {} — profile will link on login", email);
                return null;
            }
            throw new BadRequestException("Could not create account: " + e.getMessage());
        }
    }

    private void acceptInvitation(Invitation invitation) {
        invitation.setStatus(InvitationStatus.ACCEPTED);
        invitation.setAcceptedAt(LocalDateTime.now());
        invitationRepository.save(invitation);
    }

    private FirebaseToken verifyToken(String idToken) {
        if (idToken == null || idToken.isBlank()) {
            throw new BadRequestException("Missing Firebase ID token");
        }
        try {
            return FirebaseAuth.getInstance().verifyIdToken(idToken);
        } catch (FirebaseAuthException e) {
            throw new BadRequestException("Invalid Firebase token: " + e.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public AuthResponse getCurrentProfile() {
        Profile profile = profileRepository.findById(
                        com.resolvedesk.backend.security.CurrentUser.get().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Profile not found"));
        return toAuthResponse(profile);
    }

    /** Self-service profile update — only safe fields, role/active cannot be changed here. */
    @Transactional
    public AuthResponse updateOwnProfile(UpdateProfileDto dto) {
        Profile profile = profileRepository.findById(
                        com.resolvedesk.backend.security.CurrentUser.get().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Profile not found"));
        if (dto.fullName()    != null) profile.setFullName(dto.fullName());
        if (dto.phoneNumber() != null) profile.setPhoneNumber(dto.phoneNumber());
        if (dto.avatarUrl()   != null) profile.setAvatarUrl(dto.avatarUrl());
        profileRepository.save(profile);
        return toAuthResponse(profile);
    }

    private AuthResponse toAuthResponse(Profile p) {
        Company company = p.getCompany();
        return new AuthResponse(p.getId(), p.getEmail(), p.getFullName(),
                p.getAvatarUrl(), p.getRole(),
                company.getId(), company.getName(), p.getIsActive(),
                p.getPhoneNumber(), p.getEmployeeId());
    }
}
